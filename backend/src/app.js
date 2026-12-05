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
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.corsOrigin }));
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

app.use('/api/stories', storyRoutes);
app.use('/api/survivors', survivorRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/companies', companyRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
