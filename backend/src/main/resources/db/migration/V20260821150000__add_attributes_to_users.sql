ALTER TABLE users
    ADD COLUMN date_of_birth DATE,
    ADD COLUMN nationality VARCHAR(100),
    ADD COLUMN identity_number VARCHAR(50),
    ADD COLUMN address TEXT,
    ADD COLUMN updated_by VARCHAR(150);

ALTER TABLE users
    ADD CONSTRAINT uq_users_identity_number UNIQUE (identity_number);