const Company = require('../models/Company');
const { isValidUuid, normalizeEthiopianPhone } = require('../utils/validators');

async function listCompanies(req, res, next) {
    try {
        const verifiedOnly = req.query.verifiedOnly === 'true';
        const companies = await Company.findAll({ verifiedOnly });
        return res.json({ companies });
    } catch (err) {
        return next(err);
    }
}

async function getCompanyById(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid company UUID.' });
        }

        const company = await Company.findById(id);
        if (!company) {
            return res.status(404).json({ error: 'Organization not found.' });
        }

        return res.json({ company });
    } catch (err) {
        return next(err);
    }
}

async function createCompany(req, res, next) {
    try {
        const {
            organizationNameAm,
            organizationNameEn,
            contactPerson = null,
            phone = null,
            email = null,
            address = null,
            region,
            city,
        } = req.body;

        if (!organizationNameAm || !organizationNameEn || !region || !city) {
            return res.status(400).json({ error: 'organizationNameAm, organizationNameEn, region, and city are required.' });
        }

        const normalizedPhone = phone ? normalizeEthiopianPhone(phone) : null;
        if (phone && !normalizedPhone) {
            return res.status(400).json({ error: 'Invalid phone format. Use +251XXXXXXXXX or 3-4 digit shortcode.' });
        }

        const company = await Company.create({
            organizationNameAm,
            organizationNameEn,
            contactPerson,
            phone: normalizedPhone,
            email,
            address,
            region,
            city,
        });

        return res.status(201).json({ company });
    } catch (err) {
        return next(err);
    }
}

async function verifyCompany(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid company UUID.' });
        }

        const company = await Company.verify(id);
        if (!company) {
            return res.status(404).json({ error: 'Organization not found.' });
        }

        return res.json({ company });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    listCompanies,
    getCompanyById,
    createCompany,
    verifyCompany,
};
