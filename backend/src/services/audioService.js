const fs = require('fs');
const path = require('path');
const { VOICE_STORIES_DIR } = require('../config/storage');

function getAudioUrl(file) {
    if (!file) return null;
    return `/uploads/voice-stories/${file.filename}`;
}

async function deleteAudioFile(audioUrl) {
    if (!audioUrl || typeof audioUrl !== 'string') return;
    const filename = path.basename(audioUrl);
    const fullPath = path.join(VOICE_STORIES_DIR, filename);
    try {
        await fs.promises.unlink(fullPath);
    } catch (err) {
        if (err.code !== 'ENOENT') {
            console.error('[audioService] Failed to delete audio file:', err.message);
        }
    }
}

module.exports = {
    getAudioUrl,
    deleteAudioFile,
};
