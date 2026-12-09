-- Recetas normalizadas: la "base" de un producto (para cuántas personas o unidades sale y qué lleva).
-- La calculadora las escala: una receta para 10 personas, en un pedido de 20, se multiplica por 2.
-- No guardan precios: el coste se calcula siempre con las compras más recientes.

CREATE TABLE receta (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre       VARCHAR(100) NOT NULL,
    producto_id  BIGINT       NOT NULL,
    rendimiento  INTEGER      NOT NULL,

    CONSTRAINT fk_receta_producto
        FOREIGN KEY (producto_id) REFERENCES producto (id),
    CONSTRAINT ck_receta_rendimiento_positivo
        CHECK (rendimiento > 0)
);

CREATE UNIQUE INDEX uq_receta_nombre ON receta (LOWER(nombre));

CREATE INDEX ix_receta_producto ON receta (producto_id);


CREATE TABLE receta_ingrediente (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    receta_id       BIGINT        NOT NULL,
    ingrediente_id  BIGINT        NOT NULL,
    cantidad        NUMERIC(10,3) NOT NULL,
    unidad          VARCHAR(20)   NOT NULL,

    -- Las líneas son parte de la receta: si se borra la receta, se van con ella
    CONSTRAINT fk_receta_ingrediente_receta
        FOREIGN KEY (receta_id) REFERENCES receta (id) ON DELETE CASCADE,
    CONSTRAINT fk_receta_ingrediente_ingrediente
        FOREIGN KEY (ingrediente_id) REFERENCES ingrediente (id),
    CONSTRAINT ck_receta_ingrediente_unidad
        CHECK (unidad IN ('KILOGRAMO', 'GRAMO', 'LITRO', 'MILILITRO', 'UNIDAD')),
    CONSTRAINT ck_receta_ingrediente_cantidad_positiva
        CHECK (cantidad > 0)
);

-- Sin UNIQUE (receta_id, ingrediente_id) a propósito: el azúcar puede ir en la masa y en el frosting

CREATE INDEX ix_receta_ingrediente_receta ON receta_ingrediente (receta_id);

CREATE INDEX ix_receta_ingrediente_ingrediente ON receta_ingrediente (ingrediente_id);
