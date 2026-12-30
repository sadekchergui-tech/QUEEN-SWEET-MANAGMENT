/*
# Assigned worker per product + attendance tracking + box-based overtime

1. Plain-English
Each product is now assigned a dedicated worker. Recording a production run for a
product counts as that worker's attendance for the day (with an optional special-case
override to record a different worker instead). Employee overtime is now counted in
BOXES (علبة) instead of hours, and wages are daily.

2. Modified Tables
- products: new nullable column `employee_id` linking the product to its dedicated worker (SET NULL on delete).
- employee_overtime: new column `boxes` (number of boxes for overtime). The old `hours` column is kept but no longer used (non-destructive change).

3. New Tables
- employee_attendance: one row per worker per day (employee_id, date, source 'production'|'manual', note). Auto-created when a production run is recorded for a product with an assigned worker.

4. Security
- RLS enabled on employee_attendance with the same single-tenant anon+authenticated policy set as the other tables.
- Grants: SELECT/INSERT/UPDATE/DELETE to anon + authenticated, plus sequence USAGE.
*/

ALTER TABLE products ADD COLUMN IF NOT EXISTS employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL;

ALTER TABLE employee_overtime ADD COLUMN IF NOT EXISTS boxes NUMERIC NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS employee_attendance (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'production',
  note TEXT NOT NULL DEFAULT ''
);

ALTER TABLE employee_attendance ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON employee_attendance TO anon, authenticated;
GRANT USAGE ON SEQUENCE employee_attendance_id_seq TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_employee_attendance" ON employee_attendance;
CREATE POLICY "anon_select_employee_attendance" ON employee_attendance FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_employee_attendance" ON employee_attendance;
CREATE POLICY "anon_insert_employee_attendance" ON employee_attendance FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_employee_attendance" ON employee_attendance;
CREATE POLICY "anon_update_employee_attendance" ON employee_attendance FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_employee_attendance" ON employee_attendance;
CREATE POLICY "anon_delete_employee_attendance" ON employee_attendance FOR DELETE TO anon, authenticated USING (true);
