import { useEffect, useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, Factory, Receipt } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { query } from '@/lib/db';
import { money } from '@/lib/format';
import { PageHeader, Empty } from '@/components/ui';
import type { Production, Sale, SaleItem } from '@/lib/types';

type Period = 'month' | 'lastMonth' | 'year' | 'all';

function periodRange(p: Period): { start: string; end: string } | null {
  const now = new Date();
  if (p === 'all') return null;
  if (p === 'year') return { start: `${now.getFullYear()}-01-01`, end: `${now.getFullYear()}-12-31` };
  if (p === 'month') return { start: now.toISOString().slice(0, 8) + '01', end: now.toISOString().slice(0, 10) };
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const last = new Date(now.getFullYear(), now.getMonth(), 0);
  return { start: prev.toISOString().slice(0, 10), end: last.toISOString().slice(0, 10) };
}

export function Reports() {
  const { t } = useApp();
  const { products, treasury } = useData();
  const [period, setPeriod] = useState<Period>('month');
  const [sales, setSales] = useState<Sale[]>([]);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [productions, setProductions] = useState<Production[]>([]);

  useEffect(() => {
    (async () => {
      setSales(await query<Sale>('sales'));
      setSaleItems(await query<SaleItem>('sale_items'));
      setProductions(await query<Production>('production'));
    })();
  }, []);

  const range = periodRange(period);
  const inRange = (d: string) => !range || (d >= range.start && d <= range.end);

  const periodSales = sales.filter((s) => inRange(s.date));
  const revenue = periodSales.reduce((s, x) => s + x.total, 0);
  const periodProd = productions.filter((p) => inRange(p.date));
  const prodCost = periodProd.reduce((s, x) => s + x.cost, 0);
  const costOfSales = periodSales.reduce((s, x) => {
    const items = saleItems.filter((i) => i.sale_id === x.id);
    return s + items.reduce((s2, i) => {
      const p = products.find((p2) => p2.id === i.product_id);
      return s2 + (p ? p.cost * i.qty : 0);
    }, 0);
  }, 0);
  const netProfit = revenue - (costOfSales || prodCost);

  const topProducts = useMemo(() => {
    const counts: Record<number, { qty: number; revenue: number }> = {};
    for (const s of periodSales) {
      for (const i of saleItems.filter((x) => x.sale_id === s.id)) {
        if (!counts[i.product_id]) counts[i.product_id] = { qty: 0, revenue: 0 };
        counts[i.product_id].qty += i.qty;
        counts[i.product_id].revenue += i.qty * i.unit_price;
      }
    }
    return Object.entries(counts)
      .map(([pid, v]) => ({ product: products.find((p) => p.id === Number(pid)), ...v }))
      .filter((x) => x.product)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [periodSales, saleItems, products]);

  const periods: { key: Period; label: string }[] = [
    { key: 'month', label: t('thisMonth') },
    { key: 'lastMonth', label: t('lastMonth') },
    { key: 'year', label: t('thisYear') },
    { key: 'all', label: t('all') },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('reports')} />

      <div className="flex flex-wrap gap-2 mb-5">
        {periods.map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`btn !px-4 !py-2 text-xs ${period === p.key ? 'bg-brand-800 text-white' : 'bg-white text-stone-600 border border-stone-200'}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-sky-50 text-sky-700 p-2.5"><Receipt size={20} /></div>
          <div>
            <div className="text-[11px] font-semibold text-stone-500">{t('revenue')}</div>
            <div className="font-extrabold text-stone-800 text-sm">{money(revenue)}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-amber-50 text-amber-700 p-2.5"><TrendingDown size={20} /></div>
          <div>
            <div className="text-[11px] font-semibold text-stone-500">{t('costReport')}</div>
            <div className="font-extrabold text-stone-800 text-sm">{money(costOfSales || prodCost)}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 text-emerald-700 p-2.5"><TrendingUp size={20} /></div>
          <div>
            <div className="text-[11px] font-semibold text-stone-500">{t('netProfit')}</div>
            <div className={`font-extrabold text-sm ${netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{money(netProfit)}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-brand-50 text-brand-800 p-2.5"><Factory size={20} /></div>
          <div>
            <div className="text-[11px] font-semibold text-stone-500">{t('productionCount')}</div>
            <div className="font-extrabold text-stone-800 text-sm">{periodProd.length}</div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <h2 className="font-bold text-stone-800 text-sm mb-3">{t('salesReport')}</h2>
          {periodSales.length === 0 ? <Empty /> : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {periodSales.slice(0, 30).map((s) => (
                <div key={s.id} className="flex justify-between text-xs font-semibold border-b border-stone-100 pb-1.5 last:border-0">
                  <span className="text-stone-600">{s.customer_name} <span className="text-stone-400">({s.date})</span></span>
                  <span className="text-brand-800">{money(s.total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-4">
          <h2 className="font-bold text-stone-800 text-sm mb-3">{t('topProducts')}</h2>
          {topProducts.length === 0 ? <Empty /> : (
            <div className="space-y-2">
              {topProducts.map((x, idx) => (
                <div key={x.product!.id} className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold ${idx === 0 ? 'bg-gold-500 text-white' : 'bg-stone-100 text-stone-500'}`}>{idx + 1}</span>
                  <span className="flex-1 text-xs font-bold text-stone-700 truncate">{x.product!.name_ar}</span>
                  <span className="text-xs font-semibold text-stone-400">×{x.qty}</span>
                  <span className="text-xs font-extrabold text-brand-800">{money(x.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
