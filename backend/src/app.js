const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const db = require('./config/db');
const { UPLOADS_ROOT } = require('./config/storage');
const storyRoutes = require('./routes/storyRoutes');
const survivorRoutes = require('./routes/survivorRoutes');
const supportRoutes = require('./routes/supportRoutes');
const companyRoutes = require('./routes/companyRoutes');
const authRoutes = require('./routes/authRoutes');
const chatRoutes = require('./routes/chatRoutes');
const donationRoutes = require('./routes/donationRoutes');
const { submitReport } = require('./controllers/storyController');
const uploadAudio = require('./middleware/uploadAudio');
const { noCache } = require('./middleware/privacyGuard');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(UPLOADS_ROOT));

app.get('/api/health', async (_req, res) => {
    try {
        await db.query('SELECT 1');
        res.json({ status: 'ok', db: 'connected' });
    } catch (err) {
        res.status(503).json({ status: 'error', db: 'disconnected', message: err.message });
    }
});

app.get('/api/db/status', async (_req, res, next) => {
    try {
        const { rows } = await db.query(`
            SELECT
                (SELECT COUNT(*)::int FROM company_contact) AS companies,
                (SELECT COUNT(*)::int FROM support) AS support_services,
                (SELECT COUNT(*)::int FROM survivor) AS survivors,
                (SELECT COUNT(*)::int FROM story) AS stories
        `);
        res.json({ status: 'connected', tables: rows[0] });
    } catch (err) {
        next(err);
    }
});

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.post('/api/reports', noCache, uploadAudio.single('audio'), submitReport);
app.use('/api/donations', donationRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/survivors', survivorRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/companies', companyRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
