import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { withDatabaseRole } from "@/lib/db";

export const STAFF_SESSION_COOKIE = "kena_staff_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export interface StaffUser {
    id: string;
    email: string;
    displayName: string;
    role: "admin" | "support_staff";
}

function hashSessionToken(token: string) {
    return createHash("sha256").update(token).digest();
}

export async function getCurrentStaff(): Promise<StaffUser | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(STAFF_SESSION_COOKIE)?.value;
    if (!token || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;

    return withDatabaseRole("admin", null, async (client) => {
        const result = await client.query<{
            id: string;
            email: string;
            display_name: string;
            role: StaffUser["role"];
        }>(
            `SELECT account.id, account.email, account.display_name, account.role
             FROM staff_session AS session
             JOIN staff_account AS account ON account.id = session.staff_id
             WHERE session.token_hash = $1
               AND session.expires_at > NOW()
               AND account.is_active = TRUE`,
            [hashSessionToken(token)],
        );

        const row = result.rows[0];
        if (!row) return null;
        return {
            id: row.id,
            email: row.email,
            displayName: row.display_name,
            role: row.role,
        };
    });
}

export async function createStaffSession(staffId: string) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

    await withDatabaseRole("admin", null, async (client) => {
        await client.query(
            `INSERT INTO staff_session (token_hash, staff_id, expires_at)
             VALUES ($1, $2, $3)`,
            [hashSessionToken(token), staffId, expiresAt],
        );
    });

    return { token, expiresAt };
}

export async function revokeStaffSession(token: string | undefined) {
    if (!token || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) return;
    await withDatabaseRole("admin", null, async (client) => {
        await client.query("DELETE FROM staff_session WHERE token_hash = $1", [hashSessionToken(token)]);
    });
}

export function sessionCookieOptions(expiresAt: Date) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict" as const,
        path: "/",
        expires: expiresAt,
    };
}

export function hasSameOrigin(request: Request) {
    const origin = request.headers.get("origin");
    if (!origin) return false;
    try {
        const parsedOrigin = new URL(origin);
        if (parsedOrigin.origin === new URL(request.url).origin) {
            return true;
        }
        const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
        const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
        if (forwardedHost && forwardedProto) {
            return parsedOrigin.origin === `${forwardedProto}://${forwardedHost}`;
        }
        return false;
    } catch {
        return false;
    }
}
