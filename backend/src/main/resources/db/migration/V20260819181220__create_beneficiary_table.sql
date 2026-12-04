CREATE TABLE beneficiary (
                             id BIGSERIAL PRIMARY KEY,

                             owner_id BIGINT NOT NULL,

                             linked_client_id BIGINT,

                             rib VARCHAR(20) NOT NULL,

                             full_name VARCHAR(150) NOT NULL,

                             country VARCHAR(100) NOT NULL,

                             bank_name VARCHAR(150),

                             type VARCHAR(20) NOT NULL,

                             status VARCHAR(20) NOT NULL,

                             usage_count INTEGER NOT NULL DEFAULT 0,

                             usual BOOLEAN NOT NULL DEFAULT FALSE,

                             first_used_at TIMESTAMP,

                             last_used_at TIMESTAMP,

                             creation_date DATE NOT NULL,

                             CONSTRAINT uq_beneficiary_owner_rib
                                 UNIQUE (owner_id, rib),

                             CONSTRAINT fk_beneficiary_owner
                                 FOREIGN KEY (owner_id)
                                     REFERENCES client(id),

                             CONSTRAINT fk_beneficiary_linked_client
                                 FOREIGN KEY (linked_client_id)
                                     REFERENCES client(id),

                             CONSTRAINT chk_beneficiary_usage_count
                                 CHECK (usage_count >= 0)
);

CREATE INDEX idx_beneficiary_owner_id
    ON beneficiary(owner_id);

CREATE INDEX idx_beneficiary_linked_client_id
    ON beneficiary(linked_client_id);

CREATE INDEX idx_beneficiary_rib
    ON beneficiary(rib);

CREATE INDEX idx_beneficiary_status
    ON beneficiary(status);