import { useEffect, useState } from 'react';
import {
  Cookie, Factory, Receipt, Users, UserCog, AlertTriangle,
  Wallet, ArrowLeft, ArrowRight,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { query } from '@/lib/db';
import { money } from '@/lib/format';
import type { PageKey } from '@/components/Shell';
import type { Material, Product, Sale } from '@/lib/types';

export function Dashboard({ setPage }: { setPage: (p: PageKey) => void }) {
  const { t, lang } = useApp();
  const { products, materials, customers, employees, sales, treasury } = useData();
  const [productionCount, setProductionCount] = useState(0);

  useEffect(() => {
    (async () => {
      const rows = await query<{ id: number }>('production');
      setProductionCount(rows.length);
    })();
  }, []);

  const lowMaterials = materials.filter((m) => m.min_stock > 0 && m.qty <= m.min_stock);
  const lowProducts = products.filter((p) => p.min_stock > 0 && p.qty <= p.min_stock);
  const debtors = customers.filter((c) => c.balance > 0);

  const stats = [
    { key: 'products', icon: Cookie, label: t('productsCount'), value: products.length, color: 'bg-amber-50 text-amber-700' },
    { key: 'production', icon: Factory, label: t('productionCount'), value: productionCount, color: 'bg-emerald-50 text-emerald-700' },
    { key: 'sales', icon: Receipt, label: t('salesCount'), value: sales.length, color: 'bg-sky-50 text-sky-700' },
    { key: 'customers', icon: Users, label: t('customersCount'), value: customers.length, color: 'bg-rose-50 text-rose-700' },
    { key: 'employees', icon: UserCog, label: t('employeesCount'), value: employees.length, color: 'bg-stone-100 text-stone-700' },
  ];

  const totalDebt = debtors.reduce((s, c) => s + c.balance, 0);

  return (
    <div className="animate-fade-up">
      <h1 className="text-xl md:text-2xl font-extrabold mb-1">👑 {t('dashboard')}</h1>
      <p className="text-sm text-stone-500 font-semibold mb-6">Reine des Gâteaux</p>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {stats.map(({ key, icon: Icon, label, value, color }) => (
          <button key={key} onClick={() => setPage(key as PageKey)} className="card p-4 text-start hover:shadow-md transition-shadow">
            <div className={`inline-flex rounded-xl p-2 mb-2 ${color}`}><Icon size={18} /></div>
            <div className="text-2xl font-extrabold text-stone-800">{value}</div>
            <div className="text-xs font-semibold text-stone-500">{label}</div>
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={18} className="text-amber-600" />
            <h2 className="font-bold text-stone-800 text-sm">{t('lowStockAlerts')}</h2>
          </div>
          {lowMaterials.length === 0 && lowProducts.length === 0 ? (
            <p className="text-sm text-stone-400 font-semibold py-4 text-center">{t('noAlerts')}</p>
          ) : (
            <div className="space-y-3">
              {lowMaterials.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-stone-500 mb-1.5">{t('materialsLow')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {lowMaterials.map((m: Material) => (
                      <button key={m.id} onClick={() => setPage('materials')} className="badge bg-amber-50 text-amber-800 border border-amber-200">
                        {m.name_ar} · {m.qty}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {lowProducts.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-stone-500 mb-1.5">{t('productsLow')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {lowProducts.map((p: Product) => (
                      <button key={p.id} onClick={() => setPage('stock')} className="badge bg-red-50 text-red-700 border border-red-200">
                        {p.name_ar} · {p.qty}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Receipt size={18} className="text-red-600" />
            <h2 className="font-bold text-stone-800 text-sm">{t('debtAlerts')}</h2>
          </div>
          {debtors.length === 0 ? (
            <p className="text-sm text-stone-400 font-semibold py-4 text-center">{t('noAlerts')}</p>
          ) : (
            <>
              <p className="text-2xl font-extrabold text-red-700 mb-2">{money(totalDebt)}</p>
              <div className="flex flex-wrap gap-1.5">
                {debtors.slice(0, 6).map((c) => (
                  <button key={c.id} onClick={() => setPage('customers')} className="badge bg-red-50 text-red-700 border border-red-200">
                    {c.name} · {money(c.balance)}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <button
        onClick={() => setPage('treasury')}
        className="mt-4 w-full card p-4 flex items-center justify-between hover:shadow-md transition-shadow text-start"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-brand-50 text-brand-800 p-2.5"><Wallet size={20} /></div>
          <div>
            <div className="font-bold text-stone-800 text-sm">{t('openTreasury')}</div>
            <div className="text-xs text-stone-500 font-semibold">{t('balance')}: {money(treasury.reduce((s, tx) => s + (tx.type === 'in' ? tx.amount : -tx.amount), 0))}</div>
          </div>
        </div>
        {lang === 'ar' ? <ArrowLeft size={18} className="text-stone-400" /> : <ArrowRight size={18} className="text-stone-400" />}
      </button>
    </div>
  );
}
