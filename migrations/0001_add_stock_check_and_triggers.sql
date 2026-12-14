-- Add CHECK constraints and BEFORE UPDATE triggers to prevent overselling
-- Uses table-rebuild pattern for SQLite/D1 compatibility (ALTER TABLE ADD CHECK not supported)
-- See: https://www.sqlite.org/lang_altertable.html#check

-- Step 1: Preserve existing data in backup tables before any modifications
CREATE TABLE IF NOT EXISTS _products_bak AS SELECT * FROM products;
CREATE TABLE IF NOT EXISTS _variants_bak AS SELECT * FROM product_variants;

-- Step 2: Drop all 7 indexes that will be rebuilt after the table rebuild
DROP INDEX IF EXISTS products_slug_unique;
DROP INDEX IF EXISTS products_sku_unique;
DROP INDEX IF EXISTS products_category_idx;
DROP INDEX IF EXISTS products_active_featured_idx;
DROP INDEX IF EXISTS products_active_best_idx;
DROP INDEX IF EXISTS products_created_idx;
DROP INDEX IF EXISTS variants_product_name_value_unique;
DROP INDEX IF EXISTS variants_product_idx;

-- Step 3: Rebuild products table with CHECK constraint included in CREATE TABLE
CREATE TABLE products_new (
	id text PRIMARY KEY NOT NULL,
	category_id text NOT NULL,
	name text NOT NULL,
	slug text NOT NULL,
	description text DEFAULT '' NOT NULL,
	details text DEFAULT '[]' NOT NULL,
	price integer NOT NULL,
	compare_at_price integer,
	sku text,
	stock_quantity integer DEFAULT 0 NOT NULL CHECK (stock_quantity >= 0),
	is_active integer DEFAULT true NOT NULL,
	is_featured integer DEFAULT false NOT NULL,
	is_best_seller integer DEFAULT false NOT NULL,
	is_new_arrival integer DEFAULT false NOT NULL,
	rating_x10 integer DEFAULT 0 NOT NULL,
	review_count integer DEFAULT 0 NOT NULL,
	badge text,
	tags text DEFAULT '[]' NOT NULL,
	created_at integer DEFAULT (unixepoch()) NOT NULL,
	updated_at integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE no action ON DELETE restrict
);
INSERT INTO products_new SELECT * FROM _products_bak;
DROP TABLE products;
ALTER TABLE products_new RENAME TO products;

-- Step 4: Rebuild product_variants table with CHECK constraint included in CREATE TABLE
CREATE TABLE product_variants_new (
	id text PRIMARY KEY NOT NULL,
	product_id text NOT NULL,
	name text NOT NULL,
	value text NOT NULL,
	sku text,
	price integer,
	stock_quantity integer DEFAULT 0 NOT NULL CHECK (stock_quantity >= 0),
	is_active integer DEFAULT true NOT NULL,
	created_at integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (product_id) REFERENCES products(id) ON UPDATE no action ON DELETE cascade
);
INSERT INTO product_variants_new SELECT * FROM _variants_bak;
DROP TABLE product_variants;
ALTER TABLE product_variants_new RENAME TO product_variants;

-- Step 5: Recreate all 8 original indexes after the table rebuild
-- Products indexes
CREATE UNIQUE INDEX products_slug_unique ON products (slug);
CREATE UNIQUE INDEX products_sku_unique ON products (sku);
CREATE INDEX products_category_idx ON products (category_id);
CREATE INDEX products_active_featured_idx ON products (is_active, is_featured);
CREATE INDEX products_active_best_idx ON products (is_active, is_best_seller);
CREATE INDEX products_created_idx ON products (created_at);
-- Product variants indexes
CREATE UNIQUE INDEX variants_product_name_value_unique ON product_variants (product_id, name, value);
CREATE INDEX variants_product_idx ON product_variants (product_id);

-- Step 6: Create BEFORE UPDATE triggers to reject stock going negative
CREATE TRIGGER products_stock_positive
BEFORE UPDATE ON products
WHEN new.stock_quantity < 0
BEGIN
  SELECT RAISE(ABORT, 'Product stock would go negative');
END;

CREATE TRIGGER product_variants_stock_positive
BEFORE UPDATE ON product_variants
WHEN new.stock_quantity < 0
BEGIN
  SELECT RAISE(ABORT, 'Variant stock would go negative');
END;