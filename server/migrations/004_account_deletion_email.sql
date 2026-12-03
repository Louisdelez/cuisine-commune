CREATE INDEX IF NOT EXISTS cuisine_account_deletions_email_idx
  ON cuisine.account_deletions(email_hash);
