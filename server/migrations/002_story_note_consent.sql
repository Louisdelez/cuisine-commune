ALTER TABLE cuisine.stories
  ADD COLUMN IF NOT EXISTS shared_note_consent_at timestamptz;

-- Stories imported from the former JSON service could only contain a shared
-- note after the author enabled the consent control in the composer. Preserve
-- that historical decision at the original publication time.
UPDATE cuisine.stories
SET shared_note_consent_at = created_at
WHERE shared_note IS NOT NULL AND shared_note_consent_at IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'cuisine_stories_note_consent_check'
      AND conrelid = 'cuisine.stories'::regclass
  ) THEN
    ALTER TABLE cuisine.stories ADD CONSTRAINT cuisine_stories_note_consent_check CHECK (
      (shared_note IS NULL AND shared_note_consent_at IS NULL)
      OR (shared_note IS NOT NULL AND shared_note_consent_at IS NOT NULL
        AND shared_note_consent_at >= created_at AND shared_note_consent_at <= expires_at)
    );
  END IF;
END
$$;
