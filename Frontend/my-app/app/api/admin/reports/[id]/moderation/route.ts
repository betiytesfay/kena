import { getCurrentStaff, hasSameOrigin } from "@/lib/auth";
import { withDatabaseRole } from "@/lib/db";

export const runtime = "nodejs";

interface RouteContext {
    params: Promise<{ id: string }>;
}

function isUuid(value: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function PATCH(request: Request, { params }: RouteContext) {
    const user = await getCurrentStaff();
    if (!user) return Response.json({ error: "Authentication required." }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Admin access required." }, { status: 403 });
    if (!hasSameOrigin(request)) return Response.json({ error: "Forbidden." }, { status: 403 });

    const { id } = await params;
    if (!isUuid(id)) return Response.json({ error: "Invalid report id." }, { status: 400 });

    let body: { moderationStatus?: unknown };
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    if (body.moderationStatus !== "approved" && body.moderationStatus !== "rejected") {
        return Response.json({ error: "Choose an approval decision." }, { status: 400 });
    }

    try {
        const result = await withDatabaseRole("admin", user.id, async (client) =>
            client.query(
                `UPDATE story
                 SET moderation_status = $1
                 WHERE id = $2
                   AND is_public_story = TRUE`,
                [body.moderationStatus, id],
            ),
        );

        return result.rowCount
            ? Response.json({ ok: true })
            : Response.json({ error: "Opted-in public story not found." }, { status: 404 });
    } catch (error) {
        console.error("Public story moderation failed.", error);
        return Response.json({ error: "Could not save this moderation decision." }, { status: 503 });
    }
}
