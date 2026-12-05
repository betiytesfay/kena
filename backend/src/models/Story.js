const db = require('../config/db');
const env = require('../config/env');

const Story = {
    async create({
        survivorId,
        incidentDate = null,
        violenceType = 'other',
        description = null,
        audioUrl = null,
        audioDurationSeconds = null,
        perpetratorRelationship = null,
        urgency = 'medium',
        isPublicStory = false,
    }) {
        const sql = `
            INSERT INTO story (
                survivor_id,
                incident_date,
                violence_type,
                description_encrypted,
                audio_url,
                audio_duration_seconds,
                perpetrator_relationship,
                urgency,
                is_public_story
            )
            VALUES (
                $1,
                $2,
                $3::violence_type_enum,
                CASE WHEN $4::text IS NOT NULL THEN pgp_sym_encrypt($4::text, $10::text) ELSE NULL END,
                $5,
                $6,
                $7,
                $8::urgency_level_enum,
                $9
            )
            RETURNING
                id,
                survivor_id,
                incident_date,
                violence_type,
                audio_url,
                audio_duration_seconds,
                urgency,
                status,
                is_public_story,
                moderation_status,
                created_at
        `;
        const { rows } = await db.query(sql, [
            survivorId,
            incidentDate,
            violenceType,
            description,
            audioUrl,
            audioDurationSeconds,
            perpetratorRelationship,
            urgency,
            Boolean(isPublicStory),
            env.encryptionKey,
        ]);
        return rows[0];
    },

    async findPublicApproved() {
        const sql = `
            SELECT
                s.id,
                s.violence_type,
                CASE
                    WHEN s.description_encrypted IS NOT NULL THEN pgp_sym_decrypt(s.description_encrypted, $1)
                    ELSE NULL
                END AS description,
                s.audio_url,
                s.audio_duration_seconds,
                s.created_at
            FROM story s
            WHERE s.is_public_story = TRUE
              AND s.moderation_status = 'approved'
            ORDER BY s.created_at DESC
        `;
        const { rows } = await db.query(sql, [env.encryptionKey]);
        return rows;
    },

    async findAllForStaff({ status = null, urgency = null, moderationStatus = null, role = 'support_staff' } = {}) {
        const isAdmin = role === 'admin';
        const sql = `
            SELECT
                s.id,
                s.survivor_id,
                s.incident_date,
                s.violence_type,
                CASE
                    WHEN s.description_encrypted IS NOT NULL THEN pgp_sym_decrypt(s.description_encrypted, $1)
                    ELSE NULL
                END AS description,
                s.audio_url,
                s.audio_duration_seconds,
                s.perpetrator_relationship,
                s.urgency,
                s.status,
                s.is_public_story,
                s.moderation_status,
                s.assigned_staff,
                s.referred_support_id,
                s.created_at,
                s.updated_at,
                sv.preferred_language,
                sv.preferred_contact_method,
                sv.safe_to_contact,
                sv.consent_given,
                CASE WHEN ($5::boolean OR sv.consent_given = TRUE) THEN sv.alias ELSE NULL END AS survivor_alias,
                CASE
                    WHEN ($5::boolean OR sv.consent_given = TRUE) AND sv.phone_encrypted IS NOT NULL
                    THEN pgp_sym_decrypt(sv.phone_encrypted, $1)
                    ELSE NULL
                END AS survivor_phone,
                CASE
                    WHEN ($5::boolean OR sv.consent_given = TRUE) AND sv.location_encrypted IS NOT NULL
                    THEN pgp_sym_decrypt(sv.location_encrypted, $1)
                    ELSE NULL
                END AS survivor_location
            FROM story s
            JOIN survivor sv ON sv.id = s.survivor_id
            WHERE ($2::story_status_enum IS NULL OR s.status = $2::story_status_enum)
              AND ($3::urgency_level_enum IS NULL OR s.urgency = $3::urgency_level_enum)
              AND ($4::moderation_status_enum IS NULL OR s.moderation_status = $4::moderation_status_enum)
            ORDER BY s.created_at DESC
        `;
        const { rows } = await db.query(sql, [
            env.encryptionKey,
            status,
            urgency,
            moderationStatus,
            isAdmin,
        ]);
        return rows;
    },

    async updateById(id, { status = null, assignedStaff = null, referredSupportId = null, moderationStatus = null }) {
        const sql = `
            UPDATE story
            SET
                status = COALESCE($2::story_status_enum, status),
                assigned_staff = COALESCE($3::uuid, assigned_staff),
                referred_support_id = COALESCE($4::uuid, referred_support_id),
                moderation_status = COALESCE($5::moderation_status_enum, moderation_status)
            WHERE id = $1
            RETURNING
                id,
                survivor_id,
                status,
                assigned_staff,
                referred_support_id,
                is_public_story,
                moderation_status,
                updated_at
        `;
        const { rows } = await db.query(sql, [
            id,
            status,
            assignedStaff,
            referredSupportId,
            moderationStatus,
        ]);
        return rows[0] || null;
    },
};

module.exports = Story;
