const db = require('../config/db');

const Company = {
    async findAll({ verifiedOnly = false } = {}) {
        const sql = `
            SELECT
                id,
                organization_name_am,
                organization_name_en,
                contact_person,
                phone,
                email,
                address,
                region,
                city,
                verified,
                verified_at,
                created_at
            FROM company_contact
            WHERE ($1::boolean = FALSE OR verified = TRUE)
            ORDER BY created_at DESC
        `;
        const { rows } = await db.query(sql, [Boolean(verifiedOnly)]);
        return rows;
    },

    async findById(id) {
        const { rows } = await db.query('SELECT * FROM company_contact WHERE id = $1', [id]);
        return rows[0] || null;
    },

    async create({
        organizationNameAm,
        organizationNameEn,
        contactPerson = null,
        phone = null,
        email = null,
        address = null,
        region,
        city,
    }) {
        const sql = `
            INSERT INTO company_contact (
                organization_name_am,
                organization_name_en,
                contact_person,
                phone,
                email,
                address,
                region,
                city
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `;
        const { rows } = await db.query(sql, [
            organizationNameAm,
            organizationNameEn,
            contactPerson,
            phone,
            email,
            address,
            region,
            city,
        ]);
        return rows[0];
    },

    async verify(id) {
        const sql = `
            UPDATE company_contact
            SET verified = TRUE,
                verified_at = COALESCE(verified_at, NOW())
            WHERE id = $1
            RETURNING *
        `;
        const { rows } = await db.query(sql, [id]);
        return rows[0] || null;
    },
};

module.exports = Company;
