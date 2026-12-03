CREATE TABLE producto (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre        VARCHAR(100) NOT NULL,
    unidad_venta  VARCHAR(20)  NOT NULL,
    activo        BOOLEAN      NOT NULL DEFAULT true,

    CONSTRAINT ck_producto_unidad_venta
        CHECK (unidad_venta IN ('PERSONAS', 'UNIDADES'))
);

CREATE UNIQUE INDEX uq_producto_nombre ON producto (lower(nombre));
