-- Profil et blocage (refonte, étape 5, lot 5 ; 6 décembre 2026). Tables nouvelles seulement :
-- aucune table existante n'est modifiée. Le serveur Node applique aussi cette migration mais ne
-- s'en sert pas ; seules les routes /api/v2/… du serveur Rust lisent et écrivent ces tables.
--
-- Profil d'un compte : nom d'utilisateur (unique, façon réseau photo), bio et photo de profil
-- (fichier sous /data/uploads, comme les photos des publications). Effacé avec le compte.
CREATE TABLE IF NOT EXISTS cuisine.profiles (
  user_id uuid PRIMARY KEY REFERENCES cuisine.users(id) ON DELETE CASCADE,
  username text UNIQUE CHECK (
    username IS NULL OR (username ~ '^[a-z0-9_]([a-z0-9_.]{0,28}[a-z0-9_])?$' AND position('..' IN username) = 0)
  ),
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 150),
  photo_file text UNIQUE,
  photo_bytes integer CHECK (photo_bytes IS NULL OR (photo_bytes > 0 AND photo_bytes <= 2097152)),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((photo_file IS NULL) = (photo_bytes IS NULL))
);
CREATE INDEX IF NOT EXISTS cuisine_profiles_username_idx ON cuisine.profiles(username text_pattern_ops);

-- Comptes bloqués : celui qui bloque ne voit plus le compte bloqué dans son fil ni dans les
-- commentaires, et aucun des deux ne peut plus suivre l'autre. Effacé avec l'un ou l'autre compte.
CREATE TABLE IF NOT EXISTS cuisine.social_blocks (
  blocker_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX IF NOT EXISTS cuisine_social_blocks_blocked_idx ON cuisine.social_blocks(blocked_id);
