const fs = require('fs');
const path = require('path');

const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');
const VOICE_STORIES_DIR = path.join(UPLOADS_ROOT, 'voice-stories');

function ensureStorageDirs() {
    fs.mkdirSync(VOICE_STORIES_DIR, { recursive: true });
}

ensureStorageDirs();

module.exports = {
    UPLOADS_ROOT,
    VOICE_STORIES_DIR,
    ensureStorageDirs,
};
