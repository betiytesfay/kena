const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ETH_PHONE_REGEX = /^\+251[0-9]{9}$/;
const SHORTCODE_REGEX = /^[0-9]{3,4}$/;

const VIOLENCE_TYPES = ['physical', 'sexual', 'psychological', 'economic', 'online', 'other'];
const URGENCY_LEVELS = ['low', 'medium', 'high', 'emergency'];
const STORY_STATUSES = ['submitted', 'under_review', 'referred', 'closed'];
const SERVICE_TYPES = ['legal', 'healthcare', 'psychosocial', 'shelter', 'police', 'hotline'];
const CONTACT_METHODS = ['none', 'in_app_chat', 'phone', 'sms', 'whatsapp'];
const MODERATION_STATUSES = ['pending', 'approved', 'rejected'];
const LANGUAGES = ['am', 'en', 'om', 'ti', 'so'];

const BLOCKED_COMMENT_TERMS = [
    'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'slut', 'whore',
    'idiot', 'stupid', 'dumb', 'liar', 'fake', 'shut up', 'kill yourself',
    'die', 'worthless', 'ugly', 'shame on you', 'you deserved it',
    'ውሸታም', 'ደደብ', 'ባለጌ', 'ዝም በይ', 'ዝም በል', 'አትዋሺ', 'ብልግና', 'ሞኝ',
];

function containsBlockedWords(text) {
    if (!text || typeof text !== 'string') return false;
    const lower = text.toLowerCase();
    return BLOCKED_COMMENT_TERMS.some((term) => {
        if (/^[a-z\s]+$/.test(term)) {
            const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
        }
        return lower.includes(term);
    });
}

function isValidUuid(value) {
    return typeof value === 'string' && UUID_REGEX.test(value);
}

function normalizeEthiopianPhone(phone) {
    if (!phone || typeof phone !== 'string') return null;
    const cleaned = phone.replace(/[\s-]/g, '');
    if (ETH_PHONE_REGEX.test(cleaned) || SHORTCODE_REGEX.test(cleaned)) {
        return cleaned;
    }
    if (/^0[79][0-9]{8}$/.test(cleaned)) {
        return `+251${cleaned.slice(1)}`;
    }
    return null;
}

function isOneOf(value, allowed) {
    return typeof value === 'string' && allowed.includes(value);
}

module.exports = {
    VIOLENCE_TYPES,
    URGENCY_LEVELS,
    STORY_STATUSES,
    SERVICE_TYPES,
    CONTACT_METHODS,
    MODERATION_STATUSES,
    LANGUAGES,
    isValidUuid,
    normalizeEthiopianPhone,
    isOneOf,
    containsBlockedWords,
};
