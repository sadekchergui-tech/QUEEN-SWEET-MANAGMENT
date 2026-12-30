import { useState } from 'react';
import { Package, Pencil } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow } from '@/lib/db';
import { money, num } from '@/lib/format';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty } from '@/components/ui';
import { DirectSale } from '@/pages/DirectSale';
import type { Product } from '@/lib/types';

export function Stock() {
  const { t, toast } = useApp();
  const { products, refresh } = useData();
  const [editing, setEditing] = useState<Product | null>(null);
  const [newQty, setNewQty] = useState('');

  const openAdjust = (p: Product) => { setEditing(p); setNewQty(String(p.qty)); };

  const save = async () => {
    if (!editing) return;
    await updateRow('products', editing.id, { qty: Number(newQty) || 0 });
    await refresh('products');
    setEditing(null);
    toast(t('save') + ' ✓');
  };

  const totalValue = products.reduce((s, p) => s + p.qty * p.cost, 0);

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('finishedStock')} />
      <div className="grid sm:grid-cols-2 gap-3 mb-4">
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 text-emerald-700 p-2.5"><Package size={20} /></div>
          <div>
            <div className="text-xs font-semibold text-stone-500">{t('total')} ({t('cost')})</div>
            <div className="font-extrabold text-stone-800">{money(totalValue)}</div>
          </div>
        </div>
        <DirectSale />
      </div>

      {products.length === 0 ? <Empty /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => {
            const low = p.min_stock > 0 && p.qty <= p.min_stock;
            return (
              <div key={p.id} className={`card p-4 ${low ? 'border-red-200 bg-red-50/40' : ''}`}>
                <div className="flex items-center gap-3">
                  {p.image ? (
                    <img src={p.image} alt="" className="w-12 h-12 rounded-xl object-cover" />
                  ) : (
                    <span className="text-2xl">🍪</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm text-stone-800 truncate">{p.name_ar}</div>
                    <div className={`text-lg font-extrabold ${low ? 'text-red-700' : 'text-emerald-700'}`}>
                      {num(p.qty)} <span className="text-xs font-semibold text-stone-500">{t(p.unit)}</span>
                    </div>
                  </div>
                  <button onClick={() => openAdjust(p)} className="p-2 rounded-lg text-stone-500 hover:bg-stone-100"><Pencil size={15} /></button>
                </div>
                {low && <p className="text-xs font-bold text-red-700 mt-2">{t('minStock')}: {num(p.min_stock)}</p>}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} title={t('adjustStock')} onClose={() => setEditing(null)}>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <p className="text-sm font-bold text-stone-700">{editing?.name_ar}</p>
          <div><label className="label">{t('available')}</label><input className="input" type="number" step="0.01" min="0" value={newQty} onChange={(e) => setNewQty(e.target.value)} /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
