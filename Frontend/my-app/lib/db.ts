import { Pool, PoolClient } from "pg";

type DatabaseRole = "admin" | "support_staff" | "report_submitter" | "public_story_reader";

declare global {
    var kenaPool: Pool | undefined;
}

function getPool() {
    if (!process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL is required for database access.");
    }

    if (!globalThis.kenaPool) {
        globalThis.kenaPool = new Pool({
            connectionString: process.env.DATABASE_URL,
            max: 5,
            connectionTimeoutMillis: 5000,
            idleTimeoutMillis: 30000,
        });
    }
    return globalThis.kenaPool;
}

export async function withDatabaseRole<T>(
    role: DatabaseRole,
    staffId: string | null,
    operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
    const client = await getPool().connect();
    try {
        await client.query("BEGIN");
        if (role === "admin") await client.query("SET LOCAL ROLE admin");
        else if (role === "support_staff") await client.query("SET LOCAL ROLE support_staff");
        else if (role === "public_story_reader") await client.query("SET LOCAL ROLE public_story_reader");
        else await client.query("SET LOCAL ROLE report_submitter");

        if (staffId) {
            await client.query("SELECT set_config('app.staff_id', $1, TRUE)", [staffId]);
        }

        const result = await operation(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}
