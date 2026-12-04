CREATE TABLE account (
                         id              BIGSERIAL PRIMARY KEY,
                         account_number  VARCHAR(20)     NOT NULL UNIQUE,
                         type            VARCHAR(20)     NOT NULL,
                         balance         NUMERIC(15,2)   NOT NULL DEFAULT 0,
                         currency        VARCHAR(10)     NOT NULL,
                         creation_date   DATE            NOT NULL,
                         status          VARCHAR(20)     NOT NULL,
                         client_id       BIGINT          NOT NULL,
                         CONSTRAINT fk_account_client FOREIGN KEY (client_id) REFERENCES client (id)
);

CREATE INDEX idx_account_client_id ON account (client_id);
CREATE INDEX idx_account_number ON account (account_number);