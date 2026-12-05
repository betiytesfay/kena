const db = require('../config/db');
const env = require('../config/env');
const { SESSION_COOKIE, hashToken, parseCookies } = require('../controllers/authController');

function noCache(_req, res, next) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    next();
}

function requireRole(...allowedRoles) {
    return async (req, res, next) => {
        try {
            const apiKey = req.header('x-api-key') || '';
            let role = null;
            let staffId = null;

            if (env.adminApiKey && apiKey === env.adminApiKey) {
                role = 'admin';
            } else if (env.staffApiKey && apiKey === env.staffApiKey) {
                role = 'support_staff';
            } else {
                const cookies = parseCookies(req.headers.cookie);
                const token = cookies[SESSION_COOKIE];
                if (token) {
                    const { rows } = await db.query(
                        `SELECT a.id, a.role
                         FROM staff_session s
                         JOIN staff_account a ON a.id = s.staff_id
                         WHERE s.token_hash = $1
                           AND s.expires_at > NOW()
                           AND a.is_active = TRUE`,
                        [hashToken(token)]
                    );
                    if (rows[0]) {
                        role = rows[0].role;
                        staffId = rows[0].id;
                    }
                }
            }

            if (!role) {
                return res.status(401).json({ error: 'Unauthorized: staff login or valid API key required.' });
            }

            if (!allowedRoles.includes(role)) {
                return res.status(403).json({ error: 'Forbidden: insufficient role permissions.' });
            }

            req.userRole = role;
            req.staffId = staffId;
            return next();
        } catch (err) {
            return next(err);
        }
    };
}

module.exports = {
    noCache,
    requireRole,
};
