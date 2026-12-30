import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, deleteRow, insertRow } from '@/lib/db';
import { money, num } from '@/lib/format';
import { unitKeys } from '@/lib/i18n';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty, SearchBox } from '@/components/ui';
import type { Material, Unit } from '@/lib/types';

const emptyForm = {
  name_ar: '', name_fr: '', qty: '', unit: 'kg' as Unit, purchase_price: '',
  supplier: '', purchase_date: '', expiry: '', min_stock: '',
};

export function Materials() {
  const { t, toast } = useApp();
  const { materials, refresh } = useData();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Material | null>(null);
  const [form, setForm] = useState(emptyForm);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return materials;
    return materials.filter((m) => m.name_ar.toLowerCase().includes(s) || m.name_fr.toLowerCase().includes(s));
  }, [materials, search]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (m: Material) => {
    setEditing(m);
    setForm({
      name_ar: m.name_ar, name_fr: m.name_fr, qty: String(m.qty), unit: m.unit,
      purchase_price: String(m.purchase_price), supplier: m.supplier,
      purchase_date: m.purchase_date, expiry: m.expiry, min_stock: String(m.min_stock),
    });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.name_ar.trim()) return;
    const values = {
      name_ar: form.name_ar.trim(), name_fr: form.name_fr.trim(), qty: Number(form.qty) || 0, unit: form.unit,
      purchase_price: Number(form.purchase_price) || 0, avg_cost: Number(form.purchase_price) || 0,
      supplier: form.supplier.trim(), purchase_date: form.purchase_date, expiry: form.expiry,
      min_stock: Number(form.min_stock) || 0,
    };
    if (editing) {
      await updateRow('materials', editing.id, values);
    } else {
      await insertRow('materials', values);
    }
    await refresh('materials');
    setModalOpen(false);
  };

  const remove = async (m: Material) => {
    if (!window.confirm(t('confirmDelete'))) return;
    await deleteRow('materials', m.id);
    await refresh('materials');
  };

  const lowCount = materials.filter((m) => m.min_stock > 0 && m.qty <= m.min_stock).length;

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('materials')} action={<button className="btn-primary" onClick={openAdd}><Plus size={16} />{t('add')}</button>} />

      {lowCount > 0 && (
        <div className="mb-4 flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 text-sm font-bold">
          <AlertTriangle size={16} />
          {lowCount} — {t('materialsLow')}
        </div>
      )}

      <div className="relative mb-4">
        <SearchBox value={search} onChange={setSearch} />
      </div>

      {filtered.length === 0 ? <Empty /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-stone-500 border-b border-stone-200 bg-stone-50">
                <th className="text-start px-4 py-3 font-bold">{t('nameAr')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('qty')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('unit')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('purchasePrice')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('avgCost')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('supplier')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('expiry')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => {
                const low = m.min_stock > 0 && m.qty <= m.min_stock;
                return (
                  <tr key={m.id} className={`border-b border-stone-100 last:border-0 ${low ? 'bg-amber-50/60' : ''}`}>
                    <td className="px-4 py-3 font-bold text-stone-800">
                      {m.name_ar}
                      {low && <AlertTriangle size={13} className="inline ms-2 text-amber-600" />}
                    </td>
                    <td className={`px-4 py-3 font-bold ${low ? 'text-red-700' : 'text-stone-700'}`}>{num(m.qty)}</td>
                    <td className="px-4 py-3 text-stone-500">{t(m.unit)}</td>
                    <td className="px-4 py-3 text-stone-600">{money(m.purchase_price)}</td>
                    <td className="px-4 py-3 text-stone-600">{money(m.avg_cost)}</td>
                    <td className="px-4 py-3 text-stone-500">{m.supplier}</td>
                    <td className="px-4 py-3 text-stone-500">{m.expiry || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(m)} className="p-2 rounded-lg text-stone-500 hover:bg-stone-100"><Pencil size={14} /></button>
                        <button onClick={() => remove(m)} className="p-2 rounded-lg text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={editing ? t('edit') : t('add')} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className="label">{t('nameAr')}</label><input className="input" value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required /></div>
          <div><label className="label">{t('nameFr')}</label><input className="input" dir="ltr" value={form.name_fr} onChange={(e) => setForm({ ...form, name_fr: e.target.value })} /></div>
          <div><label className="label">{t('qty')}</label><input className="input" type="number" step="0.001" min="0" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
          <div><label className="label">{t('unit')}</label>
            <select className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value as Unit })}>
              {unitKeys.map((u) => <option key={u} value={u}>{t(u)}</option>)}
            </select>
          </div>
          <div><label className="label">{t('purchasePrice')}</label><input className="input" type="number" step="0.01" min="0" value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} /></div>
          <div><label className="label">{t('supplier')}</label><input className="input" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></div>
          <div><label className="label">{t('purchaseDate')}</label><input className="input" type="date" value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} /></div>
          <div><label className="label">{t('expiry')} ({t('optional')})</label><input className="input" type="date" value={form.expiry} onChange={(e) => setForm({ ...form, expiry: e.target.value })} /></div>
          <div><label className="label">{t('minStock')}</label><input className="input" type="number" step="0.001" min="0" value={form.min_stock} onChange={(e) => setForm({ ...form, min_stock: e.target.value })} /></div>
          <div className="sm:col-span-2 flex gap-2 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
