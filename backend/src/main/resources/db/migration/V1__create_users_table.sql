CREATE TABLE users (
                       id UUID PRIMARY KEY,

                       first_name VARCHAR(100) NOT NULL,

                       last_name VARCHAR(100) NOT NULL,

                       email VARCHAR(150) NOT NULL UNIQUE,

                       password_hash VARCHAR(255) NOT NULL,

                       phone VARCHAR(30),

                       role VARCHAR(20) NOT NULL,

                       status VARCHAR(20) NOT NULL,

                       created_at TIMESTAMP NOT NULL,

                       updated_at TIMESTAMP,

                       last_login TIMESTAMP
);