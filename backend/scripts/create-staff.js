const db = require('../src/config/db');
const { hashPassword } = require('../src/controllers/authController');

async function main() {
    const [, , emailArg, passwordArg, nameArg, roleArg] = process.argv;
    const email = (emailArg || process.env.STAFF_EMAIL || '').trim().toLowerCase();
    const password = passwordArg || process.env.STAFF_PASSWORD || '';
    const displayName = (nameArg || process.env.STAFF_NAME || 'Support Admin').trim();
    const role = roleArg || process.env.STAFF_ROLE || 'admin';

    if (!email || !password || !['admin', 'support_staff'].includes(role)) {
        console.error('Usage: node scripts/create-staff.js <email> <password> [displayName] [admin|support_staff]');
        process.exit(1);
    }

    const passwordHash = hashPassword(password);

    const { rows } = await db.query(
        `INSERT INTO staff_account (email, display_name, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (LOWER(email))
         DO UPDATE SET display_name = EXCLUDED.display_name,
                       password_hash = EXCLUDED.password_hash,
                       role = EXCLUDED.role,
                       is_active = TRUE
         RETURNING id, email, display_name, role`,
        [email, displayName, passwordHash, role]
    );

    console.log('Staff account ready:', rows[0]);
    await db.pool.end();
}

main().catch((err) => {
    console.error('Failed to create staff account:', err.message);
    process.exit(1);
});
