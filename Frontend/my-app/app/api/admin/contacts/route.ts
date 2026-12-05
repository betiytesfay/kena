import { getCurrentStaff, hasSameOrigin } from "@/lib/auth";
import { withDatabaseRole } from "@/lib/db";
import { parseSupportContact } from "@/lib/support";

export const runtime = "nodejs";

export async function POST(request: Request) {
    const user = await getCurrentStaff();
    if (!user) return Response.json({ error: "Authentication required." }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });
    if (!hasSameOrigin(request)) return Response.json({ error: "Forbidden." }, { status: 403 });

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const contact = parseSupportContact(body);
    if (!contact) return Response.json({ error: "Check the contact details and try again." }, { status: 400 });

    try {
        const id = await withDatabaseRole("admin", user.id, async (client) => {
            const companyResult = await client.query<{ id: string }>(
                `INSERT INTO company_contact (
                    organization_name_am,
                    organization_name_en,
                    contact_person,
                    phone,
                    email,
                    address,
                    region,
                    city,
                    verified,
                    verified_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CASE WHEN $9 THEN NOW() ELSE NULL END)
                RETURNING id`,
                [
                    contact.organizationNameAm,
                    contact.organizationNameEn,
                    contact.contactPerson,
                    contact.phone,
                    contact.email,
                    contact.address,
                    contact.region,
                    contact.city,
                    contact.verified,
                ],
            );
            const companyId = companyResult.rows[0].id;
            const supportResult = await client.query<{ id: string }>(
                `INSERT INTO support (
                    company_contact_id,
                    service_type,
                    name_am,
                    name_en,
                    description_am,
                    description_en,
                    region,
                    city,
                    address,
                    phone,
                    languages,
                    is_active
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, ARRAY['am', 'om', 'ti', 'so'], $11)
                RETURNING id`,
                [
                    companyId,
                    contact.serviceType,
                    contact.organizationNameAm,
                    contact.organizationNameEn,
                    contact.descriptionAm,
                    contact.descriptionEn,
                    contact.region,
                    contact.city,
                    contact.address,
                    contact.phone,
                    contact.isActive,
                ],
            );
            return supportResult.rows[0].id;
        });

        return Response.json({ id }, { status: 201 });
    } catch (error) {
        console.error("Support contact could not be created.", error);
        return Response.json({ error: "Could not save this contact. Check the database configuration." }, { status: 503 });
    }
}
