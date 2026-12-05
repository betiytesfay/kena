import { getCurrentStaff, hasSameOrigin } from "@/lib/auth";
import { withDatabaseRole } from "@/lib/db";
import { parseSupportContact } from "@/lib/support";

export const runtime = "nodejs";

interface RouteContext {
    params: Promise<{ id: string }>;
}

function isUuid(value: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function PUT(request: Request, { params }: RouteContext) {
    const user = await getCurrentStaff();
    if (!user) return Response.json({ error: "Authentication required." }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });
    if (!hasSameOrigin(request)) return Response.json({ error: "Forbidden." }, { status: 403 });

    const { id } = await params;
    if (!isUuid(id)) return Response.json({ error: "Invalid contact id." }, { status: 400 });

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const contact = parseSupportContact(body);
    if (!contact) return Response.json({ error: "Check the contact details and try again." }, { status: 400 });

    try {
        const found = await withDatabaseRole("admin", user.id, async (client) => {
            const supportResult = await client.query<{ company_contact_id: string }>(
                "SELECT company_contact_id FROM support WHERE id = $1",
                [id],
            );
            const linkedContactId = supportResult.rows[0]?.company_contact_id;
            if (!linkedContactId) return false;

            await client.query(
                `UPDATE company_contact
                 SET organization_name_am = $1,
                     organization_name_en = $2,
                     contact_person = $3,
                     phone = $4,
                     email = $5,
                     address = $6,
                     region = $7,
                     city = $8,
                     verified = $9,
                     verified_at = CASE WHEN $9 THEN COALESCE(verified_at, NOW()) ELSE NULL END
                 WHERE id = $10`,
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
                    linkedContactId,
                ],
            );
            await client.query(
                `UPDATE support
                 SET service_type = $1,
                     name_am = $2,
                     name_en = $3,
                     description_am = $4,
                     description_en = $5,
                     region = $6,
                     city = $7,
                     address = $8,
                     phone = $9,
                     is_active = $10
                 WHERE id = $11`,
                [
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
                    id,
                ],
            );
            return true;
        });

        return found
            ? Response.json({ ok: true })
            : Response.json({ error: "Contact not found." }, { status: 404 });
    } catch (error) {
        console.error("Support contact could not be updated.", error);
        return Response.json({ error: "Could not update this contact. Check the database configuration." }, { status: 503 });
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    const user = await getCurrentStaff();
    if (!user) return Response.json({ error: "Authentication required." }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });
    if (!hasSameOrigin(request)) return Response.json({ error: "Forbidden." }, { status: 403 });

    const { id } = await params;
    if (!isUuid(id)) return Response.json({ error: "Invalid contact id." }, { status: 400 });

    try {
        const result = await withDatabaseRole("admin", user.id, async (client) =>
            client.query("UPDATE support SET is_active = FALSE WHERE id = $1", [id]),
        );
        return result.rowCount
            ? Response.json({ ok: true })
            : Response.json({ error: "Contact not found." }, { status: 404 });
    } catch (error) {
        console.error("Support contact could not be deactivated.", error);
        return Response.json({ error: "Could not remove this contact. Try again later." }, { status: 503 });
    }
}
