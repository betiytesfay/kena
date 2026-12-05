const db = require('../config/db');
const env = require('../config/env');

const Survivor = {
    async create({
        alias = null,
        phone = null,
        location = null,
        preferredLanguage = 'am',
        preferredContactMethod = 'none',
        safeToContact = false,
        consentGiven = false,
    }) {
        const sql = `
            INSERT INTO survivor (
                alias,
                phone_encrypted,
                location_encrypted,
                preferred_language,
                preferred_contact_method,
                safe_to_contact,
                consent_given,
                consent_at
            )
            VALUES (
                $1,
                CASE WHEN $2::text IS NOT NULL THEN pgp_sym_encrypt($2::text, $8::text) ELSE NULL END,
                CASE WHEN $3::text IS NOT NULL THEN pgp_sym_encrypt($3::text, $8::text) ELSE NULL END,
                $4,
                $5::contact_method_enum,
                $6,
                $7,
                CASE WHEN $7 = TRUE THEN NOW() ELSE NULL END
            )
            RETURNING
                id,
                alias,
                preferred_language,
                preferred_contact_method,
                safe_to_contact,
                consent_given,
                consent_at,
                created_at
        `;
        const { rows } = await db.query(sql, [
            alias,
            phone,
            location,
            preferredLanguage,
            preferredContactMethod,
            Boolean(safeToContact),
            Boolean(consentGiven),
            env.encryptionKey,
        ]);
        return rows[0];
    },

    async updateContactPreference(id, { preferredContactMethod, phone, safeToContact, consentGiven }) {
        const sql = `
            UPDATE survivor
            SET
                preferred_contact_method = COALESCE($2::contact_method_enum, preferred_contact_method),
                phone_encrypted = CASE
                    WHEN $3::text IS NOT NULL THEN pgp_sym_encrypt($3::text, $6::text)
                    ELSE phone_encrypted
                END,
                safe_to_contact = COALESCE($4, safe_to_contact),
                consent_given = COALESCE($5, consent_given),
                consent_at = CASE
                    WHEN COALESCE($5, consent_given) = TRUE AND consent_at IS NULL THEN NOW()
                    WHEN COALESCE($5, consent_given) = FALSE THEN NULL
                    ELSE consent_at
                END
            WHERE id = $1
            RETURNING
                id,
                alias,
                preferred_language,
                preferred_contact_method,
                safe_to_contact,
                consent_given,
                consent_at,
                updated_at
        `;
        const { rows } = await db.query(sql, [
            id,
            preferredContactMethod || null,
            phone || null,
            typeof safeToContact === 'boolean' ? safeToContact : null,
            typeof consentGiven === 'boolean' ? consentGiven : null,
            env.encryptionKey,
        ]);
        return rows[0] || null;
    },

    async findById(id, { includeEncrypted = false } = {}) {
        const sql = includeEncrypted
            ? `
                SELECT
                    id,
                    alias,
                    CASE WHEN phone_encrypted IS NOT NULL THEN pgp_sym_decrypt(phone_encrypted, $2) ELSE NULL END AS phone,
                    CASE WHEN location_encrypted IS NOT NULL THEN pgp_sym_decrypt(location_encrypted, $2) ELSE NULL END AS location,
                    preferred_language,
                    preferred_contact_method,
                    safe_to_contact,
                    consent_given,
                    consent_at,
                    created_at,
                    updated_at
                FROM survivor
                WHERE id = $1
            `
            : `
                SELECT
                    id,
                    alias,
                    preferred_language,
                    preferred_contact_method,
                    safe_to_contact,
                    consent_given,
                    consent_at,
                    created_at,
                    updated_at
                FROM survivor
                WHERE id = $1
            `;

        const params = includeEncrypted ? [id, env.encryptionKey] : [id];
        const { rows } = await db.query(sql, params);
        return rows[0] || null;
    },

    async deleteAllData(id) {
        const { rows } = await db.query('SELECT delete_survivor_data($1) AS deleted', [id]);
        return Boolean(rows[0]?.deleted);
    },
};

module.exports = Survivor;
