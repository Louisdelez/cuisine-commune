-- Interactions du Social façon réseau photo : J'aime, commentaires et abonnements réels.
-- Cibles : « post:<uuid> » (publication d'un compte) ou « recipe:<id> » (publication d'un
-- compte pays) ; abonnements vers « user:<uuid> » ou « country:<code> ».
CREATE TABLE IF NOT EXISTS cuisine.social_likes (
  target text NOT NULL CHECK (target ~ '^(post:[0-9a-f-]{36}|recipe:[a-z]{2}-[^[:space:]]{1,176})$'),
  user_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (target, user_id)
);
CREATE INDEX IF NOT EXISTS cuisine_social_likes_user_idx ON cuisine.social_likes(user_id);
CREATE INDEX IF NOT EXISTS cuisine_social_likes_recent_idx ON cuisine.social_likes(target, created_at DESC);

CREATE TABLE IF NOT EXISTS cuisine.social_comments (
  id uuid PRIMARY KEY,
  target text NOT NULL CHECK (target ~ '^(post:[0-9a-f-]{36}|recipe:[a-z]{2}-[^[:space:]]{1,176})$'),
  user_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 1 AND 60),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS cuisine_social_comments_target_idx ON cuisine.social_comments(target, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS cuisine_social_comments_user_idx ON cuisine.social_comments(user_id);

CREATE TABLE IF NOT EXISTS cuisine.social_follows (
  follower_id uuid NOT NULL REFERENCES cuisine.users(id) ON DELETE CASCADE,
  target text NOT NULL CHECK (target ~ '^(user:[0-9a-f-]{36}|country:[A-Z]{2})$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, target)
);
CREATE INDEX IF NOT EXISTS cuisine_social_follows_target_idx ON cuisine.social_follows(target, created_at DESC);
