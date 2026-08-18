CREATE TABLE beneficiary (
                             id BIGSERIAL PRIMARY KEY,

                             name VARCHAR(150) NOT NULL,

                             account_number VARCHAR(20),

                             iban VARCHAR(34),

                             bank_name VARCHAR(150),

                             country VARCHAR(100),

                             swift_bic VARCHAR(11),

                             status VARCHAR(20) NOT NULL,

                             created_at TIMESTAMP NOT NULL,

                             account_id BIGINT NOT NULL,

                             CONSTRAINT fk_beneficiary_account
                                 FOREIGN KEY (account_id)
                                     REFERENCES account(id)
);