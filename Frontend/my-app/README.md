# Kena Frontend & Confidential Support Portal

Next.js application providing a safety-first decoy entry page, multilingual survivor reporting & support directory (`am`, `om`, `ti`, `so`), moderated public stories, and a protected staff/admin portal at `/admin`.

## Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env.local` or any real secrets):

```bash
cp .env.example .env.local
```

Required variables:

- `DATABASE_URL`: PostgreSQL connection string for the UTF-8 Kena database.
- `STORY_ENCRYPTION_KEY`: Server-only base64-encoded 32-byte key used for AES-256-GCM encryption of survivor city, phone, and story content. Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## Database Setup & Role Membership

1. Apply the base PostgreSQL schema from `../../backend/db/schema.sql`:

```bash
psql "$DATABASE_URL" -f ../../backend/db/schema.sql
```

2. Apply the support portal migration:

```bash
psql "$DATABASE_URL" -f database/migrations/001_support_portal.sql
```

3. Ensure the runtime database user in `DATABASE_URL` can switch roles via `SET LOCAL ROLE` for row-level security (the migration attempts to grant these automatically to `current_user`, or run as a privileged PostgreSQL user):

```sql
GRANT admin, support_staff, report_submitter, public_story_reader TO <runtime_db_user>;
```

4. Optionally seed sample verified support organizations (`backend/db/seed.sql`). Note that `seed.sql` sample stories use PostgreSQL `pgp_sym_encrypt`, whereas portal-submitted stories use server-side AES-256-GCM (`STORY_ENCRYPTION_KEY`).

## Bootstrapping Staff & Admin Accounts

There is no public signup. Create the initial admin and support staff accounts from `Frontend/my-app` using `scripts/bootstrap-staff.mjs`:

```bash
STAFF_EMAIL="admin@example.org" \
STAFF_PASSWORD="use-a-strong-password-12-plus-chars" \
STAFF_DISPLAY_NAME="Admin Lead" \
STAFF_ROLE="admin" \
npm run bootstrap:staff
```

`STAFF_ROLE` accepts `admin` or `support_staff` (password must be at least 12 characters).

## Staff & Admin Portal

- `/admin` is protected by server-side session verification (`kena_staff_session` HTTP-only cookie) and redirects unauthenticated visitors to `/admin/sign-in`.
- `/admin` is intentionally not linked in the public navigation.
- Both `admin` and `support_staff` can review reports, update statuses, and refer cases to active, verified support centers.
- Only `admin` accounts can approve or reject opted-in public stories and create, edit, or deactivate support centers.
- Public `/api/stories` returns only opted-in, admin-approved stories and never exposes survivor city or phone.

## Development & Verification

```bash
npm install
npm run lint
npx tsc --noEmit
npm run build
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the public decoy and survivor app, or [http://localhost:3000/admin](http://localhost:3000/admin) for the protected staff portal.
