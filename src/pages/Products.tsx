import { useMemo, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Search, ImageUp, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, deleteRow, insertRow } from '@/lib/db';
import { money } from '@/lib/format';
import { unitKeys } from '@/lib/i18n';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty, SearchBox } from '@/components/ui';
import { supabase } from '@/lib/db';
import type { Product, Unit } from '@/lib/types';

const emptyForm = {
  name_ar: '', name_fr: '', image: '', price: '', cost: '', qty: '',
  min_stock: '', unit: 'pc' as Unit, active: true, employee_id: '',
};

export function Products() {
  const { t, toast } = useApp();
  const { products, employees, refresh } = useData();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState(emptyForm);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return products;
    return products.filter((p) => p.name_ar.toLowerCase().includes(s) || p.name_fr.toLowerCase().includes(s));
  }, [products, search]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };

  const uploadImage = async (file: File) => {
    try {
      setUploading(true);
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('product-images').upload(path, file, { upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      setForm((f) => ({ ...f, image: data.publicUrl }));
    } catch {
      toast('⚠️ ' + t('image'));
    } finally {
      setUploading(false);
    }
  };
  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name_ar: p.name_ar, name_fr: p.name_fr, image: p.image ?? '', price: String(p.price),
      cost: String(p.cost), qty: String(p.qty), min_stock: String(p.min_stock), unit: p.unit, active: p.active,
      employee_id: p.employee_id ? String(p.employee_id) : '',
    });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.name_ar.trim()) return;
    const values = {
      name_ar: form.name_ar.trim(), name_fr: form.name_fr.trim(), image: (form.image || '').trim() || null,
      price: Number(form.price) || 0, cost: Number(form.cost) || 0, qty: Number(form.qty) || 0,
      min_stock: Number(form.min_stock) || 0, unit: form.unit, active: form.active,
      employee_id: form.employee_id ? Number(form.employee_id) : null,
    };
    if (editing) {
      await updateRow('products', editing.id, values);
    } else {
      await insertRow('products', values);
    }
    await refresh('products');
    setModalOpen(false);
  };

  const remove = async (p: Product) => {
    if (!window.confirm(t('confirmDelete'))) return;
    await deleteRow('products', p.id);
    await refresh('products');
    toast(t('delete') + ' ✓');
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('products')} action={<button className="btn-primary" onClick={openAdd}><Plus size={16} />{t('add')}</button>} />
      <div className="relative mb-4">
        <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-stone-400" />
        <div className="ps-9"><SearchBox value={search} onChange={setSearch} /></div>
      </div>

      {filtered.length === 0 ? <Empty /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const margin = p.price - p.cost;
            const marginPct = p.price > 0 ? Math.round((margin / p.price) * 100) : 0;
            const low = p.min_stock > 0 && p.qty <= p.min_stock;
            return (
              <div key={p.id} className={`card overflow-hidden ${!p.active ? 'opacity-60' : ''}`}>
                <div className="flex gap-3 p-4">
                  {p.image ? (
                    <img src={p.image} alt="" className="w-16 h-16 rounded-xl object-cover border border-stone-200" />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-brand-50 flex items-center justify-center text-2xl">🍪</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-stone-800 text-sm truncate">{p.name_ar}</div>
                    {p.name_fr && <div className="text-xs text-stone-400 truncate" dir="ltr">{p.name_fr}</div>}
                    <div className="text-xs font-bold text-brand-800 mt-1">{money(p.price)}</div>
                    <div className={`badge mt-1 ${low ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {t('available')}: {p.qty} {t(p.unit)}
                    </div>
                    {p.employee_id && (
                      <div className="text-[11px] font-bold text-stone-400 mt-1">
                        {t('assignedWorker')}: {employees.find((w) => w.id === p.employee_id)?.name ?? '—'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="px-4 pb-3 grid grid-cols-2 gap-2 text-xs font-semibold text-stone-500">
                  <span>{t('cost')}: {money(p.cost)}</span>
                  <span className="text-emerald-700">{t('margin')}: {money(margin)} ({marginPct}%)</span>
                </div>
                <div className="flex border-t border-stone-100 divide-x divide-stone-100 rtl:divide-x-reverse">
                  <button onClick={() => openEdit(p)} className="flex-1 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-50 flex items-center justify-center gap-1.5">
                    <Pencil size={14} />{t('edit')}
                  </button>
                  <button onClick={() => remove(p)} className="flex-1 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 flex items-center justify-center gap-1.5">
                    <Trash2 size={14} />{t('delete')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} title={editing ? t('edit') : t('add')} onClose={() => setModalOpen(false)} wide>
        <form
          onSubmit={(e) => { e.preventDefault(); save(); }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <div><label className="label">{t('nameAr')}</label><input className="input" value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required /></div>
          <div><label className="label">{t('nameFr')}</label><input className="input" dir="ltr" value={form.name_fr} onChange={(e) => setForm({ ...form, name_fr: e.target.value })} /></div>
          <div className="sm:col-span-2">
            <label className="label">{t('image')} ({t('optional')})</label>
            <div className="flex items-center gap-3">
              {form.image ? (
                <div className="relative shrink-0">
                  <img src={form.image} alt="" className="w-14 h-14 rounded-xl object-cover border border-stone-200" />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, image: '' })}
                    className="absolute -top-1.5 -end-1.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center shadow"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <div className="w-14 h-14 rounded-xl bg-brand-50 flex items-center justify-center text-2xl shrink-0">🍪</div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); e.target.value = ''; }}
              />
              <button type="button" className="btn-secondary flex-1 flex items-center justify-center gap-2" disabled={uploading} onClick={() => fileRef.current?.click()}>
                <ImageUp size={15} />{uploading ? t('uploading') : t('uploadImage')}
              </button>
            </div>
          </div>
          <div className="sm:col-span-2"><label className="label">{t('assignedWorker')}</label>
            <select className="input" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
              <option value="">{t('noWorker')}</option>
              {employees.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div><label className="label">{t('price')}</label><input className="input" type="number" step="0.01" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
          <div><label className="label">{t('cost')}</label><input className="input" type="number" step="0.01" min="0" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
          <div><label className="label">{t('qty')}</label><input className="input" type="number" step="0.01" min="0" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
          <div><label className="label">{t('unit')}</label>
            <select className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value as Unit })}>
              {unitKeys.map((u) => <option key={u} value={u}>{t(u)}</option>)}
            </select>
          </div>
          <div><label className="label">{t('minStock')}</label><input className="input" type="number" step="0.01" min="0" value={form.min_stock} onChange={(e) => setForm({ ...form, min_stock: e.target.value })} /></div>
          <div><label className="label">{t('status')}</label>
            <select className="input" value={form.active ? '1' : '0'} onChange={(e) => setForm({ ...form, active: e.target.value === '1' })}>
              <option value="1">{t('active')}</option>
              <option value="0">{t('inactive')}</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex gap-2 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
