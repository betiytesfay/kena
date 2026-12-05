const db = require('../config/db');

const SupportTeam = {
    async findActive({ region = null, city = null, serviceType = null, language = null, is247 = null, search = null } = {}) {
        const sql = `
            SELECT
                sp.id,
                sp.company_contact_id,
                sp.service_type,
                sp.name_am,
                sp.name_en,
                sp.description_am,
                sp.description_en,
                sp.region,
                sp.city,
                sp.address,
                sp.phone,
                sp.hours,
                sp.is_24_7,
                sp.cost,
                sp.languages,
                sp.is_active,
                cc.organization_name_am,
                cc.organization_name_en,
                cc.verified AS organization_verified
            FROM support sp
            JOIN company_contact cc ON cc.id = sp.company_contact_id
            WHERE sp.is_active = TRUE
              AND ($1::text IS NULL OR LOWER(sp.region) = LOWER($1))
              AND ($2::text IS NULL OR LOWER(sp.city) = LOWER($2))
              AND ($3::service_type_enum IS NULL OR sp.service_type = $3::service_type_enum)
              AND ($4::text IS NULL OR $4 = ANY(sp.languages))
              AND ($5::boolean IS NULL OR sp.is_24_7 = $5)
              AND (
                  $6::text IS NULL OR
                  sp.name_am ILIKE '%' || $6 || '%' OR
                  sp.name_en ILIKE '%' || $6 || '%' OR
                  sp.region ILIKE '%' || $6 || '%' OR
                  sp.city ILIKE '%' || $6 || '%'
              )
            ORDER BY sp.is_24_7 DESC, sp.name_en ASC
        `;
        const { rows } = await db.query(sql, [
            region,
            city,
            serviceType,
            language,
            typeof is247 === 'boolean' ? is247 : null,
            search,
        ]);
        return rows;
    },

    async findById(id) {
        const sql = `
            SELECT
                sp.*,
                cc.organization_name_am,
                cc.organization_name_en,
                cc.verified AS organization_verified
            FROM support sp
            JOIN company_contact cc ON cc.id = sp.company_contact_id
            WHERE sp.id = $1
        `;
        const { rows } = await db.query(sql, [id]);
        return rows[0] || null;
    },

    async create({
        companyContactId,
        serviceType,
        nameAm,
        nameEn,
        descriptionAm = null,
        descriptionEn = null,
        region,
        city,
        address = null,
        phone = null,
        hours = null,
        is247 = false,
        cost = 'free',
        languages = ['am'],
    }) {
        const sql = `
            INSERT INTO support (
                company_contact_id,
                service_type,
                name_am,
                name_en,
                description_am,
                description_en,
                region,
                city,
                address,
                phone,
                hours,
                is_24_7,
                cost,
                languages
            )
            VALUES ($1, $2::service_type_enum, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::service_cost_enum, $14)
            RETURNING *
        `;
        const { rows } = await db.query(sql, [
            companyContactId,
            serviceType,
            nameAm,
            nameEn,
            descriptionAm,
            descriptionEn,
            region,
            city,
            address,
            phone,
            hours,
            Boolean(is247),
            cost,
            languages,
        ]);
        return rows[0];
    },
};

module.exports = SupportTeam;
