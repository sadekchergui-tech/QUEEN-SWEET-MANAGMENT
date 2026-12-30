import { useEffect, useState } from 'react';
import { Factory, AlertTriangle, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, deleteRow, insertRow, insertRows, query, selectWhere, byDateDesc } from '@/lib/db';
import { money, num, today, fmtDate } from '@/lib/format';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty } from '@/components/ui';
import type { Production, Recipe, RecipeItem, EmployeeAttendance } from '@/lib/types';

interface LogEntry extends Production {
  productName: string;
}

export function ProductionPage() {
  const { t, toast } = useApp();
  const { products, materials, employees, refresh } = useData();
  const [log, setLog] = useState<LogEntry[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');
  const [notes, setNotes] = useState('');

  const load = async () => {
    const rows = await query<Production>('production');
    setLog(rows.sort(byDateDesc).map((r) => ({ ...r, productName: products.find((p) => p.id === r.product_id)?.name_ar ?? '—' })));
  };
  useEffect(() => { load(); }, [products, employees]);

  const [recipesMap, setRecipesMap] = useState<Record<number, { recipe: Recipe; items: RecipeItem[] }>>({});
  useEffect(() => {
    (async () => {
      const rs = await query<Recipe>('recipes');
      const ris = await query<RecipeItem>('recipe_items');
      const map: Record<number, { recipe: Recipe; items: RecipeItem[] }> = {};
      for (const r of rs) map[r.product_id] = { recipe: r, items: ris.filter((i) => i.recipe_id === r.id) };
      setRecipesMap(map);
    })();
  }, []);

  const r = recipesMap[Number(productId)];
  const q = Number(qty) || 0;
  const yq = r?.recipe.yield_qty || 0;

  const needed = !r || yq <= 0 ? [] : r.items.map((i) => {
    const m = materials.find((m2) => m2.id === i.material_id);
    const needQty = (i.qty / yq) * q;
    return { m, needQty, short: m ? needQty > m.qty : false };
  });

  const unitCost = r && yq > 0
    ? r.items.reduce((s, i) => {
        const m = materials.find((m2) => m2.id === i.material_id);
        return s + (m ? (m.avg_cost || m.purchase_price) * i.qty : 0);
      }, 0) / yq
    : 0;
  const prodCost = unitCost * q;
  const hasShort = needed.some((n) => n.short);

  const save = async () => {
    if (!Number(productId) || q <= 0) return;
    const pid = await insertRow('production', { product_id: Number(productId), qty: q, cost: prodCost, date: today(), notes: notes.trim() });
    await insertRows('production_items', needed.map((n) => ({ production_id: pid, material_id: n.m!.id, qty: n.needQty })));
    await Promise.all(needed.map((n) => {
      const m = materials.find((m2) => m2.id === n.m!.id)!;
      return updateRow('materials', m.id, { qty: m.qty - n.needQty });
    }));
    await updateRow('products', Number(productId), { qty: (products.find((p) => p.id === Number(productId))?.qty ?? 0) + q, cost: unitCost });
    // auto-attendance: the product's assigned worker is marked present today
    const assignedWorker = products.find((p) => p.id === Number(productId))?.employee_id;
    if (assignedWorker) {
      const existing = await selectWhere<EmployeeAttendance>('employee_attendance', 'employee_id', assignedWorker);
      const alreadyToday = existing.some((a) => a.date === today());
      if (!alreadyToday) {
        await insertRow('employee_attendance', { employee_id: assignedWorker, date: today(), source: 'production', note: `${t('product')}: ${products.find((p) => p.id === Number(productId))?.name_ar ?? ''}` });
      }
    }
    await refresh(['products', 'materials']);
    await load();
    setModalOpen(false);
    setQty(''); setNotes('');
    toast(t('productionSaved'));
  };

  const remove = async (e: LogEntry) => {
    if (!window.confirm(t('confirmDelete'))) return;
    // return the deducted raw materials to stock
    const items = await selectWhere<{ id: number; production_id: number; material_id: number; qty: number }>('production_items', 'production_id', e.id);
    for (const it of items) {
      const m = materials.find((m2) => m2.id === it.material_id);
      if (m) await updateRow('materials', m.id, { qty: m.qty + it.qty });
    }
    // remove produced quantity from finished-goods stock
    const p = products.find((p2) => p2.id === e.product_id);
    if (p) await updateRow('products', p.id, { qty: Math.max(0, p.qty - e.qty) });
    await deleteRow('production', e.id);
    await refresh(['products', 'materials']);
    await load();
    toast(t('delete') + ' ✓');
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('production')} action={
        <button className="btn-primary" onClick={() => { setProductId(String(products[0]?.id ?? '')); setQty(''); setNotes(''); setModalOpen(true); }} disabled={products.length === 0}>
          <Factory size={16} />{t('newProduction')}
        </button>
      } />

      <h2 className="text-sm font-bold text-stone-600 mb-3">{t('productionLog')}</h2>
      {log.length === 0 ? <Empty /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-stone-500 border-b border-stone-200 bg-stone-50">
                <th className="text-start px-4 py-3 font-bold">{t('date')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('product')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('productionQty')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('costReport')}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {log.map((e) => (
                <tr key={e.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 text-stone-500">{fmtDate(e.date)}</td>
                  <td className="px-4 py-3 font-bold text-stone-800">{e.productName}</td>
                  <td className="px-4 py-3 text-stone-700">{num(e.qty)}</td>
                  <td className="px-4 py-3 font-bold text-brand-800">{money(e.cost)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => remove(e)} className="p-2 rounded-lg text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={t('newProduction')} onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <div>
            <label className="label">{t('product')}</label>
            <select className="input" value={productId} onChange={(e) => setProductId(e.target.value)}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name_ar}</option>)}
            </select>
          </div>
          <div><label className="label">{t('productionQty')}</label><input className="input" type="number" min="0" step="1" value={qty} onChange={(e) => setQty(e.target.value)} /></div>

          {productId && !r && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 font-semibold flex items-center gap-2">
              <AlertTriangle size={15} />{t('noRecipeWarn')}
            </p>
          )}

          {r && q > 0 && (
            <div className="bg-stone-50 rounded-xl p-3">
              <p className="text-xs font-bold text-stone-500 mb-2">{t('materialsNeeded')}</p>
              <div className="space-y-1.5">
                {needed.map((n, idx) => (
                  <div key={idx} className="flex justify-between text-xs font-semibold">
                    <span className={n.short ? 'text-red-700' : 'text-stone-700'}>
                      {n.short && <AlertTriangle size={12} className="inline me-1" />}
                      {n.m?.name_ar}
                    </span>
                    <span className={n.short ? 'text-red-700' : 'text-stone-600'}>
                      {num(n.needQty)} {n.m ? t(n.m.unit) : ''}
                    </span>
                  </div>
                ))}
              </div>
              {hasShort && <p className="text-xs font-bold text-red-700 mt-2">{t('insufficient')}</p>}
              <div className="flex justify-between text-xs font-bold mt-3 pt-2 border-t border-stone-200">
                <span>{t('costReport')}</span>
                <span className="text-brand-800">{money(prodCost)}</span>
              </div>
            </div>
          )}

          <div><label className="label">{t('notes')} ({t('optional')})</label><input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>

          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary" disabled={hasShort}>{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
