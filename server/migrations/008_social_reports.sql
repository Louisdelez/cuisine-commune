-- Signalements et modération (étape 0b de la refonte, 6 décembre 2026).
-- Un compte signale une publication, un commentaire, une story ou un compte ; le contenu est
-- masqué aussitôt pour lui. L'administrateur (désigné par la configuration du serveur) retire
-- le contenu ou le garde ; chaque décision est inscrite dans le journal de modération.
CREATE TABLE IF NOT EXISTS cuisine.social_reports (
  id uuid PRIMARY KEY,
  reporter_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  target text NOT NULL CHECK (target ~ '^(post|comment|story|user):[0-9a-f-]{36}$'),
  reason text NOT NULL CHECK (reason IN ('inapproprie', 'harcelement', 'spam', 'autre')),
  details text CHECK (details IS NULL OR char_length(details) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolution text CHECK (resolution IS NULL OR resolution IN ('retire', 'conserve')),
  UNIQUE (reporter_id, target)
);
CREATE INDEX IF NOT EXISTS cuisine_social_reports_open_idx ON cuisine.social_reports(created_at DESC) WHERE resolved_at IS NULL;
CREATE INDEX IF NOT EXISTS cuisine_social_reports_target_idx ON cuisine.social_reports(target);

CREATE TABLE IF NOT EXISTS cuisine.moderation_log (
  id uuid PRIMARY KEY,
  moderator_id uuid REFERENCES cuisine.users(id) ON DELETE SET NULL,
  target text NOT NULL,
  action text NOT NULL CHECK (action IN ('retire', 'conserve')),
  reports integer NOT NULL CHECK (reports >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
