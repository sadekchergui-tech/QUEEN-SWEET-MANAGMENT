import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey);

export type TableName =
  | 'products' | 'materials' | 'recipes' | 'recipe_items' | 'purchases'
  | 'production' | 'production_items' | 'customers' | 'sales' | 'sale_items'
  | 'employees' | 'employee_payments' | 'employee_overtime' | 'employee_attendance' | 'treasury' | 'settings'
  | 'truck_loads' | 'truck_items' | 'truck_sales';

// NUMERIC columns come back as strings over the PostgREST wire; coerce them.
const NUMERIC_COLS = new Set([
  'price', 'cost', 'qty', 'min_stock', 'purchase_price', 'avg_cost', 'salary',
  'amount', 'total', 'paid', 'unit_price', 'hours', 'boxes', 'rate', 'yield_qty',
]);

/* eslint-disable @typescript-eslint/no-explicit-any */
function coerceRows<T>(rows: any[] | null): T[] {
  return (rows ?? []).map((row) => {
    const out: any = { ...row };
    for (const k of Object.keys(out)) {
      if (NUMERIC_COLS.has(k) && out[k] !== null) out[k] = Number(out[k]);
    }
    return out;
  }) as T[];
}

export async function query<T>(table: TableName): Promise<T[]> {
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw error;
  return coerceRows<T>(data);
}

export async function selectWhere<T>(table: TableName, column: string, value: unknown): Promise<T[]> {
  const { data, error } = await supabase.from(table).select('*').eq(column, value);
  if (error) throw error;
  return coerceRows<T>(data);
}

export async function insertRow<T extends Record<string, unknown>>(table: TableName, row: T): Promise<number> {
  const { data, error } = await supabase.from(table).insert(row).select('id').single();
  if (error) throw error;
  return Number((data as { id: number }).id);
}

export async function insertRows<T extends Record<string, unknown>>(table: TableName, rows: T[]): Promise<void> {
  if (rows.length === 0) return;
  const { error } = await supabase.from(table).insert(rows);
  if (error) throw error;
}

export async function updateRow(table: TableName, id: number, row: Record<string, unknown>): Promise<void> {
  const { error } = await supabase.from(table).update(row).eq('id', id);
  if (error) throw error;
}

export async function deleteRow(table: TableName, id: number): Promise<void> {
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw error;
}

export async function deleteAllRows(table: TableName): Promise<void> {
  const { error } = await supabase.from(table).delete().neq('id', 0);
  if (error) throw error;
}

export function byDateDesc<T extends { date: string; id: number }>(a: T, b: T): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return b.id - a.id;
}
