import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, insertRow, deleteRow, query } from '@/lib/db';
import { money, num, today, fmtDate } from '@/lib/format';
import { byDateDesc } from '@/lib/db';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty } from '@/components/ui';
import type { Purchase } from '@/lib/types';

export function Purchases() {
  const { t, toast } = useApp();
  const { materials, refresh } = useData();
  const [list, setList] = useState<Purchase[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ material_id: '', qty: '', unit_price: '', supplier: '', date: today(), notes: '' });

  const load = async () => setList((await query<Purchase>('purchases')).sort(byDateDesc));
  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setForm({ material_id: String(materials[0]?.id ?? ''), qty: '', unit_price: materials[0] ? String(materials[0].purchase_price) : '', supplier: materials[0]?.supplier ?? '', date: today(), notes: '' });
    setModalOpen(true);
  };

  const total = (Number(form.qty) || 0) * (Number(form.unit_price) || 0);

  const save = async () => {
    const materialId = Number(form.material_id);
    const qty = Number(form.qty) || 0;
    const price = Number(form.unit_price) || 0;
    if (!materialId || qty <= 0) return;
    await insertRow('purchases', { material_id: materialId, qty, unit_price: price, total, supplier: form.supplier.trim(), date: form.date, notes: form.notes.trim() });
    // add to stock with weighted average cost
    const m = materials.find((m2) => m2.id === materialId);
    if (m) {
      const oldQty = m.qty;
      const oldAvg = m.avg_cost || m.purchase_price;
      const newQty = oldQty + qty;
      const newAvg = newQty > 0 ? (oldQty * oldAvg + qty * price) / newQty : price;
      await updateRow('materials', materialId, {
        qty: newQty, avg_cost: newAvg, purchase_price: price,
        supplier: form.supplier.trim() || m.supplier, purchase_date: form.date,
      });
    }
    // treasury out
    await insertRow('treasury', { type: 'out', source: 'purchase', amount: total, date: form.date, description: `${t('purchase')} — ${materials.find((m2) => m2.id === materialId)?.name_ar ?? ''}` });
    await refresh(['materials', 'treasury']);
    await load();
    setModalOpen(false);
    toast(t('purchaseAdded'));
  };

  const remove = async (p: Purchase) => {
    if (!window.confirm(t('confirmDelete'))) return;
    // return the purchased quantity to stock (without touching avg cost history)
    const m = materials.find((m2) => m2.id === p.material_id);
    if (m) {
      const newQty = Math.max(0, m.qty - p.qty);
      await updateRow('materials', m.id, { qty: newQty });
    }
    // treasury reversal: money comes back
    await insertRow('treasury', { type: 'in', source: 'purchase', amount: p.total, date: today(), description: `↩ ${t('purchase')} — ${m?.name_ar ?? ''}` });
    await deleteRow('purchases', p.id);
    await refresh(['materials', 'treasury']);
    await load();
    toast(t('delete') + ' ✓');
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('purchases')} action={<button className="btn-primary" onClick={openAdd} disabled={materials.length === 0}><Plus size={16} />{t('newPurchase')}</button>} />

      {list.length === 0 ? <Empty /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-stone-500 border-b border-stone-200 bg-stone-50">
                <th className="text-start px-4 py-3 font-bold">{t('date')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('material')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('qty')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('purchasePrice')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('total')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('supplier')}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const m = materials.find((m2) => m2.id === p.material_id);
                return (
                  <tr key={p.id} className="border-b border-stone-100 last:border-0">
                    <td className="px-4 py-3 text-stone-500">{fmtDate(p.date)}</td>
                    <td className="px-4 py-3 font-bold text-stone-800">{m?.name_ar ?? '—'}</td>
                    <td className="px-4 py-3 text-stone-700">{num(p.qty)} {m ? t(m.unit) : ''}</td>
                    <td className="px-4 py-3 text-stone-600">{money(p.unit_price)}</td>
                    <td className="px-4 py-3 font-bold text-brand-800">{money(p.total)}</td>
                    <td className="px-4 py-3 text-stone-500">{p.supplier}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => remove(p)} className="p-2 rounded-lg text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={t('newPurchase')} onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <div>
            <label className="label">{t('material')}</label>
            <select className="input" value={form.material_id} onChange={(e) => {
              const m = materials.find((m2) => m2.id === Number(e.target.value));
              setForm({ ...form, material_id: e.target.value, unit_price: m ? String(m.purchase_price) : '', supplier: m?.supplier ?? '' });
            }}>
              {materials.map((m) => <option key={m.id} value={m.id}>{m.name_ar}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">{t('qty')}</label><input className="input" type="number" step="0.001" min="0" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
            <div><label className="label">{t('purchasePrice')}</label><input className="input" type="number" step="0.01" min="0" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">{t('supplier')}</label><input className="input" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></div>
            <div><label className="label">{t('date')}</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          </div>
          <div><label className="label">{t('notes')} ({t('optional')})</label><input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="bg-stone-50 rounded-xl p-3 flex justify-between items-center">
            <span className="text-xs font-bold text-stone-500">{t('total')}</span>
            <span className="font-extrabold text-brand-800">{money(total)}</span>
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
