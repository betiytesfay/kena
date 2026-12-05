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
    containsBlockedWords,
} = require('../utils/validators');

async function submitStory(req, res, next) {
    const audioUrl = getAudioUrl(req.file);
    try {
        const {
            survivorId,
            incidentDate = null,
            incidentTimeAmount = null,
            incidentTimeUnit = null,
            violenceType = null,
            customCategory = null,
            title = null,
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

        if (violenceType && !isOneOf(violenceType, VIOLENCE_TYPES)) {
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
            incidentTimeAmount: incidentTimeAmount ? Number(incidentTimeAmount) : null,
            incidentTimeUnit: incidentTimeUnit || null,
            violenceType: violenceType || null,
            customCategory: typeof customCategory === 'string' && customCategory.trim() ? customCategory.trim() : null,
            title: typeof title === 'string' && title.trim() ? title.trim() : null,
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

async function getPublicStories(req, res, next) {
    try {
        const violenceType = req.query.violenceType || null;
        if (violenceType && !isOneOf(violenceType, VIOLENCE_TYPES)) {
            return res.status(400).json({ error: `Invalid violenceType. Allowed: ${VIOLENCE_TYPES.join(', ')}` });
        }
        const stories = await Story.findPublicApproved({ violenceType });
        return res.json({ stories });
    } catch (err) {
        return next(err);
    }
}

async function likeStory(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid story UUID.' });
        }
        const updated = await Story.incrementLikes(id);
        if (!updated) {
            return res.status(404).json({ error: 'Story not found.' });
        }
        return res.json(updated);
    } catch (err) {
        return next(err);
    }
}

async function commentOnStory(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidUuid(id)) {
            return res.status(400).json({ error: 'Invalid story UUID.' });
        }
        const { text = '', author = 'ስም ያልተገለጸ' } = req.body;
        const trimmed = typeof text === 'string' ? text.trim() : '';
        if (!trimmed || trimmed.length > 1000) {
            return res.status(400).json({ error: 'Comment must be between 1 and 1000 characters.' });
        }
        if (containsBlockedWords(trimmed)) {
            return res.status(400).json({
                error: 'ይህ አስተያየት ተገቢ አይደለም። እባክዎ የድጋፍ ቃላትን ብቻ ይጠቀሙ።',
            });
        }
        const comment = await Story.addComment(id, {
            authorLabel: typeof author === 'string' && author.trim() ? author.trim() : 'ስም ያልተገለጸ',
            commentText: trimmed,
        });
        return res.status(201).json({ comment });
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

        const { status = null, assignedStaff = null, referredSupportId = null, moderationStatus = null, contacted = null } = req.body;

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
            contacted: typeof contacted === 'boolean' ? contacted : null,
        });

        if (!updated) {
            return res.status(404).json({ error: 'Story not found.' });
        }

        return res.json({ story: updated });
    } catch (err) {
        return next(err);
    }
}

async function submitReport(req, res, next) {
    const audioUrl = getAudioUrl(req.file);
    try {
        const {
            city = '',
            story = '',
            timeAmount,
            timeUnit,
            audioDurationSeconds = null,
            phone = null,
            reviewConsent = false,
            callbackConsent = false,
            language = 'am',
        } = req.body;

        const trimmedStory = typeof story === 'string' ? story.trim() : '';
        const trimmedCity = typeof city === 'string' ? city.trim() : '';
        const hasReviewConsent = reviewConsent === true || reviewConsent === 'true';
        const hasCallbackConsent = callbackConsent === true || callbackConsent === 'true';

        if (!hasReviewConsent) {
            await deleteAudioFile(audioUrl);
            return res.status(400).json({ error: 'Consent is required to submit a report.' });
        }
        if (!audioUrl && (!trimmedStory || trimmedStory.length > 5000)) {
            return res.status(400).json({ error: 'Please write your story or record a voice message.' });
        }

        const parsedAmount = Number(timeAmount);
        if (!Number.isInteger(parsedAmount) || parsedAmount < 1 || parsedAmount > 1200) {
            await deleteAudioFile(audioUrl);
            return res.status(400).json({ error: 'timeAmount must be an integer between 1 and 1200.' });
        }
        if (!isOneOf(timeUnit, ['days', 'months'])) {
            await deleteAudioFile(audioUrl);
            return res.status(400).json({ error: 'timeUnit must be "days" or "months".' });
        }

        let normalizedPhone = null;
        if (phone && typeof phone === 'string' && phone.trim()) {
            if (!hasCallbackConsent) {
                await deleteAudioFile(audioUrl);
                return res.status(400).json({ code: 'callback_consent_required', error: 'Callback consent is required when providing a phone number.' });
            }
            normalizedPhone = normalizeEthiopianPhone(phone.trim());
            if (!normalizedPhone) {
                await deleteAudioFile(audioUrl);
                return res.status(400).json({ code: 'invalid_phone', error: 'Invalid Ethiopian phone format. Use +2519XXXXXXXX or 09XXXXXXXX.' });
            }
        }

        const parsedDuration = audioDurationSeconds ? Number(audioDurationSeconds) : null;
        const preferredLanguage = isOneOf(language, LANGUAGES) ? language : 'am';
        const newSurvivor = await Survivor.create({
            location: trimmedCity || null,
            phone: normalizedPhone,
            preferredLanguage,
            preferredContactMethod: normalizedPhone ? 'phone' : 'none',
            safeToContact: Boolean(normalizedPhone && hasCallbackConsent),
            consentGiven: true,
        });

        const createdStory = await Story.create({
            survivorId: newSurvivor.id,
            incidentTimeAmount: parsedAmount,
            incidentTimeUnit: timeUnit,
            violenceType: null,
            description: trimmedStory || null,
            audioUrl,
            audioDurationSeconds: parsedDuration && parsedDuration > 0 ? parsedDuration : null,
            urgency: 'medium',
            isPublicStory: false,
        });

        return res.status(201).json({
            survivorId: newSurvivor.id,
            storyId: createdStory.id,
            status: createdStory.status,
            audioUrl: createdStory.audio_url,
        });
    } catch (err) {
        await deleteAudioFile(audioUrl);
        return next(err);
    }
}

module.exports = {
    submitStory,
    submitReport,
    getPublicStories,
    likeStory,
    commentOnStory,
    getStaffStories,
    updateStory,
};
