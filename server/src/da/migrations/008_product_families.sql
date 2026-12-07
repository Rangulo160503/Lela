-- Familias de productos (cuadritos del POS)

CREATE TABLE IF NOT EXISTS product_families (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  color TEXT,
  photo_path TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

ALTER TABLE products ADD COLUMN family_id TEXT REFERENCES product_families(id);

CREATE INDEX IF NOT EXISTS idx_products_family ON products(family_id);
