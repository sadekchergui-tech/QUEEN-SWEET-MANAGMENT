import { useEffect, useState } from 'react';
import { Plus, Trash2, BadgeDollarSign } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, deleteRow, insertRow, insertRows, query, byDateDesc } from '@/lib/db';
import { money, today, nowTime, fmtDate } from '@/lib/format';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty } from '@/components/ui';
import { InvoiceButton, setInvoiceLabels } from '@/components/Invoice';
import type { Sale, SaleItem } from '@/lib/types';

interface SaleWithItems extends Sale {
  items: SaleItem[];
}

export function Sales() {
  const { t, toast } = useApp();
  const { products, customers, refresh } = useData();
  const [list, setList] = useState<SaleWithItems[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [payModal, setPayModal] = useState<SaleWithItems | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [form, setForm] = useState({
    customer_id: '', date: today(), time: nowTime(), notes: '',
    items: [{ product_id: 0, qty: '1' }],
  });
  const [deleting, setDeleting] = useState<number | null>(null);

  const load = async () => {
    const sales = (await query<Sale>('sales')).sort(byDateDesc);
    const items = await query<SaleItem>('sale_items');
    setList(sales.map((s) => ({ ...s, items: items.filter((i) => i.sale_id === s.id) })));
  };
  useEffect(() => { load(); }, []);

  setInvoiceLabels(localStorage.getItem('rg-business') || '', {
    invoice: t('invoice'), invoiceNum: t('invoiceNum'), date: t('date'), customer: t('customer'),
    product: t('product'), qty: t('qty'), unitPrice: t('unitPrice'), total: t('total'), paid: t('paid'),
    remaining: t('remaining'), notes: t('notes'), thanks: t('thanks'), print: t('print'), time: t('time'),
  });

  const openAdd = () => {
    setForm({ customer_id: '', date: today(), time: nowTime(), notes: '', items: [{ product_id: products[0]?.id ?? 0, qty: '1' }] });
    setModalOpen(true);
  };

  const total = form.items.reduce((s, i) => {
    const p = products.find((p2) => p2.id === Number(i.product_id));
    return s + (p ? p.price * (Number(i.qty) || 0) : 0);
  }, 0);

  const save = async () => {
    const valid = form.items.filter((i) => Number(i.product_id) > 0 && Number(i.qty) > 0);
    if (valid.length === 0) return;
    const cust = customers.find((c) => c.id === Number(form.customer_id));
    const saleId = await insertRow('sales', {
      customer_id: cust?.id ?? null, customer_name: cust?.name ?? t('walkIn'),
      date: form.date, time: form.time || nowTime(), total, paid: total, notes: form.notes.trim(),
    });
    const prodUpdates: Promise<void>[] = [];
    const itemRows = valid.map((i) => {
      const p = products.find((p2) => p2.id === Number(i.product_id))!;
      prodUpdates.push(updateRow('products', p.id, { qty: p.qty - Number(i.qty) }));
      return { sale_id: saleId, product_id: p.id, qty: Number(i.qty), unit_price: p.price };
    });
    await insertRows('sale_items', itemRows);
    await Promise.all(prodUpdates);
    await insertRow('treasury', { type: 'in', source: 'sale', amount: total, date: form.date, description: `${t('sale')} — ${cust?.name ?? t('walkIn')}` });
    await refresh(['products', 'treasury', 'customers', 'sales']);
    await load();
    setModalOpen(false);
    toast(t('save') + ' ✓');
  };

  const recordPayment = async () => {
    if (!payModal) return;
    const amount = Number(payAmount) || 0;
    if (amount <= 0) return;
    await updateRow('sales', payModal.id, { paid: payModal.paid + amount });
    await insertRow('treasury', { type: 'in', source: 'sale', amount, date: today(), description: `${t('recordPayment')} — ${payModal.customer_name}` });
    await refresh(['treasury', 'customers', 'sales']);
    await load();
    setPayModal(null);
    toast(t('save') + ' ✓');
  };

  const remove = async (s: SaleWithItems) => {
    if (!window.confirm(t('confirmDelete'))) return;
    setDeleting(s.id); // optimistic: row fades out immediately
    try {
      await Promise.all(s.items.map((i) => {
        const p = products.find((p2) => p2.id === i.product_id);
        return p ? updateRow('products', p.id, { qty: p.qty + i.qty }) : Promise.resolve();
      }));
      if (s.paid > 0) {
        await insertRow('treasury', { type: 'out', source: 'sale', amount: s.paid, date: today(), description: `↩ ${t('sale')} — ${s.customer_name}` });
      }
      await deleteRow('sales', s.id);
      setList((cur) => cur.filter((x) => x.id !== s.id));
      toast(t('delete') + ' ✓');
    } catch {
      toast('⚠️ ' + t('delete'));
    } finally {
      setDeleting(null);
    }
    refresh(['products', 'treasury', 'customers', 'sales']);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('sales')} action={<button className="btn-primary" onClick={openAdd} disabled={products.length === 0}><Plus size={16} />{t('newSale')}</button>} />

      {list.length === 0 ? <Empty /> : (
        <div className="space-y-3">
          {list.map((s) => {
            const remaining = s.total - s.paid;
            return (
              <div key={s.id} className={`card p-4 transition-all duration-300 ${deleting === s.id ? 'opacity-0 scale-95' : 'opacity-100'}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-stone-800 text-sm flex items-center gap-2">
                      {s.customer_name}
                      {remaining > 0 && <span className="badge bg-red-50 text-red-700 border border-red-200">{t('debt')}: {money(remaining)}</span>}
                    </div>
                    <div className="text-xs text-stone-400 font-semibold">
                      {fmtDate(s.date)}{s.time ? ` • ${s.time}` : ''}
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="font-extrabold text-brand-800">{money(s.total)}</div>
                    <div className="text-xs text-stone-500 font-semibold">{t('paid')}: {money(s.paid)}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {s.items.map((i) => {
                    const p = products.find((p2) => p2.id === i.product_id);
                    return (
                      <span key={i.id} className="badge bg-stone-100 text-stone-600">
                        {p?.name_ar ?? '—'} × {i.qty}
                      </span>
                    );
                  })}
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t border-stone-100">
                  {remaining > 0 && (
                    <button className="btn-gold !py-1.5 !px-3 text-xs" onClick={() => { setPayModal(s); setPayAmount(String(remaining)); }}>
                      <BadgeDollarSign size={14} />{t('recordPayment')}
                    </button>
                  )}
                  <InvoiceButton sale={s} items={s.items} />
                  <button className="btn-danger !py-1.5 !px-3 text-xs" onClick={() => remove(s)}><Trash2 size={14} />{t('delete')}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New sale modal */}
      <Modal open={modalOpen} title={t('newSale')} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">{t('customer')}</label>
              <select className="input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                <option value="">{t('walkIn')}</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">{t('date')}</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div><label className="label">{t('time')}</label><input className="input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label !mb-0">{t('salesItems')}</label>
              <button type="button" className="btn-secondary !py-1.5 !px-3 text-xs" onClick={() => setForm({ ...form, items: [...form.items, { product_id: products[0]?.id ?? 0, qty: '1' }] })}>
                <Plus size={13} />{t('add')}
              </button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, idx) => {
                const p = products.find((p2) => p2.id === Number(item.product_id));
                return (
                  <div key={idx} className="flex gap-2 items-center">
                    <select className="input flex-1" value={item.product_id} onChange={(e) => {
                      const next = [...form.items];
                      next[idx] = { ...item, product_id: Number(e.target.value) };
                      setForm({ ...form, items: next });
                    }}>
                      {products.map((p2) => <option key={p2.id} value={p2.id}>{p2.name_ar} — {money(p2.price)}</option>)}
                    </select>
                    <input className="input w-20" type="number" min="0" step="1" value={item.qty} onChange={(e) => {
                      const next = [...form.items];
                      next[idx] = { ...item, qty: e.target.value };
                      setForm({ ...form, items: next });
                    }} />
                    <span className="text-xs font-bold text-stone-600 w-24 text-end">{money((p?.price ?? 0) * (Number(item.qty) || 0))}</span>
                    <button type="button" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })} className="p-2 rounded-lg text-red-500 hover:bg-red-50">
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div><label className="label">{t('notes')} ({t('optional')})</label><input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>

          <div className="bg-stone-50 rounded-xl p-3 flex justify-between items-center">
            <span className="text-xs font-bold text-stone-500">{t('total')} — {t('paid')}: {money(total)}</span>
            <span className="font-extrabold text-brand-800 text-lg">{money(total)}</span>
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>

      {/* Payment modal */}
      <Modal open={!!payModal} title={t('recordPayment')} onClose={() => setPayModal(null)}>
        <form onSubmit={(e) => { e.preventDefault(); recordPayment(); }} className="space-y-3">
          <p className="text-sm font-bold text-stone-700">{payModal?.customer_name} — {t('remaining')}: {money((payModal?.total ?? 0) - (payModal?.paid ?? 0))}</p>
          <div><label className="label">{t('paid')}</label><input className="input" type="number" step="0.01" min="0" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setPayModal(null)}>{t('cancel')}</button>
            <button type="submit" className="btn-gold">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
