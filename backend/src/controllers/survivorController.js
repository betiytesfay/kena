const Survivor = require('../models/Survivor');
const {
    LANGUAGES,
    CONTACT_METHODS,
    isValidUuid,
    normalizeEthiopianPhone,
    isOneOf,
} = require('../utils/validators');

async function createSurvivor(req, res, next) {
    try {
        const {
            alias = null,
            phone = null,
            location = null,
            preferredLanguage = 'am',
            preferredContactMethod = 'none',
            safeToContact = false,
            consentGiven = false,
        } = req.body;

        if (!isOneOf(preferredLanguage, LANGUAGES)) {
            return res.status(400).json({ error: `Invalid preferredLanguage. Allowed: ${LANGUAGES.join(', ')}` });
        }
        if (!isOneOf(preferredContactMethod, CONTACT_METHODS)) {
            return res.status(400).json({ error: `Invalid preferredContactMethod. Allowed: ${CONTACT_METHODS.join(', ')}` });
        }

        const normalizedPhone = phone ? normalizeEthiopianPhone(phone) : null;
        if (phone && !normalizedPhone) {
            return res.status(400).json({ error: 'Invalid Ethiopian phone format. Use +2519XXXXXXXX or 09XXXXXXXX.' });
        }

        const survivor = await Survivor.create({
            alias,
            phone: normalizedPhone,
            location,
            preferredLanguage,
            preferredContactMethod,
            safeToContact: Boolean(safeToContact),
            consentGiven: Boolean(consentGiven),
        });

        return res.status(201).json({ survivor });
    } catch (err) {
        return next(err);
    }
}

async function updateContactPreference(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid survivor UUID.' });
        }

        const { preferredContactMethod, phone, safeToContact, consentGiven } = req.body;

        if (preferredContactMethod && !isOneOf(preferredContactMethod, CONTACT_METHODS)) {
            return res.status(400).json({ error: `Invalid preferredContactMethod. Allowed: ${CONTACT_METHODS.join(', ')}` });
        }

        const normalizedPhone = phone ? normalizeEthiopianPhone(phone) : null;
        if (phone && !normalizedPhone) {
            return res.status(400).json({ error: 'Invalid Ethiopian phone format. Use +2519XXXXXXXX or 09XXXXXXXX.' });
        }

        const updated = await Survivor.updateContactPreference(id, {
            preferredContactMethod,
            phone: normalizedPhone,
            safeToContact,
            consentGiven,
        });

        if (!updated) {
            return res.status(404).json({ error: 'Survivor record not found.' });
        }

        return res.json({ survivor: updated });
    } catch (err) {
        return next(err);
    }
}

async function getSurvivor(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid survivor UUID.' });
        }

        const basic = await Survivor.findById(id, { includeEncrypted: false });
        if (!basic) {
            return res.status(404).json({ error: 'Survivor record not found.' });
        }

        const canSeeIdentity = req.userRole === 'admin' || basic.consent_given === true;
        if (!canSeeIdentity) {
            return res.json({
                survivor: {
                    id: basic.id,
                    preferred_language: basic.preferred_language,
                    preferred_contact_method: basic.preferred_contact_method,
                    safe_to_contact: basic.safe_to_contact,
                    consent_given: basic.consent_given,
                    created_at: basic.created_at,
                },
            });
        }

        const full = await Survivor.findById(id, { includeEncrypted: true });
        return res.json({ survivor: full });
    } catch (err) {
        return next(err);
    }
}

async function deleteMyData(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid survivor UUID.' });
        }

        const deleted = await Survivor.deleteAllData(id);
        if (!deleted) {
            return res.status(404).json({ error: 'Survivor record not found.' });
        }

        return res.json({ deleted: true, message: 'All survivor and story data permanently deleted.' });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    createSurvivor,
    updateContactPreference,
    getSurvivor,
    deleteMyData,
};
