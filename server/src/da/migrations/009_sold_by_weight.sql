-- Productos vendidos por peso (ej. queso): precio = ₡/kg, stock en gramos
ALTER TABLE products ADD COLUMN sold_by_weight INTEGER NOT NULL DEFAULT 0;
