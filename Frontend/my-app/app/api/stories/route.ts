import { decryptSensitive } from "@/lib/crypto";
import { withDatabaseRole } from "@/lib/db";

export const runtime = "nodejs";

function safeDecryptStory(value: Buffer | null | undefined): string | null {
    if (!value) return null;
    try {
        return decryptSensitive(value);
    } catch {
        return null;
    }
}

export async function GET() {
    try {
        const stories = await withDatabaseRole("public_story_reader", null, async (client) => {
            const result = await client.query(
                `SELECT story.id, story.description_encrypted, story.created_at, survivor.preferred_language
                 FROM story
                 JOIN survivor ON survivor.id = story.survivor_id
                 WHERE story.is_public_story = TRUE
                   AND story.moderation_status = 'approved'
                 ORDER BY story.created_at DESC
                 LIMIT 50`,
            );
            return result.rows
                .map((row) => {
                    const story = safeDecryptStory(row.description_encrypted as Buffer | null);
                    if (!story) return null;
                    return {
                        id: row.id as string,
                        story,
                        language: row.preferred_language as string,
                        createdAt: (row.created_at as Date).toISOString(),
                    };
                })
                .filter((item): item is NonNullable<typeof item> => item !== null);
        });

        return Response.json(stories, {
            headers: { "Cache-Control": "no-store" },
        });
    } catch (error) {
        console.error("Approved public stories could not be loaded.", error);
        return Response.json({ error: "Public stories are unavailable." }, { status: 503 });
    }
}
