import { useState } from 'react';
import { Plus, Pencil, Trash2, BadgeDollarSign, Phone } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, deleteRow, insertRow, selectWhere } from '@/lib/db';
import { money, today } from '@/lib/format';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty, SearchBox } from '@/components/ui';
import type { Customer } from '@/lib/types';
import type { CustomerWithBalance } from '@/context/DataContext';

export function Customers() {
  const { t, toast } = useApp();
  const { customers, refresh } = useData();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [payFor, setPayFor] = useState<CustomerWithBalance | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', address: '', notes: '' });

  const filtered = customers.filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()));
  const totalDebt = customers.reduce((s, c) => s + c.balance, 0);

  const openAdd = () => { setEditing(null); setForm({ name: '', phone: '', address: '', notes: '' }); setModalOpen(true); };
  const openEdit = (c: CustomerWithBalance) => {
    setEditing(c);
    setForm({ name: c.name, phone: c.phone, address: c.address, notes: c.notes });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return;
    if (editing) {
      await updateRow('customers', editing.id, { name: form.name.trim(), phone: form.phone, address: form.address, notes: form.notes });
    } else {
      await insertRow('customers', { name: form.name.trim(), phone: form.phone, address: form.address, notes: form.notes });
    }
    await refresh('customers');
    setModalOpen(false);
  };

  const remove = async (c: CustomerWithBalance) => {
    if (!window.confirm(t('confirmDelete'))) return;
    await deleteRow('customers', c.id);
    await refresh('customers');
  };

  const pay = async () => {
    if (!payFor) return;
    const amount = Number(payAmount) || 0;
    if (amount <= 0) return;
    // find oldest unpaid sales for this customer and settle them
    const sales = await selectWhere<{ id: number; date: string; total: number; paid: number }>('sales', 'customer_id', payFor.id);
    sales.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.id - b.id));
    let left = amount;
    for (const s of sales) {
      if (left <= 0) break;
      const rem = s.total - s.paid;
      if (rem <= 0) continue;
      const part = Math.min(rem, left);
      await updateRow('sales', s.id, { paid: s.paid + part });
      left -= part;
    }
    await insertRow('treasury', { type: 'in', source: 'sale', amount, date: today(), description: `${t('recordPayment')} — ${payFor.name}` });
    await refresh(['customers', 'treasury', 'sales']);
    setPayFor(null);
    toast(t('save') + ' ✓');
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('customers')} action={<button className="btn-primary" onClick={openAdd}><Plus size={16} />{t('add')}</button>} />

      {totalDebt > 0 && (
        <div className="mb-4 card p-4 flex items-center justify-between bg-red-50/60 border-red-200">
          <span className="text-sm font-bold text-red-700">{t('totalDebt')}</span>
          <span className="font-extrabold text-red-700 text-lg">{money(totalDebt)}</span>
        </div>
      )}

      <div className="mb-4"><SearchBox value={search} onChange={setSearch} /></div>

      {filtered.length === 0 ? <Empty /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c.id} className={`card p-4 ${c.balance > 0 ? 'border-red-200' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-stone-800 text-sm">{c.name}</div>
                  {c.phone && <div className="text-xs text-stone-400 font-semibold flex items-center gap-1 mt-0.5"><Phone size={11} /><span dir="ltr">{c.phone}</span></div>}
                </div>
                {c.balance > 0 && (
                  <span className="badge bg-red-50 text-red-700 border border-red-200 shrink-0">{money(c.balance)}</span>
                )}
              </div>
              {c.address && <p className="text-xs text-stone-500 mt-1.5">{c.address}</p>}
              <div className="flex gap-2 mt-3 pt-3 border-t border-stone-100">
                {c.balance > 0 && (
                  <button className="btn-gold !py-1.5 !px-3 text-xs flex-1" onClick={() => { setPayFor(c); setPayAmount(String(c.balance)); }}>
                    <BadgeDollarSign size={14} />{t('recordPayment')}
                  </button>
                )}
                <button onClick={() => openEdit(c)} className="btn-secondary !py-1.5 !px-3 text-xs"><Pencil size={14} /></button>
                <button onClick={() => remove(c)} className="btn-danger !py-1.5 !px-3 text-xs"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing ? t('edit') : t('add')} onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <div><label className="label">{t('customer')}</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="label">{t('phone')}</label><input className="input" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">{t('address')} ({t('optional')})</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><label className="label">{t('notes')} ({t('optional')})</label><input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!payFor} title={t('recordPayment')} onClose={() => setPayFor(null)}>
        <form onSubmit={(e) => { e.preventDefault(); pay(); }} className="space-y-3">
          <p className="text-sm font-bold text-stone-700">{payFor?.name} — {t('debt')}: {money(payFor?.balance ?? 0)}</p>
          <div><label className="label">{t('paid')}</label><input className="input" type="number" step="0.01" min="0" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setPayFor(null)}>{t('cancel')}</button>
            <button type="submit" className="btn-gold">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
