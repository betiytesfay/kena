import { cookies } from "next/headers";
import { revokeStaffSession, STAFF_SESSION_COOKIE } from "@/lib/auth";
import { hasSameOrigin } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
    if (!hasSameOrigin(request)) {
        return Response.json({ error: "Forbidden." }, { status: 403 });
    }

    try {
        const cookieStore = await cookies();
        await revokeStaffSession(cookieStore.get(STAFF_SESSION_COOKIE)?.value);
        cookieStore.delete(STAFF_SESSION_COOKIE);
        return Response.json({ ok: true });
    } catch (error) {
        console.error("Staff logout failed.", error);
        return Response.json({ error: "Could not sign out. Try again." }, { status: 503 });
    }
}
