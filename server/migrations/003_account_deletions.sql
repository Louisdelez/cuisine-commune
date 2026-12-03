CREATE TABLE IF NOT EXISTS cuisine.account_deletions (
  id uuid PRIMARY KEY,
  deleted_user_id uuid NOT NULL,
  email_hash char(64) NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cuisine_account_deletions_age_idx
  ON cuisine.account_deletions(completed_at);
