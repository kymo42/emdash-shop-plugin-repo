-- EmDash Shop D1 Schema

CREATE TABLE IF NOT EXISTS emdash_products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('physical', 'service')),
  status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  short_description TEXT,
  category TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  featured_image TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_emdash_products_status ON emdash_products(status);
CREATE INDEX IF NOT EXISTS idx_emdash_products_slug ON emdash_products(slug);

CREATE TABLE IF NOT EXISTS emdash_product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  sku TEXT NOT NULL,
  title TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  compare_at_cents INTEGER,
  stock INTEGER NOT NULL DEFAULT 0,
  weight_grams REAL,
  length_cm REAL,
  width_cm REAL,
  height_cm REAL,
  options_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  FOREIGN KEY (product_id) REFERENCES emdash_products(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_emdash_variants_product ON emdash_product_variants(product_id);

CREATE TABLE IF NOT EXISTS emdash_orders (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'fulfilled', 'cancelled')),
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  shipping_country TEXT NOT NULL,
  shipping_postcode TEXT NOT NULL,
  shipping_address1 TEXT NOT NULL,
  shipping_address2 TEXT,
  shipping_service TEXT NOT NULL,
  shipping_cost_cents INTEGER NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_emdash_orders_created ON emdash_orders(created_at);

CREATE TABLE IF NOT EXISTS emdash_order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  title TEXT NOT NULL,
  sku TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  line_total_cents INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES emdash_orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_emdash_order_items_order ON emdash_order_items(order_id);

CREATE TABLE IF NOT EXISTS emdash_settings (
  id TEXT PRIMARY KEY,
  settings_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
