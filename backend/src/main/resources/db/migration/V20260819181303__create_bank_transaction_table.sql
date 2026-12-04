CREATE TABLE bank_transaction (
                                  id BIGSERIAL PRIMARY KEY,

                                  reference VARCHAR(50) NOT NULL UNIQUE,

                                  source_account_id BIGINT NOT NULL,

                                  beneficiary_id BIGINT NOT NULL,

                                  amount NUMERIC(15, 2) NOT NULL,

                                  currency VARCHAR(10) NOT NULL,

                                  swift_code VARCHAR(11),

                                  motif VARCHAR(255) NOT NULL,

                                  type VARCHAR(30) NOT NULL,

                                  status VARCHAR(20) NOT NULL,

                                  new_beneficiary BOOLEAN NOT NULL DEFAULT FALSE,

                                  new_country BOOLEAN NOT NULL DEFAULT FALSE,

                                  transaction_date TIMESTAMP NOT NULL,

                                  creation_date TIMESTAMP NOT NULL,

                                  CONSTRAINT fk_bank_transaction_source_account
                                      FOREIGN KEY (source_account_id)
                                          REFERENCES account(id),

                                  CONSTRAINT fk_bank_transaction_beneficiary
                                      FOREIGN KEY (beneficiary_id)
                                          REFERENCES beneficiary(id),

                                  CONSTRAINT chk_bank_transaction_amount
                                      CHECK (amount >= 0.01)
);

CREATE INDEX idx_transaction_reference
    ON bank_transaction(reference);

CREATE INDEX idx_transaction_source_account
    ON bank_transaction(source_account_id);

CREATE INDEX idx_transaction_beneficiary
    ON bank_transaction(beneficiary_id);

CREATE INDEX idx_transaction_date
    ON bank_transaction(transaction_date);