import { randomUUID } from "node:crypto";
import { encryptSensitive } from "@/lib/crypto";
import { hasSameOrigin } from "@/lib/auth";
import { withDatabaseRole } from "@/lib/db";
import { normalizeEthiopianPhone } from "@/lib/support";
import { LangCode } from "@/data/appData";

export const runtime = "nodejs";

const allowedLanguages: LangCode[] = ["am", "om", "ti", "so"];

export async function POST(request: Request) {
    if (!hasSameOrigin(request)) {
        return Response.json({ error: "Forbidden." }, { status: 403 });
    }

    let body: Record<string, unknown>;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid request.", code: "invalid_request" }, { status: 400 });
    }

    const city = typeof body.city === "string" ? body.city.trim() : "";
    const story = typeof body.story === "string" ? body.story.trim() : "";
    const timeAmount = body.timeAmount;
    const timeUnit = body.timeUnit;
    const language = body.language;
    const phoneInput = typeof body.phone === "string" ? body.phone.trim() : "";
    const phone = phoneInput ? normalizeEthiopianPhone(phoneInput) : null;
    const reviewConsent = body.reviewConsent === true;
    const callbackConsent = body.callbackConsent === true;
    const sharePublicly = body.sharePublicly === true;

    if (
        city.length < 2 ||
        city.length > 100 ||
        story.length < 10 ||
        story.length > 5000 ||
        typeof timeAmount !== "number" ||
        !Number.isInteger(timeAmount) ||
        timeAmount < 1 ||
        timeAmount > 1200 ||
        (timeUnit !== "days" && timeUnit !== "months") ||
        typeof language !== "string" ||
        !allowedLanguages.includes(language as LangCode) ||
        !reviewConsent
    ) {
        return Response.json(
            { error: "Please check the report fields and consent choices.", code: "invalid_fields" },
            { status: 400 },
        );
    }

    if (phoneInput && !phone) {
        return Response.json(
            { error: "Enter a valid Ethiopian phone number or short code.", code: "invalid_phone" },
            { status: 400 },
        );
    }

    if (phone && !callbackConsent) {
        return Response.json(
            { error: "Callback consent is required when a phone number is provided.", code: "callback_consent_required" },
            { status: 400 },
        );
    }

    const survivorId = randomUUID();

    try {
        await withDatabaseRole("report_submitter", null, async (client) => {
            await client.query(
                `INSERT INTO survivor (
                    id,
                    location_encrypted,
                    phone_encrypted,
                    preferred_language,
                    preferred_contact_method,
                    safe_to_contact,
                    consent_given,
                    consent_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, TRUE, NOW())`,
                [
                    survivorId,
                    encryptSensitive(city),
                    phone ? encryptSensitive(phone) : null,
                    language,
                    phone ? "phone" : "none",
                    Boolean(phone),
                ],
            );

            await client.query(
                `INSERT INTO story (
                    survivor_id,
                    incident_date,
                    incident_time_amount,
                    incident_time_unit,
                    violence_type,
                    description_encrypted,
                    status,
                    is_public_story
                )
                VALUES (
                    $1,
                    CASE
                        WHEN $3 = 'days' THEN CURRENT_DATE - $2::INTEGER
                        ELSE (CURRENT_DATE - make_interval(months => $2::INTEGER))::DATE
                    END,
                    $2,
                    $3,
                    NULL,
                    $4,
                    'submitted',
                    $5
                )`,
                [
                    survivorId,
                    timeAmount,
                    timeUnit,
                    encryptSensitive(story),
                    sharePublicly,
                ],
            );
        });

        return Response.json({ ok: true }, { status: 201 });
    } catch (error) {
        console.error("Report submission failed.", error);
        return Response.json(
            { error: "Report submission is unavailable. Try again later.", code: "unavailable" },
            { status: 503 },
        );
    }
}
