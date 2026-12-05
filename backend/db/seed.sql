-- ============================================================================
-- Confidential GBV Reporting & Support Platform (Ethiopia)
-- Sample Seed Data & Encryption/Decryption Examples
-- ============================================================================

SET client_encoding = 'UTF8';

-- IMPORTANT:
-- In production, NEVER hardcode or store the encryption key in the database.
-- Pass `process.env.ENCRYPTION_KEY` as a bound parameter ($1) from the backend
-- or set it per-session via: SET LOCAL app.encryption_key = '<from_env>';
-- Here we read `app.encryption_key` if set, with a placeholder only for local testing.

-- ============================================================================
-- 1. SAMPLE ORGANIZATIONS (2 Ethiopian partner organizations)
-- ============================================================================
WITH org_ewla AS (
    INSERT INTO company_contact (
        organization_name_am,
        organization_name_en,
        contact_person,
        phone,
        email,
        address,
        region,
        city,
        verified,
        verified_at
    ) VALUES (
        'የኢትዮጵያ የሕግ ባለሙያ ሴቶች ማኅበር',
        'Ethiopian Women Lawyers Association (EWLA)',
        'Jane Doe',
        '+251115507774',
        'contact@ewla-ethiopia.example.org',
        'Kirkos Sub-City, Woreda 02, Addis Ababa',
        'Addis Ababa',
        'Addis Ababa',
        TRUE,
        NOW()
    )
    RETURNING id
),
org_awsad AS (
    INSERT INTO company_contact (
        organization_name_am,
        organization_name_en,
        contact_person,
        phone,
        email,
        address,
        region,
        city,
        verified,
        verified_at
    ) VALUES (
        'ለሴቶች መጠለያና ልማት ማኅበር',
        'Association for Women''s Sanctuary and Development (AWSAD)',
        'Jane Doe',
        '+251116672290',
        'support@awsad-ethiopia.example.org',
        'Bole Sub-City, Woreda 03, Addis Ababa',
        'Addis Ababa',
        'Addis Ababa',
        TRUE,
        NOW()
    )
    RETURNING id
)

-- ============================================================================
-- 2. SAMPLE SUPPORT SERVICES (3 Ethiopian services in Amharic & English)
-- ============================================================================
INSERT INTO support (
    company_contact_id,
    service_type,
    name_am,
    name_en,
    description_am,
    description_en,
    region,
    city,
    address,
    phone,
    hours,
    is_24_7,
    cost,
    languages,
    is_active
)
SELECT
    org_ewla.id,
    'legal'::service_type_enum,
    'ነፃ የሕግ ምክር እና ውክልና አገልግሎት',
    'Free Legal Aid & Representation',
    'በፆታዊ ጥቃት ለተጎዱ ሴቶች ነፃ የሕግ ምክር፣ የፍርድ ቤት ውክልና እና የሰነድ ድጋፍ።',
    'Free legal counseling, court representation, and documentation support for women affected by GBV.',
    'Addis Ababa',
    'Addis Ababa',
    'Kirkos Sub-City, Woreda 02',
    '+251115507774',
    'Mon-Fri 08:30-17:00 EAT',
    FALSE,
    'free'::service_cost_enum,
    ARRAY['am', 'en', 'om'],
    TRUE
FROM org_ewla

UNION ALL

SELECT
    org_awsad.id,
    'shelter'::service_type_enum,
    'የሴቶች ደህንነቱ የተጠበቀ መጠለያ እና የስነ-ልቦና ድጋፍ',
    'Safe Shelter & Psychosocial Support',
    'ለጥቃት ተጎጂ ሴቶች እና ልጆቻቸው ጊዜያዊ ደህንነቱ የተጠበቀ መጠለያ፣ ምግብ እና የስነ-ልቦና ምክር።',
    'Temporary safe housing, meals, and trauma-informed psychosocial counseling for women survivors and their children.',
    'Addis Ababa',
    'Addis Ababa',
    'Confidential Location (Intake via phone)',
    '+251116672290',
    '24/7',
    TRUE,
    'free'::service_cost_enum,
    ARRAY['am', 'en'],
    TRUE
FROM org_awsad

UNION ALL

SELECT
    org_awsad.id,
    'healthcare'::service_type_enum,
    'የአዳማ ድንገተኛ የሕክምና እና የስነ-ልቦና ማዕከል',
    'Adama One-Stop Medical & Psychosocial Center',
    'ሚስጥራዊ የሕክምና ምርመራ፣ የአስቸኳይ ጊዜ መድኃኒት እና የስነ-ልቦና ድጋፍ።',
    'Confidential medical examination, emergency post-exposure care, and psychosocial counseling.',
    'Oromia',
    'Adama',
    'Adama Hospital Medical College Wing',
    '+251221114560',
    '24/7',
    TRUE,
    'free'::service_cost_enum,
    ARRAY['am', 'om', 'en'],
    TRUE
FROM org_awsad;

-- ============================================================================
-- 3. SAMPLE SURVIVOR & STORY (with pgp_sym_encrypt)
-- ============================================================================
WITH new_survivor AS (
    INSERT INTO survivor (
        alias,
        phone_encrypted,
        location_encrypted,
        preferred_language,
        safe_to_contact,
        consent_given,
        consent_at
    ) VALUES (
        'Jane Doe',
        pgp_sym_encrypt(
            '+251911234567',
            COALESCE(NULLIF(current_setting('app.encryption_key', true), ''), 'REPLACE_WITH_ENV_ENCRYPTION_KEY')
        ),
        pgp_sym_encrypt(
            'Addis Ababa, Yeka Sub-City',
            COALESCE(NULLIF(current_setting('app.encryption_key', true), ''), 'REPLACE_WITH_ENV_ENCRYPTION_KEY')
        ),
        'am',
        TRUE,
        TRUE,
        NOW()
    )
    RETURNING id
)
INSERT INTO story (
    survivor_id,
    incident_date,
    violence_type,
    description_encrypted,
    perpetrator_relationship,
    urgency,
    status
)
SELECT
    new_survivor.id,
    CURRENT_DATE - INTERVAL '3 days',
    'physical',
    pgp_sym_encrypt(
        'በቤት ውስጥ አካላዊ ጥቃት ደርሶብኛል። የሕክምና እና የሕግ ድጋፍ እፈልጋለሁ።',
        COALESCE(NULLIF(current_setting('app.encryption_key', true), ''), 'REPLACE_WITH_ENV_ENCRYPTION_KEY')
    ),
    'spouse',
    'high',
    'submitted'
FROM new_survivor;

-- ============================================================================
-- 4. EXAMPLE DECRYPTION QUERY (for application backend use)
-- ============================================================================
-- SELECT
--     s.id AS story_id,
--     sv.alias,
--     pgp_sym_decrypt(sv.phone_encrypted, $1) AS phone,
--     pgp_sym_decrypt(sv.location_encrypted, $1) AS location,
--     pgp_sym_decrypt(s.description_encrypted, $1) AS description,
--     s.urgency,
--     s.status
-- FROM story s
-- JOIN survivor sv ON sv.id = s.survivor_id;
