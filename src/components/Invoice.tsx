import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { fmtDate } from '@/lib/format';
import { Printer, X } from 'lucide-react';
import type { Sale, SaleItem } from '@/lib/types';

export type InvoiceFormat = '58mm' | '80mm' | 'a4';

interface InvoiceData {
  sale: Sale;
  items: SaleItem[];
  productNames: Record<number, string>;
}

// labels are injected from the app so both languages work
let L = {
  biz: 'ملكة الحلويات', invoice: 'فاتورة', invoiceNum: 'رقم الفاتورة', date: 'التاريخ',
  client: 'الزبون', prod: 'المنتج', qty: 'الكمية', unitPrice: 'سعر الوحدة',
  total: 'الإجمالي', paid: 'المدفوع', remaining: 'الباقي', notes: 'ملاحظات',
  thanks: 'شكراً لزيارتكم', print: 'طباعة', format: 'مقاس الورق', time: 'التوقيت',
};

export function setInvoiceLabels(biz: string, labels: Record<string, string>) {
  L = {
    ...L,
    biz: biz || 'ملكة الحلويات',
    invoice: labels.invoice, invoiceNum: labels.invoiceNum, date: labels.date,
    client: labels.customer, prod: labels.product, qty: labels.qty,
    unitPrice: labels.unitPrice, total: labels.total, paid: labels.paid,
    remaining: labels.remaining, notes: labels.notes, thanks: labels.thanks,
    print: labels.print, format: labels.format ?? L.format, time: labels.time ?? L.time,
  };
}

const styles = (fmt: InvoiceFormat) => {
  const compact = fmt !== 'a4';
  return `
  @page { size: ${fmt === '58mm' ? '58mm auto' : fmt === '80mm' ? '80mm auto' : 'A4'}; margin: ${compact ? '3mm' : '12mm'}; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Cairo', system-ui, sans-serif; direction: rtl; color: #1c1917;
         ${compact ? 'width: ' + (fmt === '58mm' ? '52mm' : '74mm') + '; font-size: ' + (fmt === '58mm' ? '10px' : '12px') + ';' : 'font-size: 13px;'} }
  .head { text-align: center; border-bottom: ${compact ? '1px dashed #a8a29e' : '2px solid #7c2d12'}; padding-bottom: ${compact ? '6px' : '12px'}; margin-bottom: ${compact ? '6px' : '14px'}; }
  h1 { font-size: ${compact ? '13px' : '20px'}; }
  .meta { font-size: ${compact ? '9px' : '12px'}; color: #57534e; }
  .rowline { display: flex; justify-content: space-between; border-bottom: 1px dashed #d6d3d1; padding: 2px 0; }
  .item { border-bottom: 1px dashed #d6d3d1; padding: 3px 0; }
  .totals { margin-top: 6px; }
  .totline { display: flex; justify-content: space-between; padding: 2px 0; }
  .grand { font-weight: 800; border-top: 1px solid #1c1917; margin-top: 3px; padding-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
  th, td { border: 1px solid #d6d3d1; padding: 8px 6px; }
  th { background: #fdf5ef; }
  .footer { margin-top: ${compact ? '8px' : '20px'}; text-align: center; font-size: ${compact ? '9px' : '12px'}; color: #57534e; }
  .btnbar { text-align: center; margin-top: 20px; }
  .btnbar button { padding: 10px 28px; background: #7c2d12; color: #fff; border: 0; border-radius: 10px; font-family: inherit; font-size: 14px; cursor: pointer; margin: 0 4px; }
  @media print { .btnbar { display: none; } }
  ${compact ? 'table, .a4only { display: none; } .totline, .item, .rowline { display: flex; }' : ''}
  `;
};

