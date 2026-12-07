-- Formulaire « Nous écrire » (refonte, étape 5 ; 7 décembre 2026). Table nouvelle seulement :
-- aucune table existante n'est modifiée. Le serveur Node applique aussi cette migration mais ne
-- s'en sert pas ; seules les routes /api/v2/contact et /api/v2/admin/messages du serveur Rust
-- l'utilisent. L'adresse de réponse n'est gardée que si la personne la donne (sans compte).
CREATE TABLE IF NOT EXISTS cuisine.contact_messages (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES cuisine.users(id) ON DELETE SET NULL,
  subject text NOT NULL CHECK (subject IN ('question', 'donnees', 'signalement', 'autre')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  reply_to text CHECK (reply_to IS NULL OR char_length(reply_to) <= 254),
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz
);
CREATE INDEX IF NOT EXISTS cuisine_contact_messages_created_idx ON cuisine.contact_messages(created_at DESC);
