-- Un pedido es un presupuesto que el cliente ha aceptado.
-- Los importes se COPIAN al crearlo: si mañana sube la harina,
-- el pedido de hoy sigue valiendo lo que se acordó.

CREATE TABLE pedido (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cliente_nombre      VARCHAR(100)  NOT NULL,
    cliente_telefono    VARCHAR(30),
    fecha_entrega       DATE          NOT NULL,
    lugar_entrega       VARCHAR(100),
    notas               VARCHAR(500),
    estado              VARCHAR(20)   NOT NULL,

    -- El desglose de la calculadora en el momento de crearlo
    total_ingredientes  NUMERIC(10,2) NOT NULL,
    total_conceptos     NUMERIC(10,2) NOT NULL,
    horas               NUMERIC(5,2)  NOT NULL,
    precio_hora         NUMERIC(10,2) NOT NULL,
    mano_de_obra        NUMERIC(10,2) NOT NULL,
    coste_total         NUMERIC(10,2) NOT NULL,
    margen_porcentaje   NUMERIC(5,2)  NOT NULL,
    precio_sugerido     NUMERIC(10,2) NOT NULL,

    -- Lo acordado con el cliente (puede no coincidir con el sugerido)
    precio_final        NUMERIC(10,2) NOT NULL,
    anticipo            NUMERIC(10,2),
    creado_en           TIMESTAMPTZ   NOT NULL,

    CONSTRAINT ck_pedido_estado
        CHECK (estado IN ('PENDIENTE', 'ENTREGADO', 'CANCELADO')),
    CONSTRAINT ck_pedido_precio_final_positivo
        CHECK (precio_final > 0),
    CONSTRAINT ck_pedido_anticipo_valido
        CHECK (anticipo IS NULL OR (anticipo >= 0 AND anticipo <= precio_final))
);

-- Para listar por estado ordenando por fecha, y para el informe de ventas por rango de fechas
CREATE INDEX ix_pedido_estado_fecha_entrega ON pedido (estado, fecha_entrega);


CREATE TABLE pedido_producto (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id           BIGINT        NOT NULL,
    producto_id         BIGINT        NOT NULL,
    cantidad            INTEGER       NOT NULL,
    sabor_bizcocho      VARCHAR(100),
    relleno             VARCHAR(100),
    decoracion          VARCHAR(255),
    coste_ingredientes  NUMERIC(10,2) NOT NULL,

    CONSTRAINT fk_pedido_producto_pedido
        FOREIGN KEY (pedido_id) REFERENCES pedido (id) ON DELETE CASCADE,
    CONSTRAINT fk_pedido_producto_producto
        FOREIGN KEY (producto_id) REFERENCES producto (id),
    CONSTRAINT ck_pedido_producto_cantidad_positiva
        CHECK (cantidad > 0)
);

CREATE INDEX ix_pedido_producto_pedido ON pedido_producto (pedido_id);

CREATE INDEX ix_pedido_producto_producto ON pedido_producto (producto_id);
