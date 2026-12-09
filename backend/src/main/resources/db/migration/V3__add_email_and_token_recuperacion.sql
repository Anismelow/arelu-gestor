ALTER TABLE usuario
ADD COLUMN email VARCHAR(254) NOT NULL;

CREATE UNIQUE INDEX uq_usuario_email ON usuario (LOWER(email));

CREATE TABLE
    token_recuperacion (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        usuario_id BIGINT NOT NULL REFERENCES usuario (id),
        token_hash CHAR(64) NOT NULL,
        expira_en TIMESTAMPTZ NOT NULL,
        usado_en TIMESTAMPTZ,
        creado_en TIMESTAMPTZ NOT NULL DEFAULT now (),
        CONSTRAINT uq_token_recuperacion_hash UNIQUE (token_hash)
    );

CREATE INDEX ix_token_recuperacion_usuario ON token_recuperacion (usuario_id);