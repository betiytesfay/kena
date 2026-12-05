const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT) || 5000,
    databaseUrl: process.env.DATABASE_URL || '',
    encryptionKey: process.env.ENCRYPTION_KEY || '',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    adminApiKey: process.env.ADMIN_API_KEY || '',
    staffApiKey: process.env.STAFF_API_KEY || '',
    addisApiKey: process.env.ADDIS_API_KEY || '',
    chapaSecretKey: process.env.CHAPA_SECRET_KEY || '',
    maxAudioSizeMb: Number(process.env.MAX_AUDIO_SIZE_MB) || 15,
};

if (!env.databaseUrl) {
    console.warn('[env] WARNING: DATABASE_URL is not set.');
}

if (!env.encryptionKey) {
    console.warn('[env] WARNING: ENCRYPTION_KEY is not set.');
}

module.exports = env;
