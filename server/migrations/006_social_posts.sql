-- Publications du Social : photos 4:5 persistantes (contrairement aux stories de 24 h),
-- avec légende et recette facultative. Supprimées avec le compte de leur auteur.
CREATE TABLE IF NOT EXISTS cuisine.posts (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 1 AND 60),
  photo_file text NOT NULL UNIQUE,
  photo_bytes integer NOT NULL CHECK (photo_bytes > 0 AND photo_bytes <= 2097152),
  content_type text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  caption text NOT NULL CHECK (char_length(caption) <= 2200),
  recipe_id text,
  recipe_country char(2),
  recipe_title text,
  created_at timestamptz NOT NULL,
  CHECK (recipe_id IS NOT NULL OR (recipe_country IS NULL AND recipe_title IS NULL))
);
CREATE INDEX IF NOT EXISTS cuisine_posts_created_idx ON cuisine.posts(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS cuisine_posts_user_idx ON cuisine.posts(user_id);
