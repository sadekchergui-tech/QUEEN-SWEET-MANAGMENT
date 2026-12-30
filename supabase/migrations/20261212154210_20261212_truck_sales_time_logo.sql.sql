/*
# Truck (mobile sales van) + sale time + business logo

1. Plain-English
Adds a "truck" workflow: products can be LOADED from the finished-goods stock onto a
truck, SHIPPED out, SOLD directly from the truck while it is out, and RETURNED to the
workshop stock when the truck comes back. Also adds the hour of the sale (time column)
and a business logo URL in settings for nicer branding.

2. New Tables
- `truck_loads`: one row per shipping trip. Columns:
  - `id` (serial pk), `date` (text, shipping date), `status` ('out' | 'returned'),
  - `notes` (text).
- `truck_items`: products loaded on a truck trip. Columns:
  - `id`, `truck_id` (fk -> truck_loads, cascade), `product_id` (fk -> products),
  - `qty` (numeric, quantity loaded), `sold_qty` (numeric, quantity sold from the truck, default 0),
  - `returned_qty` (numeric, quantity returned to stock, default 0).
- `truck_sales`: sales made from a truck while it is out. Columns:
  - `id`, `truck_id` (fk -> truck_loads, cascade), `sale_id` (fk -> sales, cascade).

3. Modified Tables
- `sales`: new nullable text column `time` storing the hour of the sale ("HH:MM").
  Non-destructive; existing rows keep null.
- `settings`: used for key 'businessLogo' (logo URL). No schema change needed.

4. Security
- RLS enabled on truck_loads, truck_items, truck_sales with single-tenant
  anon+authenticated policies (same model as the rest of the schema).
- Grants: SELECT/INSERT/UPDATE/DELETE for anon + authenticated + service_role,
  plus sequence USAGE.
*/

CREATE TABLE IF NOT EXISTS truck_loads (
  id SERIAL PRIMARY KEY,
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'out',
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS truck_items (
  id SERIAL PRIMARY KEY,
  truck_id INTEGER NOT NULL REFERENCES truck_loads(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  qty NUMERIC NOT NULL DEFAULT 0,
  sold_qty NUMERIC NOT NULL DEFAULT 0,
  returned_qty NUMERIC NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS truck_sales (
  id SERIAL PRIMARY KEY,
  truck_id INTEGER NOT NULL REFERENCES truck_loads(id) ON DELETE CASCADE,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE
);

ALTER TABLE sales ADD COLUMN IF NOT EXISTS time TEXT NOT NULL DEFAULT '';

ALTER TABLE truck_loads ENABLE ROW LEVEL SECURITY;
ALTER TABLE truck_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE truck_sales ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON truck_loads TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON truck_items TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON truck_sales TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON sales TO anon, authenticated, service_role;
GRANT USAGE ON SEQUENCE truck_loads_id_seq TO anon, authenticated, service_role;
GRANT USAGE ON SEQUENCE truck_items_id_seq TO anon, authenticated, service_role;
GRANT USAGE ON SEQUENCE truck_sales_id_seq TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "anon_select_truck_loads" ON truck_loads;
CREATE POLICY "anon_select_truck_loads" ON truck_loads FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_truck_loads" ON truck_loads;
CREATE POLICY "anon_insert_truck_loads" ON truck_loads FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_truck_loads" ON truck_loads;
CREATE POLICY "anon_update_truck_loads" ON truck_loads FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_truck_loads" ON truck_loads;
CREATE POLICY "anon_delete_truck_loads" ON truck_loads FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_truck_items" ON truck_items;
CREATE POLICY "anon_select_truck_items" ON truck_items FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_truck_items" ON truck_items;
CREATE POLICY "anon_insert_truck_items" ON truck_items FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_truck_items" ON truck_items;
CREATE POLICY "anon_update_truck_items" ON truck_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_truck_items" ON truck_items;
CREATE POLICY "anon_delete_truck_items" ON truck_items FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_truck_sales" ON truck_sales;
CREATE POLICY "anon_select_truck_sales" ON truck_sales FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_truck_sales" ON truck_sales;
CREATE POLICY "anon_insert_truck_sales" ON truck_sales FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_truck_sales" ON truck_sales;
CREATE POLICY "anon_update_truck_sales" ON truck_sales FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_truck_sales" ON truck_sales;
CREATE POLICY "anon_delete_truck_sales" ON truck_sales FOR DELETE TO anon, authenticated USING (true);