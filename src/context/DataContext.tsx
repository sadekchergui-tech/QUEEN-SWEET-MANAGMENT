import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { query, byDateDesc } from '@/lib/db';
import type { Customer, Employee, Material, Product, Sale, TreasuryTx } from '@/lib/types';

export interface CustomerWithBalance extends Customer {
  balance: number;
}

function computeBalances(list: Customer[], allSales: Sale[]): CustomerWithBalance[] {
  return list.map((c) => {
    const mine = allSales.filter((s) => s.customer_id === c.id);
    const total = mine.reduce((s2, sale) => s2 + sale.total, 0);
    const paid = mine.reduce((s2, sale) => s2 + sale.paid, 0);
    return { ...c, balance: Math.max(0, total - paid) };
  });
}

interface Refreshable {
  products: Product[];
  materials: Material[];
  customers: CustomerWithBalance[];
  employees: Employee[];
  treasury: TreasuryTx[];
  sales: Sale[];
  refresh: (keys: Keys | Keys[]) => Promise<void>;
}

type Keys = 'products' | 'materials' | 'customers' | 'employees' | 'treasury' | 'sales';

const DataCtx = createContext<Refreshable | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [treasury, setTreasury] = useState<TreasuryTx[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);

  const refresh = useCallback(async (keys: Keys | Keys[]) => {
    const list = Array.isArray(keys) ? keys : [keys];
    for (const k of list) {
      if (k === 'products') {
        const rows = await query<Product>('products');
        setProducts(rows.sort((a, b) => a.name_ar.localeCompare(b.name_ar, 'ar')));
      }
      if (k === 'materials') {
        const rows = await query<Material>('materials');
        setMaterials(rows.sort((a, b) => a.name_ar.localeCompare(b.name_ar, 'ar')));
      }
      if (k === 'customers') {
        const raw = await query<Customer>('customers');
        const allSales = await query<Sale>('sales');
        setCustomers(computeBalances(raw.sort((a, b) => a.name.localeCompare(b.name)), allSales));
      }
      if (k === 'employees') {
        const rows = await query<Employee>('employees');
        setEmployees(rows.sort((a, b) => a.name.localeCompare(b.name)));
      }
      if (k === 'treasury') setTreasury((await query<TreasuryTx>('treasury')).sort(byDateDesc));
      if (k === 'sales') {
        const allSales = (await query<Sale>('sales')).sort(byDateDesc);
        setSales(allSales);
        const raw = await query<Customer>('customers');
        setCustomers(computeBalances(raw.sort((a, b) => a.name.localeCompare(b.name)), allSales));
      }
    }
  }, []);

  useEffect(() => {
    refresh(['products', 'materials', 'customers', 'employees', 'treasury', 'sales']);
  }, [refresh]);

  return (
    <DataCtx.Provider value={{ products, materials, customers, employees, treasury, sales, refresh }}>
      {children}
    </DataCtx.Provider>
  );
}

export function useData(): Refreshable {
  const ctx = useContext(DataCtx);
  if (!ctx) throw new Error('useData outside provider');
  return ctx;
}
