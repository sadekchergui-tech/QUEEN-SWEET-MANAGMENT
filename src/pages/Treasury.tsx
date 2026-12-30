import { useState } from 'react';
import { Plus, Wallet, ArrowDownCircle, ArrowUpCircle, Wheat, Cookie } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { insertRow } from '@/lib/db';
import { money, today, fmtDate } from '@/lib/format';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty } from '@/components/ui';
import type { TreasuryTx } from '@/lib/types';

export function Treasury() {
  const { t } = useApp();
  const { treasury, materials, products, refresh } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ type: 'in' as 'in' | 'out', amount: '', date: today(), description: '' });

  const balance = treasury.reduce((s, tx) => s + (tx.type === 'in' ? tx.amount : -tx.amount), 0);
  const income = treasury.filter((tx) => tx.type === 'in').reduce((s, tx) => s + tx.amount, 0);
  const expenses = treasury.filter((tx) => tx.type === 'out').reduce((s, tx) => s + tx.amount, 0);

  const materialsValue = materials.reduce((s, m) => s + m.qty * (m.avg_cost || m.purchase_price), 0);
  const productsValueCost = products.reduce((s, p) => s + p.qty * p.cost, 0);
  const productsValueSale = products.reduce((s, p) => s + p.qty * p.price, 0);

  const save = async () => {
    const amount = Number(form.amount) || 0;
    if (amount <= 0) return;
    await insertRow('treasury', { type: form.type, source: 'other', amount, date: form.date, description: form.description.trim() });
    await refresh('treasury');
    setModalOpen(false);
  };

  const srcLabel: Record<string, string> = {
    sale: t('sale'), purchase: t('purchase'), salary: t('salaryTx'), production: t('production'), other: t('other'),
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('treasury')} action={<button className="btn-primary" onClick={() => { setForm({ type: 'in', amount: '', date: today(), description: '' }); setModalOpen(true); }}><Plus size={16} />{t('addTx')}</button>} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
        <div className="card p-4 flex items-center gap-3 bg-brand-900 text-white border-0">
          <div className="rounded-xl bg-white/15 p-2.5"><Wallet size={20} /></div>
          <div>
            <div className="text-xs font-semibold text-white/70">{t('balance')}</div>
            <div className="text-xl font-extrabold">{money(balance)}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 text-emerald-700 p-2.5"><ArrowDownCircle size={20} /></div>
          <div>
            <div className="text-xs font-semibold text-stone-500">{t('income')}</div>
            <div className="text-lg font-extrabold text-emerald-700">{money(income)}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-red-50 text-red-700 p-2.5"><ArrowUpCircle size={20} /></div>
          <div>
            <div className="text-xs font-semibold text-stone-500">{t('expenses')}</div>
            <div className="text-lg font-extrabold text-red-700">{money(expenses)}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-amber-50 text-amber-700 p-2.5"><Wheat size={20} /></div>
          <div>
            <div className="text-xs font-semibold text-stone-500">{t('materials')} — {t('total')}</div>
            <div className="text-lg font-extrabold text-amber-700">{money(materialsValue)}</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="rounded-xl bg-brand-50 text-brand-800 p-2.5"><Cookie size={20} /></div>
          <div>
            <div className="text-xs font-semibold text-stone-500">{t('finishedStock')} — {t('price')}</div>
            <div className="text-lg font-extrabold text-brand-800">{money(productsValueSale)}</div>
            <div className="text-[11px] font-semibold text-stone-400">{t('cost')}: {money(productsValueCost)}</div>
          </div>
        </div>
      </div>

      {treasury.length === 0 ? <Empty /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-stone-500 border-b border-stone-200 bg-stone-50">
                <th className="text-start px-4 py-3 font-bold">{t('date')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('description')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('other')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('total')}</th>
              </tr>
            </thead>
            <tbody>
              {treasury.map((tx) => (
                <tr key={tx.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 text-stone-500 whitespace-nowrap">{fmtDate(tx.date)}</td>
                  <td className="px-4 py-3 font-semibold text-stone-700">{tx.description || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${tx.type === 'in' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {tx.type === 'in' ? t('in') : t('out')} · {srcLabel[tx.source] ?? tx.source}
                    </span>
                  </td>
                  <td className={`px-4 py-3 font-extrabold whitespace-nowrap ${tx.type === 'in' ? 'text-emerald-700' : 'text-red-700'}`}>
                    {tx.type === 'in' ? '+' : '−'}{money(tx.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={t('addTx')} onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">{t('in')} / {t('out')}</label>
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'in' | 'out' })}>
                <option value="in">{t('in')}</option>
                <option value="out">{t('out')}</option>
              </select>
            </div>
            <div><label className="label">{t('total')}</label><input className="input" type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
          </div>
          <div><label className="label">{t('date')}</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><label className="label">{t('description')}</label><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
