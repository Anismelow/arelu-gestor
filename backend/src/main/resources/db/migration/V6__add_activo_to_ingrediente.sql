-- Retirar un ingrediente que ya no se usa sin perder su historial de compras.
-- El DEFAULT rellena las filas que ya existen, así que el NOT NULL no falla (al revés que en la V3).
ALTER TABLE ingrediente ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE;
