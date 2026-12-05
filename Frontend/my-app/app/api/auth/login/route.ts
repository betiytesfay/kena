import { cookies } from "next/headers";
import { createStaffSession, hasSameOrigin, sessionCookieOptions } from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { withDatabaseRole } from "@/lib/db";

export const runtime = "nodejs";

const dummyPasswordHash = `scrypt$${Buffer.alloc(16).toString("base64url")}$${Buffer.alloc(64).toString("base64url")}`;

export async function POST(request: Request) {
    if (!hasSameOrigin(request)) {
        return Response.json({ error: "Forbidden." }, { status: 403 });
    }

    let body: { email?: unknown; password?: unknown };
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    if (
        typeof body.email !== "string" ||
        typeof body.password !== "string" ||
        body.email.length > 254 ||
        body.password.length > 1024
    ) {
        return Response.json({ error: "Invalid email or password." }, { status: 400 });
    }
    const email = body.email.trim();
    const password = body.password;

    try {
        const account = await withDatabaseRole("admin", null, async (client) => {
            const result = await client.query<{
                id: string;
                password_hash: string;
                is_active: boolean;
            }>(
                `SELECT id, password_hash, is_active
                 FROM staff_account
                 WHERE LOWER(email) = LOWER($1)
                 LIMIT 1`,
                [email],
            );
            return result.rows[0] ?? null;
        });

        const validPassword = await verifyPassword(password, account?.password_hash ?? dummyPasswordHash);
        if (!account || !account.is_active || !validPassword) {
            return Response.json({ error: "Invalid email or password." }, { status: 401 });
        }

        const session = await createStaffSession(account.id);
        const cookieStore = await cookies();
        cookieStore.set(
            "kena_staff_session",
            session.token,
            sessionCookieOptions(session.expiresAt),
        );
        return Response.json({ ok: true }, { status: 200 });
    } catch (error) {
        console.error("Staff login failed.", error);
        return Response.json({ error: "Staff sign-in is unavailable. Try again later." }, { status: 503 });
    }
}
