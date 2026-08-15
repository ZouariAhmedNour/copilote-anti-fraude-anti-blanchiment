-- V20260815143000__add_keycloak_user_id_to_users.sql

-- 1. Supprime la colonne password_hash : Keycloak gère désormais l'authentification,
--    la base ne doit plus jamais stocker de mot de passe.
ALTER TABLE users DROP COLUMN password_hash;

-- 2. Ajoute keycloak_user_id, d'abord nullable pour ne pas casser les lignes existantes.
ALTER TABLE users ADD COLUMN keycloak_user_id UUID;

-- 3. Si la table contient déjà des utilisateurs de test créés avant Keycloak,
--    ils n'ont pas de correspondance réelle dans Keycloak : on les supprime plutôt
--    que d'inventer un keycloak_user_id fictif qui ne validerait jamais un vrai token.
DELETE FROM users WHERE keycloak_user_id IS NULL;

-- 4. Maintenant que la table est propre, on peut imposer NOT NULL + UNIQUE.
ALTER TABLE users ALTER COLUMN keycloak_user_id SET NOT NULL;
ALTER TABLE users ADD CONSTRAINT uq_users_keycloak_user_id UNIQUE (keycloak_user_id);