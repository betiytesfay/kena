import { getCurrentStaff } from "@/lib/auth";
import { decryptSensitive } from "@/lib/crypto";
import { withDatabaseRole } from "@/lib/db";

export const runtime = "nodejs";

function safeDecryptField(value: Buffer | null | undefined): string {
    if (!value) return "";
    try {
        return decryptSensitive(value);
    } catch {
        return "";
    }
}

export async function GET() {
    const user = await getCurrentStaff();
    if (!user) return Response.json({ error: "Authentication required." }, { status: 401 });

    try {
        const dashboard = await withDatabaseRole(user.role, user.id, async (client) => {
            const [reportsResult, contactsResult] = await Promise.all([
                client.query(
                    `SELECT
                        story.id,
                        story.status,
                        story.created_at,
                        story.incident_time_amount,
                        story.incident_time_unit,
                        story.description_encrypted,
                        story.is_public_story,
                        story.moderation_status,
                        story.assigned_staff,
                        story.referred_support_id,
                        survivor.location_encrypted,
                        survivor.phone_encrypted,
                        survivor.safe_to_contact,
                        survivor.preferred_language,
                        support.name_am AS referred_name_am,
                        support.name_en AS referred_name_en,
                        support.service_type AS referred_service_type,
                        COALESCE(support.phone, contact.phone) AS referred_phone,
                        COALESCE(support.address, contact.address) AS referred_address,
                        COALESCE(support.city, contact.city) AS referred_city,
                        COALESCE(support.region, contact.region) AS referred_region,
                        contact.contact_person AS referred_contact_person,
                        contact.email AS referred_email
                     FROM story
                     JOIN survivor ON survivor.id = story.survivor_id
                     LEFT JOIN support ON support.id = story.referred_support_id
                     LEFT JOIN company_contact AS contact ON contact.id = support.company_contact_id
                     ORDER BY story.created_at DESC
                     LIMIT 200`,
                ),
                client.query(
                    `SELECT
                        support.id,
                        support.company_contact_id,
                        support.service_type,
                        support.name_am,
                        support.name_en,
                        support.description_am,
                        support.description_en,
                        support.region,
                        support.city,
                        COALESCE(support.address, contact.address) AS address,
                        COALESCE(support.phone, contact.phone) AS phone,
                        support.is_active,
                        contact.organization_name_am,
                        contact.organization_name_en,
                        contact.contact_person,
                        contact.email,
                        contact.verified
                     FROM support
                     JOIN company_contact AS contact ON contact.id = support.company_contact_id
                     ORDER BY support.is_active DESC, support.name_en ASC`,
                ),
            ]);

            const reports = reportsResult.rows.map((row) => ({
                id: row.id as string,
                status: row.status as "submitted" | "under_review" | "referred" | "closed",
                createdAt: (row.created_at as Date).toISOString(),
                timeAmount: (row.incident_time_amount as number | null) ?? null,
                timeUnit: (row.incident_time_unit as "days" | "months" | null) ?? null,
                city: safeDecryptField(row.location_encrypted as Buffer | null),
                story: safeDecryptField(row.description_encrypted as Buffer | null),
                phone: row.safe_to_contact && row.phone_encrypted
                    ? safeDecryptField(row.phone_encrypted as Buffer) || null
                    : null,
                language: row.preferred_language as string,
                isPublicStory: Boolean(row.is_public_story),
                moderationStatus: row.moderation_status as "pending" | "approved" | "rejected",
                assignedStaff: row.assigned_staff as string | null,
                referredSupportId: row.referred_support_id as string | null,
                referral: row.referred_support_id && row.referred_name_en
                    ? {
                        nameAm: row.referred_name_am as string,
                        nameEn: row.referred_name_en as string,
                        serviceType: row.referred_service_type as string,
                        phone: row.referred_phone as string | null,
                        address: row.referred_address as string | null,
                        city: row.referred_city as string,
                        region: row.referred_region as string,
                        contactPerson: row.referred_contact_person as string | null,
                        email: row.referred_email as string | null,
                    }
                    : null,
            }));

            const contacts = contactsResult.rows.map((row) => ({
                id: row.id as string,
                companyContactId: row.company_contact_id as string,
                serviceType: row.service_type as string,
                nameAm: row.name_am as string,
                nameEn: row.name_en as string,
                descriptionAm: row.description_am as string | null,
                descriptionEn: row.description_en as string | null,
                region: row.region as string,
                city: row.city as string,
                address: row.address as string | null,
                phone: row.phone as string | null,
                isActive: row.is_active as boolean,
                organizationNameAm: row.organization_name_am as string,
                organizationNameEn: row.organization_name_en as string,
                contactPerson: row.contact_person as string | null,
                email: row.email as string | null,
                verified: row.verified as boolean,
            }));

            return { reports, contacts };
        });

        return Response.json(
            {
                user: { id: user.id, displayName: user.displayName, role: user.role },
                ...dashboard,
            },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("Support dashboard could not load.", error);
        return Response.json({ error: "Dashboard data is unavailable. Try again later." }, { status: 503 });
    }
}
