import { randomBytes, scrypt as callbackScrypt } from "node:crypto";
import { Pool } from "pg";

function derivePassword(password, salt) {
    return new Promise((resolve, reject) => {
        callbackScrypt(password, salt, 64, (error, key) => {
            if (error) reject(error);
            else resolve(key);
        });
    });
}

async function main() {
    const { DATABASE_URL, STAFF_EMAIL, STAFF_PASSWORD } = process.env;
    const role = process.env.STAFF_ROLE || "admin";
    const displayName = process.env.STAFF_DISPLAY_NAME || STAFF_EMAIL;

    if (!DATABASE_URL || !STAFF_EMAIL || !STAFF_PASSWORD) {
        throw new Error("Set DATABASE_URL, STAFF_EMAIL, and STAFF_PASSWORD before running this command.");
    }
    if (!["admin", "support_staff"].includes(role)) {
        throw new Error("STAFF_ROLE must be admin or support_staff.");
    }
    if (STAFF_PASSWORD.length < 12) {
        throw new Error("STAFF_PASSWORD must contain at least 12 characters.");
    }

    const salt = randomBytes(16);
    const key = await derivePassword(STAFF_PASSWORD, salt);
    const passwordHash = `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
    const pool = new Pool({ connectionString: DATABASE_URL, max: 1 });
    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE admin");
        const existing = await client.query(
            "SELECT 1 FROM staff_account WHERE LOWER(email) = LOWER($1)",
            [STAFF_EMAIL.trim()],
        );
        if (existing.rowCount) throw new Error("A staff account with that email already exists.");

        await client.query(
            `INSERT INTO staff_account (email, display_name, password_hash, role)
             VALUES (LOWER($1), $2, $3, $4)`,
            [STAFF_EMAIL.trim(), displayName.trim(), passwordHash, role],
        );
        await client.query("COMMIT");
        console.log(`Created ${role} account for ${STAFF_EMAIL.trim()}.`);
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

main().catch((error) => {
    console.error("Staff bootstrap failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
});
