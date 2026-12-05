import { getCurrentStaff, hasSameOrigin } from "@/lib/auth";
import { withDatabaseRole } from "@/lib/db";

export const runtime = "nodejs";

interface RouteContext {
    params: Promise<{ id: string }>;
}

const storyStatuses = ["submitted", "under_review", "referred", "closed"] as const;

function isUuid(value: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function PATCH(request: Request, { params }: RouteContext) {
    const user = await getCurrentStaff();
    if (!user) return Response.json({ error: "Authentication required." }, { status: 401 });
    if (!hasSameOrigin(request)) return Response.json({ error: "Forbidden." }, { status: 403 });

    const { id } = await params;
    if (!isUuid(id)) return Response.json({ error: "Invalid report id." }, { status: 400 });

    let body: { status?: unknown; referredSupportId?: unknown };
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const status = body.status;
    const referredSupportId = body.referredSupportId === null ? null : body.referredSupportId;
    if (
        typeof status !== "string" ||
        !storyStatuses.includes(status as (typeof storyStatuses)[number]) ||
        (referredSupportId !== null && (typeof referredSupportId !== "string" || !isUuid(referredSupportId))) ||
        (status === "referred" && !referredSupportId)
    ) {
        return Response.json({ error: "Choose a valid status and referral." }, { status: 400 });
    }

    try {
        const updated = await withDatabaseRole(user.role, user.id, async (client) => {
            if (referredSupportId) {
                const support = await client.query(
                    `SELECT support.id
                     FROM support
                     JOIN company_contact ON company_contact.id = support.company_contact_id
                     WHERE support.id = $1
                       AND support.is_active = TRUE
                       AND company_contact.verified = TRUE`,
                    [referredSupportId],
                );
                if (!support.rowCount) return "invalid_referral" as const;
            }

            const result = await client.query(
                `UPDATE story
                 SET status = $1,
                     referred_support_id = $2,
                     assigned_staff = $3
                 WHERE id = $4`,
                [status, referredSupportId, user.id, id],
            );
            return result.rowCount ? "updated" as const : "not_found" as const;
        });

        if (updated === "invalid_referral") {
            return Response.json({ error: "That center is not active and verified." }, { status: 400 });
        }
        return updated === "updated"
            ? Response.json({ ok: true })
            : Response.json({ error: "Report not found." }, { status: 404 });
    } catch (error) {
        console.error("Report assignment could not be updated.", error);
        return Response.json({ error: "Could not update this report. Try again later." }, { status: 503 });
    }
}
