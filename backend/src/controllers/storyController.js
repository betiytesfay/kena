const Story = require('../models/Story');
const Survivor = require('../models/Survivor');
const { getAudioUrl, deleteAudioFile } = require('../services/audioService');
const {
    VIOLENCE_TYPES,
    URGENCY_LEVELS,
    STORY_STATUSES,
    MODERATION_STATUSES,
    LANGUAGES,
    CONTACT_METHODS,
    isValidUuid,
    normalizeEthiopianPhone,
    isOneOf,
} = require('../utils/validators');

async function submitStory(req, res, next) {
    const audioUrl = getAudioUrl(req.file);
    try {
        const {
            survivorId,
            incidentDate = null,
            violenceType = 'other',
            description = null,
            audioDurationSeconds = null,
            perpetratorRelationship = null,
            urgency = 'medium',
            isPublicStory = false,
            preferredLanguage = 'am',
            preferredContactMethod = 'none',
            phone = null,
            location = null,
            safeToContact = false,
            consentGiven = false,
        } = req.body;

        const trimmedDesc = typeof description === 'string' && description.trim() ? description.trim() : null;

        if (!trimmedDesc && !audioUrl) {
            return res.status(400).json({ error: 'Please provide either a text description or an audio recording.' });
        }

        if (!isOneOf(violenceType, VIOLENCE_TYPES)) {
            await deleteAudioFile(audioUrl);
            return res.status(400).json({ error: `Invalid violenceType. Allowed: ${VIOLENCE_TYPES.join(', ')}` });
        }

        if (!isOneOf(urgency, URGENCY_LEVELS)) {
            await deleteAudioFile(audioUrl);
            return res.status(400).json({ error: `Invalid urgency. Allowed: ${URGENCY_LEVELS.join(', ')}` });
        }

        let resolvedSurvivorId = survivorId;
        if (resolvedSurvivorId) {
            if (!isValidUuid(resolvedSurvivorId)) {
                await deleteAudioFile(audioUrl);
                return res.status(400).json({ error: 'Invalid survivorId UUID.' });
            }
        } else {
            const lang = isOneOf(preferredLanguage, LANGUAGES) ? preferredLanguage : 'am';
            const contactMethod = isOneOf(preferredContactMethod, CONTACT_METHODS) ? preferredContactMethod : 'none';
            const normalizedPhone = phone ? normalizeEthiopianPhone(phone) : null;
            if (phone && !normalizedPhone) {
                await deleteAudioFile(audioUrl);
                return res.status(400).json({ error: 'Invalid Ethiopian phone format. Use +2519XXXXXXXX or 09XXXXXXXX.' });
            }

            const newSurvivor = await Survivor.create({
                phone: normalizedPhone,
                location: typeof location === 'string' && location.trim() ? location.trim() : null,
                preferredLanguage: lang,
                preferredContactMethod: contactMethod,
                safeToContact: safeToContact === true || safeToContact === 'true',
                consentGiven: consentGiven === true || consentGiven === 'true',
            });
            resolvedSurvivorId = newSurvivor.id;
        }

        const parsedDuration = audioDurationSeconds ? Number(audioDurationSeconds) : null;
        if (parsedDuration !== null && (!Number.isInteger(parsedDuration) || parsedDuration <= 0)) {
            await deleteAudioFile(audioUrl);
            return res.status(400).json({ error: 'audioDurationSeconds must be a positive integer.' });
        }

        const story = await Story.create({
            survivorId: resolvedSurvivorId,
            incidentDate: incidentDate || null,
            violenceType,
            description: trimmedDesc,
            audioUrl,
            audioDurationSeconds: parsedDuration,
            perpetratorRelationship: perpetratorRelationship || null,
            urgency,
            isPublicStory: isPublicStory === true || isPublicStory === 'true',
        });

        return res.status(201).json({
            survivorId: resolvedSurvivorId,
            story,
        });
    } catch (err) {
        await deleteAudioFile(audioUrl);
        return next(err);
    }
}

async function getPublicStories(_req, res, next) {
    try {
        const stories = await Story.findPublicApproved();
        return res.json({ stories });
    } catch (err) {
        return next(err);
    }
}

async function getStaffStories(req, res, next) {
    try {
        const { status = null, urgency = null, moderationStatus = null } = req.query;

        if (status && !isOneOf(status, STORY_STATUSES)) {
            return res.status(400).json({ error: `Invalid status. Allowed: ${STORY_STATUSES.join(', ')}` });
        }
        if (urgency && !isOneOf(urgency, URGENCY_LEVELS)) {
            return res.status(400).json({ error: `Invalid urgency. Allowed: ${URGENCY_LEVELS.join(', ')}` });
        }
        if (moderationStatus && !isOneOf(moderationStatus, MODERATION_STATUSES)) {
            return res.status(400).json({ error: `Invalid moderationStatus. Allowed: ${MODERATION_STATUSES.join(', ')}` });
        }

        const stories = await Story.findAllForStaff({
            status,
            urgency,
            moderationStatus,
            role: req.userRole,
        });
        return res.json({ stories });
    } catch (err) {
        return next(err);
    }
}

async function updateStory(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid story UUID.' });
        }

        const { status = null, assignedStaff = null, referredSupportId = null, moderationStatus = null } = req.body;

        if (status && !isOneOf(status, STORY_STATUSES)) {
            return res.status(400).json({ error: `Invalid status. Allowed: ${STORY_STATUSES.join(', ')}` });
        }
        if (moderationStatus && !isOneOf(moderationStatus, MODERATION_STATUSES)) {
            return res.status(400).json({ error: `Invalid moderationStatus. Allowed: ${MODERATION_STATUSES.join(', ')}` });
        }
        if (assignedStaff && !isValidUuid(assignedStaff)) {
            return res.status(400).json({ error: 'Invalid assignedStaff UUID.' });
        }
        if (referredSupportId && !isValidUuid(referredSupportId)) {
            return res.status(400).json({ error: 'Invalid referredSupportId UUID.' });
        }

        const updated = await Story.updateById(id, {
            status,
            assignedStaff,
            referredSupportId,
            moderationStatus,
        });

        if (!updated) {
            return res.status(404).json({ error: 'Story not found.' });
        }

        return res.json({ story: updated });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    submitStory,
    getPublicStories,
    getStaffStories,
    updateStory,
};
