const crypto = require('crypto');
const path = require('path');
const multer = require('multer');
const env = require('../config/env');
const { VOICE_STORIES_DIR, ensureStorageDirs } = require('../config/storage');

const ALLOWED_AUDIO_MIMES = new Set([
    'audio/webm',
    'audio/ogg',
    'audio/mpeg',
    'audio/mp3',
    'audio/mp4',
    'audio/wav',
    'audio/x-wav',
    'audio/aac',
]);

const storage = multer.diskStorage({
    destination(_req, _file, cb) {
        ensureStorageDirs();
        cb(null, VOICE_STORIES_DIR);
    },
    filename(_req, file, cb) {
        const ext = path.extname(file.originalname || '').toLowerCase() || '.webm';
        const safeName = `${crypto.randomUUID()}${ext}`;
        cb(null, safeName);
    },
});

function fileFilter(_req, file, cb) {
    const baseMime = (file.mimetype || '').split(';')[0].trim().toLowerCase();
    if (ALLOWED_AUDIO_MIMES.has(baseMime) || baseMime.startsWith('audio/')) {
        cb(null, true);
    } else {
        const err = new Error('Unsupported audio format. Allowed: webm, ogg, mp3, mp4, wav, aac.');
        err.statusCode = 400;
        cb(err);
    }
}

const uploadAudio = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: env.maxAudioSizeMb * 1024 * 1024,
    },
});

module.exports = uploadAudio;
