BEGIN;

ALTER TABLE story
    ADD COLUMN IF NOT EXISTS title TEXT,
    ADD COLUMN IF NOT EXISTS custom_category TEXT,
    ADD COLUMN IF NOT EXISTS likes_count INTEGER NOT NULL DEFAULT 0 CHECK (likes_count >= 0);

CREATE TABLE IF NOT EXISTS story_comment (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    story_id        UUID NOT NULL REFERENCES story(id) ON DELETE CASCADE,
    author_label    TEXT NOT NULL DEFAULT 'ስም ያልተገለጸ',
    comment_text    TEXT NOT NULL CHECK (char_length(trim(comment_text)) BETWEEN 1 AND 1000),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_story_comment_story_id ON story_comment(story_id, created_at);

CREATE TABLE IF NOT EXISTS donation (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    amount_etb      INTEGER NOT NULL CHECK (amount_etb >= 10),
    currency        TEXT NOT NULL DEFAULT 'ETB',
    status          TEXT NOT NULL DEFAULT 'pledged' CHECK (status IN ('pledged', 'completed', 'failed')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT ALL PRIVILEGES ON story_comment, donation TO admin;
GRANT SELECT, INSERT ON story_comment TO support_staff;

COMMIT;
