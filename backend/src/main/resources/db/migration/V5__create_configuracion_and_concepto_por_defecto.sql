CREATE TABLE configuracion (
    id                 BIGINT          PRIMARY KEY,
    precio_hora        NUMERIC(10, 2) NOT NULL,
    margen_porcentaje  NUMERIC(5, 2)   NOT NULL,

    CONSTRAINT ck_configuracion_fila_unica
        CHECK (id = 1),
    CONSTRAINT ck_configuracion_precio_hora_no_negativo
        CHECK (precio_hora >= 0),
    CONSTRAINT ck_configuracion_margen_no_negativo
        CHECK (margen_porcentaje >= 0)
);

INSERT INTO configuracion (id, precio_hora, margen_porcentaje)
VALUES (1, 10.00, 30.00);

CREATE TABLE concepto_por_defecto (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre   VARCHAR(100)    NOT NULL,
    importe  NUMERIC(10, 2) NOT NULL,

    CONSTRAINT ck_concepto_por_defecto_importe_no_negativo
        CHECK (importe >= 0)
);

CREATE UNIQUE INDEX uq_concepto_por_defecto_nombre ON concepto_por_defecto (lower(nombre));