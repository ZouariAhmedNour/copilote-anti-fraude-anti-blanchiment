CREATE TABLE client (
                        id                BIGSERIAL PRIMARY KEY,
                        last_name         VARCHAR(100)    NOT NULL,
                        first_name        VARCHAR(100)    NOT NULL,
                        date_of_birth     DATE            NOT NULL,
                        nationality       VARCHAR(100)    NOT NULL,
                        identity_number   VARCHAR(50)     NOT NULL,
                        address           VARCHAR(255)    NOT NULL,
                        phone_number      VARCHAR(20)     NOT NULL,
                        email             VARCHAR(150)    NOT NULL,
                        creation_date     DATE            NOT NULL DEFAULT CURRENT_DATE,
                        status            VARCHAR(20)     NOT NULL DEFAULT 'ACTIVE',
                        risk_score        NUMERIC(5,2)    NOT NULL DEFAULT 0,

                        CONSTRAINT uq_client_email UNIQUE (email),
                        CONSTRAINT uq_client_identity_number UNIQUE (identity_number)
);

CREATE INDEX idx_client_last_name ON client (last_name);