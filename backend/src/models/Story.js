const db = require('../config/db');
const env = require('../config/env');

const Story = {
    async create({
        survivorId,
        incidentDate = null,
        incidentTimeAmount = null,
        incidentTimeUnit = null,
        violenceType = null,
        customCategory = null,
        title = null,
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
                incident_time_amount,
                incident_time_unit,
                violence_type,
                custom_category,
                title,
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
                $3,
                $4,
                $5::violence_type_enum,
                $6,
                $7,
                CASE WHEN $8::text IS NOT NULL THEN pgp_sym_encrypt($8::text, $14::text) ELSE NULL END,
                $9,
                $10,
                $11,
                $12::urgency_level_enum,
                $13
            )
            RETURNING
                id,
                survivor_id,
                incident_date,
                incident_time_amount,
                incident_time_unit,
                violence_type,
                custom_category,
                title,
                audio_url,
                audio_duration_seconds,
                urgency,
                status,
                is_public_story,
                moderation_status,
                likes_count,
                created_at
        `;
        const { rows } = await db.query(sql, [
            survivorId,
            incidentDate,
            incidentTimeAmount,
            incidentTimeUnit,
            violenceType,
            customCategory,
            title,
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

    async findPublicApproved({ violenceType = null } = {}) {
        const sql = `
            SELECT
                s.id,
                s.title,
                s.violence_type,
                s.custom_category,
                CASE
                    WHEN s.description_encrypted IS NOT NULL THEN pgp_sym_decrypt(s.description_encrypted, $1)
                    ELSE NULL
                END AS description,
                s.audio_url,
                s.audio_duration_seconds,
                s.likes_count,
                s.created_at,
                CASE
                    WHEN sv.location_encrypted IS NOT NULL THEN pgp_sym_decrypt(sv.location_encrypted, $1)
                    ELSE NULL
                END AS location,
                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'id', c.id,
                                'author', c.author_label,
                                'text', c.comment_text,
                                'created_at', c.created_at
                            )
                            ORDER BY c.created_at ASC
                        )
                        FROM story_comment c
                        WHERE c.story_id = s.id
                    ),
                    '[]'::json
                ) AS comments
            FROM story s
            JOIN survivor sv ON sv.id = s.survivor_id
            WHERE s.is_public_story = TRUE
              AND s.moderation_status = 'approved'
              AND ($2::violence_type_enum IS NULL OR s.violence_type = $2::violence_type_enum)
            ORDER BY s.created_at DESC
        `;
        const { rows } = await db.query(sql, [env.encryptionKey, violenceType]);
        return rows;
    },

    async incrementLikes(id) {
        const { rows } = await db.query(
            `UPDATE story
             SET likes_count = likes_count + 1
             WHERE id = $1
             RETURNING id, likes_count`,
            [id]
        );
        return rows[0] || null;
    },

    async addComment(storyId, { authorLabel = 'ስም ያልተገለጸ', commentText }) {
        const { rows } = await db.query(
            `INSERT INTO story_comment (story_id, author_label, comment_text)
             VALUES ($1, $2, $3)
             RETURNING id, story_id, author_label AS author, comment_text AS text, created_at`,
            [storyId, authorLabel, commentText]
        );
        return rows[0];
    },

    async findAllForStaff({ status = null, urgency = null, moderationStatus = null, role = 'support_staff' } = {}) {
        const isAdmin = role === 'admin';
        const sql = `
            SELECT
                s.id,
                s.survivor_id,
                s.incident_date,
                s.incident_time_amount,
                s.incident_time_unit,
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
                s.contacted,
                s.contacted_at,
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

    async updateById(id, { status = null, assignedStaff = null, referredSupportId = null, moderationStatus = null, contacted = null }) {
        const sql = `
            UPDATE story
            SET
                status = COALESCE($2::story_status_enum, status),
                assigned_staff = COALESCE($3::uuid, assigned_staff),
                referred_support_id = COALESCE($4::uuid, referred_support_id),
                moderation_status = COALESCE($5::moderation_status_enum, moderation_status),
                contacted = COALESCE($6::boolean, contacted),
                contacted_at = CASE
                    WHEN $6::boolean = TRUE AND contacted_at IS NULL THEN NOW()
                    WHEN $6::boolean = FALSE THEN NULL
                    ELSE contacted_at
                END
            WHERE id = $1
            RETURNING
                id,
                survivor_id,
                status,
                assigned_staff,
                referred_support_id,
                is_public_story,
                moderation_status,
                contacted,
                contacted_at,
                updated_at
        `;
        const { rows } = await db.query(sql, [
            id,
            status,
            assignedStaff,
            referredSupportId,
            moderationStatus,
            typeof contacted === 'boolean' ? contacted : null,
        ]);
        return rows[0] || null;
    },
};

module.exports = Story;
