const multer = require('multer');
const env = require('../config/env');

function notFoundHandler(_req, res) {
    res.status(404).json({ error: 'Route not found.' });
}

function errorHandler(err, _req, res, _next) {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: `Audio upload error: ${err.message}` });
    }

    const status = err.statusCode || 500;
    const message = status >= 500 && env.nodeEnv === 'production'
        ? 'Internal server error.'
        : err.message || 'Internal server error.';

    if (status >= 500) {
        console.error('[errorHandler]', err);
    }

    return res.status(status).json({ error: message });
}

module.exports = {
    notFoundHandler,
    errorHandler,
};
