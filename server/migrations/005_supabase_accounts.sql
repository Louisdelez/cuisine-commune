-- Comptes Supabase (Supabase Auth partagé du serveur) : le profil Cuisine Commune est relié au compte
-- auth.users par son identifiant. Les anciens comptes gardent leur empreinte locale jusqu'à leur
-- prochaine connexion, où ils sont migrés vers Supabase (empreinte locale alors effacée).
ALTER TABLE cuisine.users ADD COLUMN IF NOT EXISTS supabase_user_id uuid UNIQUE;
ALTER TABLE cuisine.users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE cuisine.users DROP CONSTRAINT IF EXISTS cuisine_users_credentials;
ALTER TABLE cuisine.users ADD CONSTRAINT cuisine_users_credentials CHECK (password_hash IS NOT NULL OR supabase_user_id IS NOT NULL);
