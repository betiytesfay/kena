-- ============================================================================
-- Confidential GBV Reporting & Support Platform (Ethiopia)
-- PostgreSQL Database Schema
-- Encoding: UTF-8 (supports Amharic / Ge'ez script and English)
-- ============================================================================

-- Ensure client encoding is UTF-8 for Amharic text
SET client_encoding = 'UTF8';

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================
-- pgcrypto provides gen_random_uuid(), pgp_sym_encrypt(), and pgp_sym_decrypt().
-- Note: Encryption keys must NEVER be stored in the database; pass them from
-- the application's environment variable (e.g., process.env.ENCRYPTION_KEY).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 2. CUSTOM ENUM TYPES
-- ============================================================================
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

-- ============================================================================
-- 3. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================
-- Automatically updates the updated_at column on row modification.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 4. CORE TABLES
-- ============================================================================

-- 4.1 company_contact: Verified partner organizations providing support services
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

-- 4.2 support: Support services offered by partner organizations (queried by AI assistant)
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

-- 4.3 survivor: Anonymous-by-default survivor profiles (no real name or email required)
CREATE TABLE survivor (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alias                   TEXT, -- Optional nickname; never store a real name
    phone_encrypted         BYTEA, -- Encrypted with pgp_sym_encrypt(+251..., app_key); nullable
    location_encrypted      BYTEA, -- Encrypted with pgp_sym_encrypt(location, app_key); nullable
    preferred_language      TEXT NOT NULL DEFAULT 'am' CHECK (preferred_language IN ('am', 'en', 'om', 'ti', 'so')),
    safe_to_contact         BOOLEAN NOT NULL DEFAULT FALSE,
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

-- 4.4 story: Confidential GBV incident reports (1 survivor : many stories)
CREATE TABLE story (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survivor_id                 UUID NOT NULL REFERENCES survivor(id) ON DELETE CASCADE,
    incident_date               DATE,
    violence_type               violence_type_enum NOT NULL,
    description_encrypted       BYTEA NOT NULL, -- Encrypted with pgp_sym_encrypt(description, app_key)
    perpetrator_relationship    TEXT,
    urgency                     urgency_level_enum NOT NULL DEFAULT 'medium',
    status                      story_status_enum NOT NULL DEFAULT 'submitted',
    assigned_staff              UUID, -- Nullable UUID of assigned admin or support staff
    referred_support_id         UUID REFERENCES support(id) ON DELETE SET NULL,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_story_updated_at
    BEFORE UPDATE ON story
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- 5. INDEXES
-- ============================================================================
-- Required query performance indexes
CREATE INDEX idx_story_status ON story(status);
CREATE INDEX idx_story_urgency ON story(urgency);
CREATE INDEX idx_support_region ON support(region);
CREATE INDEX idx_support_service_type ON support(service_type);

-- Helpful foreign-key and AI-lookup indexes
CREATE INDEX idx_story_survivor_id ON story(survivor_id);
CREATE INDEX idx_support_company_contact_id ON support(company_contact_id);
CREATE INDEX idx_support_active_region_type ON support(is_active, region, service_type);

-- ============================================================================
-- 6. "DELETE MY DATA" FUNCTION (RIGHT TO ERASURE)
-- ============================================================================
-- Permanently removes a survivor and cascades to all associated stories.
-- Returns TRUE if a survivor record was found and deleted, FALSE otherwise.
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

-- ============================================================================
-- 7. ROLES & PERMISSIONS
-- ============================================================================
-- Create roles idempotently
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

-- Admin: full access to all tables and functions
GRANT USAGE ON SCHEMA public TO admin;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO admin;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO admin;

-- Support staff: can read and update stories, read support/company_contact,
-- and read survivor identity ONLY when the survivor has consented (enforced by RLS).
GRANT USAGE ON SCHEMA public TO support_staff;
GRANT SELECT, UPDATE ON story TO support_staff;
GRANT SELECT ON survivor TO support_staff;
GRANT SELECT ON support, company_contact TO support_staff;

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE survivor ENABLE ROW LEVEL SECURITY;
ALTER TABLE story ENABLE ROW LEVEL SECURITY;
ALTER TABLE support ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_contact ENABLE ROW LEVEL SECURITY;

-- Policies for: survivor
CREATE POLICY survivor_admin_all ON survivor
    FOR ALL
    TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

-- Support staff can only view survivor records if the survivor explicitly consented
CREATE POLICY survivor_staff_select_consented ON survivor
    FOR SELECT
    TO support_staff
    USING (consent_given = TRUE);

-- Policies for: story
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

-- Policies for: support
CREATE POLICY support_admin_all ON support
    FOR ALL
    TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY support_staff_select ON support
    FOR SELECT
    TO support_staff
    USING (is_active = TRUE);

-- Policies for: company_contact
CREATE POLICY company_contact_admin_all ON company_contact
    FOR ALL
    TO admin
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY company_contact_staff_select ON company_contact
    FOR SELECT
    TO support_staff
    USING (verified = TRUE);
