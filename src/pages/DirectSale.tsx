import { useState } from 'react';
import { Zap, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, insertRow, insertRows } from '@/lib/db';
import { money, today, nowTime } from '@/lib/format';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty } from '@/components/ui';
import { InvoiceButton, InvoicePickerOverlay, setInvoiceLabels } from '@/components/Invoice';
import type { Sale, SaleItem } from '@/lib/types';

interface SaleWithItems extends Sale {
  items: SaleItem[];
}

export function DirectSale() {
  const { t, toast } = useApp();
  const { products, customers, refresh } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [items, setItems] = useState<{ product_id: number; qty: string }[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [showNewCust, setShowNewCust] = useState(false);
  const [newCust, setNewCust] = useState({ name: '', phone: '' });
  const [savingCust, setSavingCust] = useState(false);
  const [printSale, setPrintSale] = useState<SaleWithItems | null>(null);
  const [printItems, setPrintItems] = useState<SaleItem[]>([]);

  const openAdd = () => {
    const available = products.filter((p) => p.qty > 0);
    setItems(available.length > 0 ? [{ product_id: available[0].id, qty: '1' }] : []);
    setCustomerId('');
    setShowNewCust(false);
    setNewCust({ name: '', phone: '' });
    setModalOpen(true);
  };

  const createCustomer = async () => {
    const name = newCust.name.trim();
    if (!name) return;
    try {
      setSavingCust(true);
      const id = await insertRow('customers', { name, phone: newCust.phone.trim(), address: '', notes: '' });
      await refresh(['customers']);
      setCustomerId(String(id));
      setShowNewCust(false);
      setNewCust({ name: '', phone: '' });
      toast(t('customerSaved') + ' ✓');
    } catch {
      toast('⚠️ ' + t('newCustomer'));
    } finally {
      setSavingCust(false);
    }
  };

  const availableProducts = products.filter((p) => p.qty > 0);
  const total = items.reduce((s, i) => {
    const p = products.find((p2) => p2.id === Number(i.product_id));
    return s + (p ? p.price * (Number(i.qty) || 0) : 0);
  }, 0);

  const save = async (andPrint: boolean) => {
    const valid = items.filter((i) => Number(i.product_id) > 0 && Number(i.qty) > 0);
    if (valid.length === 0) return;
    const tTime = nowTime();
    const cust = customers.find((c) => c.id === Number(customerId));
    const custName = cust?.name ?? t('walkIn');
    const saleId = await insertRow('sales', {
      customer_id: cust?.id ?? null, customer_name: custName, date: today(), time: tTime, total, paid: total, notes: t('directSale'),
    });
    const prodUpdates: Promise<void>[] = [];
    const savedItems: SaleItem[] = [];
    const itemRows = valid.map((i) => {
      const p = products.find((p2) => p2.id === Number(i.product_id))!;
      prodUpdates.push(updateRow('products', p.id, { qty: p.qty - Number(i.qty) }));
      savedItems.push({ id: 0, sale_id: saleId, product_id: p.id, qty: Number(i.qty), unit_price: p.price });
      return { sale_id: saleId, product_id: p.id, qty: Number(i.qty), unit_price: p.price };
    });
    await insertRows('sale_items', itemRows);
    await Promise.all(prodUpdates);
    await insertRow('treasury', { type: 'in', source: 'sale', amount: total, date: today(), description: `${t('directSale')} — ${custName} #${saleId}` });
    await refresh(['products', 'treasury', 'sales', 'customers']);
    setModalOpen(false);
    toast(t('save') + ' ✓');
    if (andPrint) {
      const sale: SaleWithItems = { id: saleId, customer_id: cust?.id ?? null, customer_name: custName, date: today(), time: tTime, total, paid: total, notes: t('directSale'), items: savedItems };
      setPrintSale(sale);
      setPrintItems(savedItems);
    }
  };

  return (
    <div>
      <button className="btn-gold w-full" onClick={openAdd} disabled={availableProducts.length === 0}>
        <Zap size={16} />{t('directSale')}
      </button>

      <Modal open={modalOpen} title={t('directSale')} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={(e) => { e.preventDefault(); save(false); }} className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label !mb-0">{t('customer')}</label>
              <button type="button" className="btn-secondary !py-1 !px-2.5 text-xs" onClick={() => setShowNewCust((v) => !v)}>
                <UserPlus size={13} />{t('newCustomer')}
              </button>
            </div>
            {showNewCust ? (
              <div className="bg-stone-50 rounded-xl p-3 space-y-2">
                <div className="flex justify-end">
                  <button type="button" className="p-1 text-stone-400 hover:text-stone-600" onClick={() => setShowNewCust(false)}><X size={14} /></button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input className="input" placeholder={t('nameAr')} value={newCust.name} onChange={(e) => setNewCust({ ...newCust, name: e.target.value })} />
                  <input className="input" dir="ltr" inputMode="tel" placeholder={t('phone')} value={newCust.phone} onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })} />
                </div>
                <button type="button" className="btn-primary w-full !py-2 text-xs" disabled={!newCust.name.trim() || savingCust} onClick={createCustomer}>
                  <UserPlus size={14} />{savingCust ? t('uploading') : t('save')}
                </button>
              </div>
            ) : (
              <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">{t('walkIn')}</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label !mb-0">{t('salesItems')}</label>
              <button type="button" className="btn-secondary !py-1.5 !px-3 text-xs" onClick={() => setItems([...items, { product_id: availableProducts[0]?.id ?? 0, qty: '1' }])}>
                <Plus size={13} />{t('add')}
              </button>
            </div>
            <div className="space-y-2">
              {items.map((item, idx) => {
                const p = products.find((p2) => p2.id === Number(item.product_id));
                const over = p ? Number(item.qty) > p.qty : false;
                return (
                  <div key={idx} className="flex gap-2 items-center">
                    <select className="input flex-1" value={item.product_id} onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, product_id: Number(e.target.value) };
                      setItems(next);
                    }}>
                      {availableProducts.map((p2) => (
                        <option key={p2.id} value={p2.id}>{p2.name_ar} — {money(p2.price)} ({p2.qty} {t(p2.unit)})</option>
                      ))}
                    </select>
                    <input className={`input w-20 ${over ? 'border-red-400' : ''}`} type="number" min="1" step="1" value={item.qty} onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, qty: e.target.value };
                      setItems(next);
                    }} />
                    <span className="text-xs font-bold text-stone-600 w-24 text-end">{money((p?.price ?? 0) * (Number(item.qty) || 0))}</span>
                    <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="p-2 rounded-lg text-red-500 hover:bg-red-50">
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-stone-50 rounded-xl p-3 flex justify-between items-center">
            <span className="text-xs font-bold text-stone-500">{t('total')}</span>
            <span className="font-extrabold text-brand-800 text-lg">{money(total)}</span>
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>{t('cancel')}</button>
            <button type="button" className="btn-secondary" onClick={() => save(true)}><Zap size={14} />{t('print')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>

      {printSale && (
        <InvoicePickerOverlay
          sale={printSale}
          items={printItems}
          onClose={() => { setPrintSale(null); setPrintItems([]); }}
        />
      )}
    </div>
  );
}
