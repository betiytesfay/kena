const crypto = require('crypto');
const db = require('../config/db');
const env = require('../config/env');

const SESSION_COOKIE = 'kena_staff_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest();
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
    if (!storedHash || typeof storedHash !== 'string') return false;
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
    const [, salt, expectedHex] = parts;
    const actual = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
}

function parseCookies(cookieHeader) {
    const out = {};
    if (!cookieHeader) return out;
    for (const part of cookieHeader.split(';')) {
        const idx = part.indexOf('=');
        if (idx > 0) {
            const k = part.slice(0, idx).trim();
            const v = part.slice(idx + 1).trim();
            out[k] = decodeURIComponent(v);
        }
    }
    return out;
}

async function login(req, res, next) {
    try {
        const { email = '', password = '' } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (!normalizedEmail || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        const { rows } = await db.query(
            `SELECT id, email, display_name, password_hash, role, is_active
             FROM staff_account
             WHERE LOWER(email) = $1`,
            [normalizedEmail]
        );

        const user = rows[0];
        if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const token = crypto.randomBytes(32).toString('base64url');
        const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

        await db.query(
            `INSERT INTO staff_session (token_hash, staff_id, expires_at)
             VALUES ($1, $2, $3)`,
            [hashToken(token), user.id, expiresAt]
        );

        res.cookie(SESSION_COOKIE, token, {
            httpOnly: true,
            secure: env.nodeEnv === 'production',
            sameSite: 'lax',
            path: '/',
            expires: expiresAt,
        });

        return res.json({
            staff: {
                id: user.id,
                email: user.email,
                displayName: user.display_name,
                role: user.role,
            },
        });
    } catch (err) {
        return next(err);
    }
}

async function me(req, res, next) {
    try {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies[SESSION_COOKIE];
        if (!token) {
            return res.status(401).json({ error: 'Not authenticated.' });
        }

        const { rows } = await db.query(
            `SELECT a.id, a.email, a.display_name, a.role
             FROM staff_session s
             JOIN staff_account a ON a.id = s.staff_id
             WHERE s.token_hash = $1
               AND s.expires_at > NOW()
               AND a.is_active = TRUE`,
            [hashToken(token)]
        );

        const user = rows[0];
        if (!user) {
            return res.status(401).json({ error: 'Session expired or invalid.' });
        }

        return res.json({
            staff: {
                id: user.id,
                email: user.email,
                displayName: user.display_name,
                role: user.role,
            },
        });
    } catch (err) {
        return next(err);
    }
}

async function logout(req, res, next) {
    try {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies[SESSION_COOKIE];
        if (token) {
            await db.query('DELETE FROM staff_session WHERE token_hash = $1', [hashToken(token)]);
        }
        res.clearCookie(SESSION_COOKIE, { path: '/' });
        return res.json({ ok: true });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    SESSION_COOKIE,
    hashToken,
    hashPassword,
    parseCookies,
    login,
    me,
    logout,
};
