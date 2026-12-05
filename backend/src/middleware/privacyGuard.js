const env = require('../config/env');

function noCache(_req, res, next) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    next();
}

function requireRole(...allowedRoles) {
    return (req, res, next) => {
        const apiKey = req.header('x-api-key') || '';

        let role = null;
        if (env.adminApiKey && apiKey === env.adminApiKey) {
            role = 'admin';
        } else if (env.staffApiKey && apiKey === env.staffApiKey) {
            role = 'support_staff';
        }

        if (!role) {
            return res.status(401).json({ error: 'Unauthorized: valid staff or admin API key required.' });
        }

        if (!allowedRoles.includes(role)) {
            return res.status(403).json({ error: 'Forbidden: insufficient role permissions.' });
        }

        req.userRole = role;
        return next();
    };
}

module.exports = {
    noCache,
    requireRole,
};
