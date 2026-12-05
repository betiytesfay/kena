const SupportTeam = require('../models/SupportTeam');
const {
    SERVICE_TYPES,
    isValidUuid,
    normalizeEthiopianPhone,
    isOneOf,
} = require('../utils/validators');

async function listSupport(req, res, next) {
    try {
        const {
            region = null,
            city = null,
            serviceType = null,
            language = null,
            is247 = null,
            search = null,
        } = req.query;

        if (serviceType && !isOneOf(serviceType, SERVICE_TYPES)) {
            return res.status(400).json({ error: `Invalid serviceType. Allowed: ${SERVICE_TYPES.join(', ')}` });
        }

        const parsed247 = is247 === 'true' ? true : is247 === 'false' ? false : null;
        const services = await SupportTeam.findActive({
            region,
            city,
            serviceType,
            language,
            is247: parsed247,
            search,
        });

        return res.json({ services });
    } catch (err) {
        return next(err);
    }
}

async function getSupportById(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid support UUID.' });
        }

        const service = await SupportTeam.findById(id);
        if (!service) {
            return res.status(404).json({ error: 'Support service not found.' });
        }

        return res.json({ service });
    } catch (err) {
        return next(err);
    }
}

async function createSupport(req, res, next) {
    try {
        const {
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
        } = req.body;

        if (!isValidUuid(companyContactId)) {
            return res.status(400).json({ error: 'Valid companyContactId UUID is required.' });
        }
        if (!isOneOf(serviceType, SERVICE_TYPES)) {
            return res.status(400).json({ error: `Invalid serviceType. Allowed: ${SERVICE_TYPES.join(', ')}` });
        }
        if (!nameAm || !nameEn || !region || !city) {
            return res.status(400).json({ error: 'nameAm, nameEn, region, and city are required.' });
        }

        const normalizedPhone = phone ? normalizeEthiopianPhone(phone) : null;
        if (phone && !normalizedPhone) {
            return res.status(400).json({ error: 'Invalid phone format. Use +251XXXXXXXXX or 3-4 digit shortcode.' });
        }

        const service = await SupportTeam.create({
            companyContactId,
            serviceType,
            nameAm,
            nameEn,
            descriptionAm,
            descriptionEn,
            region,
            city,
            address,
            phone: normalizedPhone,
            hours,
            is247,
            cost,
            languages,
        });

        return res.status(201).json({ service });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    listSupport,
    getSupportById,
    createSupport,
};
