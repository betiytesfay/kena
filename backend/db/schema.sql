SET client_encoding = 'UTF8';

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE violence_type_enum AS ENUM (
    'physical',
    'sexual',
    'psychological',
    'economic',
    'online',
    'other'
);

CREATE TYPE urgency_level_enum AS ENUM (
    'low',
    'medium',
    'high',
    'emergency'
);

CREATE TYPE story_status_enum AS ENUM (
    'submitted',
    'under_review',
    'referred',
    'closed'
);

CREATE TYPE service_type_enum AS ENUM (
    'legal',
    'healthcare',
    'psychosocial',
    'shelter',
    'police',
    'hotline'
);

CREATE TYPE service_cost_enum AS ENUM (
    'free',
    'paid'
);

CREATE TYPE contact_method_enum AS ENUM (
    'none',
    'in_app_chat',
    'phone',
    'sms',
    'whatsapp'
);

CREATE TYPE moderation_status_enum AS ENUM (
    'pending',
    'approved',
    'rejected'
);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE company_contact (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_name_am    TEXT NOT NULL,
    organization_name_en    TEXT NOT NULL,
    contact_person          TEXT,
    phone                   TEXT CHECK (phone IS NULL OR phone ~ '^\+251[0-9]{9}$' OR phone ~ '^[0-9]{3,4}$'),
    email                   TEXT,
    address                 TEXT,
    region                  TEXT NOT NULL,
    city                    TEXT NOT NULL,
    verified                BOOLEAN NOT NULL DEFAULT FALSE,
    verified_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_verified_timestamp CHECK (
        (verified = FALSE AND verified_at IS NULL) OR
        (verified = TRUE)
    )
);

CREATE TABLE support (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_contact_id      UUID NOT NULL REFERENCES company_contact(id) ON DELETE CASCADE,
    service_type            service_type_enum NOT NULL,
    name_am                 TEXT NOT NULL,
    name_en                 TEXT NOT NULL,
    description_am          TEXT,
    description_en          TEXT,
    region                  TEXT NOT NULL,
    city                    TEXT NOT NULL,
    address                 TEXT,
    phone                   TEXT CHECK (phone IS NULL OR phone ~ '^\+251[0-9]{9}$' OR phone ~ '^[0-9]{3,4}$'),
    hours                   TEXT,
    is_24_7                 BOOLEAN NOT NULL DEFAULT FALSE,
    cost                    service_cost_enum NOT NULL DEFAULT 'free',
    languages               TEXT[] NOT NULL DEFAULT ARRAY['am'],
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_support_updated_at
    BEFORE UPDATE ON support
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

CREATE TABLE survivor (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alias                   TEXT,
    phone_encrypted         BYTEA,
    location_encrypted      BYTEA,
    preferred_language          TEXT NOT NULL DEFAULT 'am' CHECK (preferred_language IN ('am', 'en', 'om', 'ti', 'so')),
    preferred_contact_method    contact_method_enum NOT NULL DEFAULT 'none',
    safe_to_contact             BOOLEAN NOT NULL DEFAULT FALSE,
    consent_given           BOOLEAN NOT NULL DEFAULT FALSE,
    consent_at              TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_consent_timestamp CHECK (
        (consent_given = FALSE AND consent_at IS NULL) OR
        (consent_given = TRUE AND consent_at IS NOT NULL)
    )
);

CREATE TRIGGER trg_survivor_updated_at
    BEFORE UPDATE ON survivor
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

CREATE TABLE story (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survivor_id                 UUID NOT NULL REFERENCES survivor(id) ON DELETE CASCADE,
    incident_date               DATE,
    violence_type               violence_type_enum,
    custom_category             TEXT,
    title                       TEXT,
    description_encrypted       BYTEA,
    audio_url                   TEXT,
    audio_duration_seconds      INTEGER CHECK (audio_duration_seconds IS NULL OR audio_duration_seconds > 0),
    perpetrator_relationship    TEXT,
    urgency                     urgency_level_enum NOT NULL DEFAULT 'medium',
    status                      story_status_enum NOT NULL DEFAULT 'submitted',
    is_public_story             BOOLEAN NOT NULL DEFAULT FALSE,
    moderation_status           moderation_status_enum NOT NULL DEFAULT 'pending',
    likes_count                 INTEGER NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
    assigned_staff              UUID,
    referred_support_id         UUID REFERENCES support(id) ON DELETE SET NULL,
    contacted                   BOOLEAN NOT NULL DEFAULT FALSE,
    contacted_at                TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_story_content CHECK (
        description_encrypted IS NOT NULL OR audio_url IS NOT NULL
    )
);

CREATE TRIGGER trg_story_updated_at
    BEFORE UPDATE ON story
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_story_status ON story(status);
CREATE INDEX idx_story_urgency ON story(urgency);
CREATE INDEX idx_support_region ON support(region);
CREATE INDEX idx_support_service_type ON support(service_type);
CREATE INDEX idx_story_survivor_id ON story(survivor_id);
CREATE INDEX idx_support_company_contact_id ON support(company_contact_id);
CREATE INDEX idx_support_active_region_type ON support(is_active, region, service_type);
CREATE INDEX idx_story_public_approved ON story(is_public_story, moderation_status);

CREATE TABLE story_comment (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    story_id        UUID NOT NULL REFERENCES story(id) ON DELETE CASCADE,
    author_label    TEXT NOT NULL DEFAULT 'ስም ያልተገለጸ',
    comment_text    TEXT NOT NULL CHECK (char_length(trim(comment_text)) BETWEEN 1 AND 1000),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_story_comment_story_id ON story_comment(story_id, created_at);

CREATE TABLE donation (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    amount_etb      INTEGER NOT NULL CHECK (amount_etb >= 10),
    currency        TEXT NOT NULL DEFAULT 'ETB',
    status          TEXT NOT NULL DEFAULT 'pledged' CHECK (status IN ('pledged', 'completed', 'failed')),
    tx_ref          TEXT UNIQUE,
    checkout_url    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION delete_survivor_data(p_survivor_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM survivor
    WHERE id = p_survivor_id;

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    RETURN v_deleted_count > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'admin') THEN
        CREATE ROLE admin NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'support_staff') THEN
        CREATE ROLE support_staff NOLOGIN;
    END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO admin;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO admin;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO admin;

GRANT USAGE ON SCHEMA public TO support_staff;
GRANT SELECT, UPDATE ON story TO support_staff;
GRANT SELECT ON survivor TO support_staff;
GRANT SELECT ON support, company_contact TO support_staff;

ALTER TABLE survivor ENABLE ROW LEVEL SECURITY;
ALTER TABLE story ENABLE ROW LEVEL SECURITY;
ALTER TABLE support ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_contact ENABLE ROW LEVEL SECURITY;

CREATE POLICY survivor_admin_all ON survivor
    FOR ALL
    TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY survivor_staff_select_consented ON survivor
    FOR SELECT
    TO support_staff
    USING (consent_given = TRUE);

CREATE POLICY story_admin_all ON story
    FOR ALL
    TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY story_staff_select ON story
    FOR SELECT
    TO support_staff
    USING (TRUE);

CREATE POLICY story_staff_update ON story
    FOR UPDATE
    TO support_staff
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY support_admin_all ON support
    FOR ALL
    TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY support_staff_select ON support
    FOR SELECT
    TO support_staff
    USING (is_active = TRUE);

CREATE POLICY company_contact_admin_all ON company_contact
    FOR ALL
    TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY company_contact_staff_select ON company_contact
    FOR SELECT
    TO support_staff
    USING (verified = TRUE);
