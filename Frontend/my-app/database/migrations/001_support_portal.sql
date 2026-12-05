BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'report_submitter') THEN
        CREATE ROLE report_submitter NOLOGIN;
    END IF;
END
$$;

ALTER TABLE story
    ALTER COLUMN violence_type DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS incident_time_amount INTEGER,
    ADD COLUMN IF NOT EXISTS incident_time_unit TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_story_incident_time'
          AND conrelid = 'story'::regclass
    ) THEN
        ALTER TABLE story
            ADD CONSTRAINT chk_story_incident_time
            CHECK (
                (incident_time_amount IS NULL AND incident_time_unit IS NULL)
                OR (
                    incident_time_amount BETWEEN 1 AND 1200
                    AND incident_time_unit IN ('days', 'months')
                )
            );
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS staff_account (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT NOT NULL,
    display_name    TEXT NOT NULL,
    password_hash   TEXT NOT NULL,
    role            TEXT NOT NULL CHECK (role IN ('admin', 'support_staff')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_account_email_lower
    ON staff_account (LOWER(email));

CREATE TABLE IF NOT EXISTS staff_session (
    token_hash      BYTEA PRIMARY KEY,
    staff_id        UUID NOT NULL REFERENCES staff_account(id) ON DELETE CASCADE,
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_session_staff_id ON staff_session(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_session_expires_at ON staff_session(expires_at);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'fk_story_assigned_staff'
          AND conrelid = 'story'::regclass
    ) THEN
        ALTER TABLE story
            ADD CONSTRAINT fk_story_assigned_staff
            FOREIGN KEY (assigned_staff) REFERENCES staff_account(id) ON DELETE SET NULL;
    END IF;
END
$$;

ALTER TABLE staff_account ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_session ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_account_admin_all ON staff_account;
CREATE POLICY staff_account_admin_all ON staff_account
    FOR ALL TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

DROP POLICY IF EXISTS staff_account_staff_self_select ON staff_account;
CREATE POLICY staff_account_staff_self_select ON staff_account
    FOR SELECT TO support_staff
    USING (id = NULLIF(current_setting('app.staff_id', TRUE), '')::UUID);

DROP POLICY IF EXISTS staff_session_admin_all ON staff_session;
CREATE POLICY staff_session_admin_all ON staff_session
    FOR ALL TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

DROP POLICY IF EXISTS survivor_report_insert ON survivor;
CREATE POLICY survivor_report_insert ON survivor
    FOR INSERT TO report_submitter
    WITH CHECK (
        consent_given = TRUE
        AND consent_at IS NOT NULL
        AND safe_to_contact = (phone_encrypted IS NOT NULL)
        AND preferred_contact_method = CASE
            WHEN phone_encrypted IS NULL THEN 'none'::contact_method_enum
            ELSE 'phone'::contact_method_enum
        END
    );

DROP POLICY IF EXISTS story_report_insert ON story;
CREATE POLICY story_report_insert ON story
    FOR INSERT TO report_submitter
    WITH CHECK (
        status = 'submitted'
        AND violence_type IS NULL
        AND incident_time_amount BETWEEN 1 AND 1200
        AND incident_time_unit IN ('days', 'months')
        AND urgency = 'medium'
        AND referred_support_id IS NULL
        AND assigned_staff IS NULL
        AND is_public_story = FALSE
        AND moderation_status = 'pending'
    );

GRANT USAGE ON SCHEMA public TO report_submitter;
GRANT INSERT (
    location_encrypted,
    phone_encrypted,
    preferred_language,
    preferred_contact_method,
    safe_to_contact,
    consent_given,
    consent_at
) ON survivor TO report_submitter;
GRANT INSERT (
    survivor_id,
    incident_date,
    incident_time_amount,
    incident_time_unit,
    violence_type,
    description_encrypted,
    urgency,
    status
) ON story TO report_submitter;

GRANT ALL PRIVILEGES ON staff_account, staff_session TO admin;
GRANT SELECT (id, display_name, email, role, is_active) ON staff_account TO support_staff;
GRANT SELECT (
    id,
    location_encrypted,
    phone_encrypted,
    preferred_language,
    safe_to_contact,
    consent_given
) ON survivor TO support_staff;
REVOKE UPDATE ON story FROM support_staff;
GRANT UPDATE (status, assigned_staff, referred_support_id) ON story TO support_staff;

COMMIT;
