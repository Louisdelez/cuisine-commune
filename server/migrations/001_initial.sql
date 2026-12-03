CREATE SCHEMA IF NOT EXISTS cuisine;

CREATE TABLE IF NOT EXISTS cuisine.schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cuisine.users (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  CHECK (email = lower(email)),
  CHECK (char_length(email) BETWEEN 3 AND 254)
);

CREATE TABLE IF NOT EXISTS cuisine.sync_states (
  user_id uuid PRIMARY KEY REFERENCES cuisine.users(id) ON DELETE CASCADE,
  revision bigint NOT NULL DEFAULT 0 CHECK (revision >= 0),
  snapshot jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cuisine.sessions (
  token_hash char(64) PRIMARY KEY,
  csrf_hash char(64) NOT NULL,
  user_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL,
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS cuisine_sessions_user_idx ON cuisine.sessions(user_id);
CREATE INDEX IF NOT EXISTS cuisine_sessions_expiry_idx ON cuisine.sessions(expires_at);

CREATE TABLE IF NOT EXISTS cuisine.sync_mutations (
  user_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  mutation_id uuid NOT NULL,
  revision bigint NOT NULL CHECK (revision > 0),
  applied_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mutation_id)
);
CREATE INDEX IF NOT EXISTS cuisine_sync_mutations_age_idx ON cuisine.sync_mutations(applied_at);

CREATE TABLE IF NOT EXISTS cuisine.legacy_imports (
  user_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  source_hash char(64) NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, source_hash)
);

CREATE TABLE IF NOT EXISTS cuisine.legacy_social_authors (
  id uuid PRIMARY KEY,
  profile_key char(64) NOT NULL,
  secret_hash char(64) NOT NULL,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (profile_key, secret_hash)
);

CREATE TABLE IF NOT EXISTS cuisine.stories (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES cuisine.users(id) ON DELETE CASCADE,
  legacy_author_id uuid REFERENCES cuisine.legacy_social_authors(id) ON DELETE CASCADE,
  author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 1 AND 60),
  photo_file text NOT NULL UNIQUE,
  photo_bytes integer NOT NULL CHECK (photo_bytes > 0 AND photo_bytes <= 2097152),
  content_type text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  caption text NOT NULL CHECK (char_length(caption) <= 280),
  recipe_id text,
  recipe_country char(2),
  recipe_title text,
  shared_note text,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  CHECK ((user_id IS NOT NULL)::integer + (legacy_author_id IS NOT NULL)::integer = 1),
  CHECK (expires_at > created_at),
  CHECK (expires_at <= created_at + interval '24 hours'),
  CHECK (recipe_id IS NOT NULL OR (recipe_country IS NULL AND recipe_title IS NULL AND shared_note IS NULL)),
  CHECK (shared_note IS NULL OR char_length(shared_note) <= 5000)
);
CREATE INDEX IF NOT EXISTS cuisine_stories_expiry_idx ON cuisine.stories(expires_at);
CREATE INDEX IF NOT EXISTS cuisine_stories_user_idx ON cuisine.stories(user_id);

CREATE TABLE IF NOT EXISTS cuisine.legacy_server_imports (
  source_hash char(64) PRIMARY KEY,
  imported_at timestamptz NOT NULL DEFAULT now()
);