function buildHtml(fmt: InvoiceFormat, d: InvoiceData): string {
  const compact = fmt !== 'a4';
  const rows = d.items.map((i) => `
    <tr>
      <td>${d.productNames[i.product_id] ?? '—'}</td>
      <td style="text-align:center">${i.qty}</td>
      <td style="text-align:center">${i.unit_price.toLocaleString('fr-FR')}</td>
      <td style="text-align:center">${(i.qty * i.unit_price).toLocaleString('fr-FR')}</td>
    </tr>`).join('');
  const ticketItems = d.items.map((i) => `
    <div class="item">
      <div class="rowline"><span>${d.productNames[i.product_id] ?? '—'}</span><span>${i.qty} × ${i.unit_price.toLocaleString('fr-FR')}</span></div>
      <div class="rowline" style="border-bottom:0;font-weight:700"><span></span><span>${(i.qty * i.unit_price).toLocaleString('fr-FR')} DA</span></div>
    </div>`).join('');
  const money = (v: number) => `${v.toLocaleString('fr-FR')} DA`;
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>${L.invoice} #${d.sale.id}</title>
<style>${styles(fmt)}</style>
</head>
<body>
  <div class="head">
    <h1>👑 ${L.biz}</h1>
    ${fmt !== '58mm' ? '<div class="meta">Reine des Gâteaux</div>' : ''}
    <div class="meta">${L.invoiceNum}: #${d.sale.id}</div>
    <div class="meta">${L.date}: ${fmtDate(d.sale.date)}${d.sale.time ? ` • ${d.sale.time}` : ''}</div>
    <div class="meta">${L.client}: ${d.sale.customer_name}</div>
  </div>

  ${compact ? ticketItems : `
  <table>
    <thead><tr><th>${L.prod}</th><th>${L.qty}</th><th>${L.unitPrice}</th><th>${L.total}</th></tr></thead>
    <tbody>
      ${rows}
      <tr style="font-weight:800;background:#fdf5ef"><td colspan="3">${L.total}</td><td style="text-align:center">${money(d.sale.total)}</td></tr>
      <tr><td colspan="3">${L.paid}</td><td style="text-align:center">${money(d.sale.paid)}</td></tr>
      <tr><td colspan="3">${L.remaining}</td><td style="text-align:center">${money(d.sale.total - d.sale.paid)}</td></tr>
    </tbody>
  </table>`}

  ${compact ? `
  <div class="totals">
    <div class="totline grand"><span>${L.total}</span><span>${money(d.sale.total)}</span></div>
    <div class="totline"><span>${L.paid}</span><span>${money(d.sale.paid)}</span></div>
    <div class="totline"><span>${L.remaining}</span><span>${money(d.sale.total - d.sale.paid)}</span></div>
  </div>` : ''}

  ${d.sale.notes ? `<div class="meta" style="margin-top:8px">${L.notes}: ${d.sale.notes}</div>` : ''}
  <div class="footer">${L.thanks}</div>
  <div class="btnbar"><button onclick="window.print()">🖨 ${L.print}</button></div>
</body>
</html>`;
}

function openInvoice(fmt: InvoiceFormat, d: InvoiceData) {
  const win = window.open('', '_blank', 'width=420,height=680');
  if (!win) return;
  win.document.write(buildHtml(fmt, d));
  win.document.close();
}

export function InvoicePickerOverlay({ sale, items, onClose }: { sale: Sale; items: SaleItem[]; onClose: () => void }) {
  const { t } = useApp();
  const { products } = useData();
  const names: Record<number, string> = {};
  for (const p of products) names[p.id] = p.name_ar;
  const options: InvoiceFormat[] = ['58mm', '80mm', 'a4'];
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl p-5 w-full max-w-xs animate-fade-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-sm text-stone-800">{t('print')} — {t('format')}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-stone-100 text-stone-500"><X size={16} /></button>
        </div>
        <div className="space-y-2">
          {options.map((fmt) => (
            <button key={fmt} className="w-full btn-secondary" onClick={() => { onClose(); openInvoice(fmt, { sale, items, productNames: names }); }}>
              {fmt === 'a4' ? 'A4' : fmt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InvoiceButton({ sale, items }: { sale: Sale; items: SaleItem[] }) {
  const { t } = useApp();
  const { products } = useData();
  const [pickerOpen, setPickerOpen] = useState(false);

  const names: Record<number, string> = {};
  for (const p of products) names[p.id] = p.name_ar;

  const options: { fmt: InvoiceFormat; label: string }[] = [
    { fmt: '58mm', label: '58 mm' },
    { fmt: '80mm', label: '80 mm' },
    { fmt: 'a4', label: 'A4' },
  ];

  return (
    <>
      <button className="btn-secondary !py-1.5 !px-3 text-xs" onClick={() => setPickerOpen(true)}>
        <Printer size={14} />{t('print')}
      </button>
      {pickerOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setPickerOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl p-5 w-full max-w-xs animate-fade-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-stone-800">{t('print')} — {t('format')}</h3>
              <button onClick={() => setPickerOpen(false)} className="p-1 rounded-lg hover:bg-stone-100 text-stone-500"><X size={16} /></button>
            </div>
            <div className="space-y-2">
              {options.map((o) => (
                <button
                  key={o.fmt}
                  className="w-full btn-secondary justify-between"
                  onClick={() => { setPickerOpen(false); openInvoice(o.fmt, { sale, items, productNames: names }); }}
                >
                  <Printer size={15} />
                  <span>{o.label}</span>
                  <span />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
