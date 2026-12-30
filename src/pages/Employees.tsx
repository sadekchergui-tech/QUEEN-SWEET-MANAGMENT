import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, BadgeDollarSign, Clock, UserCheck, CalendarCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, deleteRow, insertRow, query, selectWhere, byDateDesc } from '@/lib/db';
import { money, today, fmtDate } from '@/lib/format';
import { Modal } from '@/components/Modal';
import { PageHeader, Empty } from '@/components/ui';
import type { Employee, EmployeeOvertime, EmployeePayment, EmployeeAttendance } from '@/lib/types';

interface AttendanceEntry extends EmployeeAttendance {
  workerName: string;
}

interface EmployeeRow extends Employee {
  payments: EmployeePayment[];
  overtime: EmployeeOvertime[];
  attendanceDays: number;
  paidTotal: number;
  overtimeTotal: number;
  monthlyWage: number;
  grandTotal: number;
}

export function Employees() {
  const { t, toast } = useApp();
  const { refresh } = useData();
  const [list, setList] = useState<EmployeeRow[]>([]);
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [payFor, setPayFor] = useState<EmployeeRow | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');
  const [otFor, setOtFor] = useState<EmployeeRow | null>(null);
  const [otModalOpen, setOtModalOpen] = useState(false);
  const [otForm, setOtForm] = useState({ date: today(), boxes: '', rate: '', note: '' });
  const [attModalOpen, setAttModalOpen] = useState(false);
  const [attForm, setAttForm] = useState({ employee_id: '', date: today(), note: '' });
  const [attendance, setAttendance] = useState<AttendanceEntry[]>([]);
  const [form, setForm] = useState({ name: '', role: '', phone: '', salary: '', hired_date: today(), active: true });

  const load = async () => {
    const emps = await query<Employee>('employees');
    const payments = await query<EmployeePayment>('employee_payments');
    const overtime = await query<EmployeeOvertime>('employee_overtime');
    const att = await query<EmployeeAttendance>('employee_attendance');
    setAttendance(att.sort(byDateDesc).map((a) => ({ ...a, workerName: emps.find((w) => w.id === a.employee_id)?.name ?? '—' })));
    const monthPrefix = today().slice(0, 7);
    const rows: EmployeeRow[] = emps.map((e) => {
      const pms = payments.filter((p) => p.employee_id === e.id);
      const ots = overtime.filter((o) => o.employee_id === e.id);
      const monthDays = new Set(att.filter((a) => a.employee_id === e.id && a.date.startsWith(monthPrefix)).map((a) => a.date)).size;
      const paidTotal = pms.reduce((s, p) => s + p.amount, 0);
      const overtimeTotal = ots.reduce((s, o) => s + o.amount, 0);
      const monthlyWage = monthDays * e.salary;
      return {
        ...e, payments: pms, overtime: ots, attendanceDays: monthDays,
        paidTotal, overtimeTotal, monthlyWage, grandTotal: monthlyWage + overtimeTotal,
      };
    });
    rows.sort((a, b) => a.name.localeCompare(b.name));
    setList(rows);
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', role: '', phone: '', salary: '', hired_date: today(), active: true });
    setEmpModalOpen(true);
  };
  const openEdit = (e: EmployeeRow) => {
    setEditing(e);
    setForm({ name: e.name, role: e.role, phone: e.phone, salary: String(e.salary), hired_date: e.hired_date, active: e.active });
    setEmpModalOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return;
    const values = { name: form.name.trim(), role: form.role, phone: form.phone, salary: Number(form.salary) || 0, hired_date: form.hired_date, active: form.active };
    if (editing) {
      await updateRow('employees', editing.id, values);
    } else {
      await insertRow('employees', values);
    }
    await load();
    setEmpModalOpen(false);
  };

  const remove = async (e: EmployeeRow) => {
    if (!window.confirm(t('confirmDelete'))) return;
    await deleteRow('employees', e.id);
    await load();
  };

  const pay = async () => {
    if (!payFor) return;
    const amount = Number(payAmount) || 0;
    if (amount <= 0) return;
    await insertRow('employee_payments', { employee_id: payFor.id, amount, date: today(), note: payNote.trim() });
    await insertRow('treasury', { type: 'out', source: 'salary', amount, date: today(), description: `${t('salaryTx')} — ${payFor.name}${payNote ? ` (${payNote})` : ''}` });
    await refresh('treasury');
    await load();
    setPayFor(null);
    setPayAmount(''); setPayNote('');
  };

  const openOvertime = (e: EmployeeRow) => {
    setOtFor(e);
    setOtForm({ date: today(), boxes: '', rate: '', note: '' });
    setOtModalOpen(true);
  };

  const saveOvertime = async () => {
    if (!otFor) return;
    const boxes = Number(otForm.boxes) || 0;
    const rate = Number(otForm.rate) || 0;
    if (boxes <= 0 || rate <= 0) return;
    await insertRow('employee_overtime', {
      employee_id: otFor.id, date: otForm.date,
      hours: 0, boxes, rate, amount: Math.round(boxes * rate * 100) / 100, note: otForm.note.trim(),
    });
    await load();
    setOtModalOpen(false);
    toast(t('save') + ' ✓');
  };

  const removeOvertime = async (o: EmployeeOvertime) => {
    if (!window.confirm(t('confirmDelete'))) return;
    await deleteRow('employee_overtime', o.id);
    await load();
  };

  const openAttendance = () => {
    setAttForm({ employee_id: '', date: today(), note: '' });
    setAttModalOpen(true);
  };

  const saveAttendance = async () => {
    const wid = Number(attForm.employee_id);
    if (!wid) return;
    await insertRow('employee_attendance', { employee_id: wid, date: attForm.date, source: 'manual', note: attForm.note.trim() });
    await load();
    setAttModalOpen(false);
    toast(t('save') + ' ✓');
  };

  const removeAttendance = async (a: AttendanceEntry) => {
    if (!window.confirm(t('confirmDelete'))) return;
    await deleteRow('employee_attendance', a.id);
    await load();
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('employees')} action={
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={openAttendance} disabled={list.length === 0}>
            <UserCheck size={16} />{t('addAttendance')}
          </button>
          <button className="btn-primary" onClick={openAdd}><Plus size={16} />{t('add')}</button>
        </div>
      } />

      {list.length === 0 ? <Empty /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((e) => (
            <div key={e.id} className={`card p-4 ${!e.active ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-stone-800 text-sm">{e.name}</div>
                  <div className="text-xs text-stone-400 font-semibold">{e.role}</div>
                </div>
                <span className={`badge ${e.active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                  {e.active ? t('active') : t('inactive')}
                </span>
              </div>

              <div className="mt-3 bg-stone-50 rounded-xl p-3 space-y-1.5 text-xs font-bold">
                <div className="flex justify-between">
                  <span className="text-stone-500">{t('dailyWage')}</span>
                  <span className="text-stone-800">{money(e.salary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">{t('attendance')} ({t('thisMonth')})</span>
                  <span className="text-emerald-700">{e.attendanceDays} × {money(e.salary)} = {money(e.monthlyWage)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">{t('overtime')} ({e.overtime.reduce((s, o) => s + o.boxes, 0)} {t('boxes')})</span>
                  <span className="text-sky-700">{money(e.overtimeTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-stone-200 pt-1.5">
                  <span className="text-stone-600">{t('totalEarned')}</span>
                  <span className="text-brand-800">{money(e.grandTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">{t('paidTotal')}</span>
                  <span className="text-emerald-700">{money(e.paidTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">{t('remainingSalary')}</span>
                  <span className={e.grandTotal - e.paidTotal > 0 ? 'text-red-700' : 'text-emerald-700'}>
                    {money(e.grandTotal - e.paidTotal)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 mt-3 pt-3 border-t border-stone-100">
                <button className="btn-gold !py-1.5 !px-3 text-xs flex-1" onClick={() => { setPayFor(e); setPayAmount(String(Math.max(0, e.grandTotal - e.paidTotal))); setPayNote(''); }}>
                  <BadgeDollarSign size={14} />{t('paySalary')}
                </button>
                <button onClick={() => openOvertime(e)} className="btn-secondary !py-1.5 !px-3 text-xs" title={t('addOvertime')}><Clock size={14} /></button>
                <button onClick={() => openEdit(e)} className="btn-secondary !py-1.5 !px-3 text-xs"><Pencil size={14} /></button>
                <button onClick={() => remove(e)} className="btn-danger !py-1.5 !px-3 text-xs"><Trash2 size={14} /></button>
              </div>

              {e.overtime.length > 0 && (
                <div className="mt-2 pt-2 border-t border-stone-100">
                  <p className="text-[11px] font-bold text-stone-400 mb-1">{t('overtimeHistory')}</p>
                  <div className="space-y-0.5 max-h-28 overflow-y-auto">
                    {e.overtime.sort((a, b) => bDateCompare(a.date, b.date)).slice(0, 6).map((o) => (
                      <div key={o.id} className="flex justify-between items-center text-[11px] font-semibold text-stone-500">
                        <span>{fmtDate(o.date)} · {o.boxes} {t('boxes')}</span>
                        <span className="flex items-center gap-2">
                          <span className="text-sky-700">{money(o.amount)}</span>
                          <button onClick={() => removeOvertime(o)} className="text-red-400 hover:text-red-600"><Trash2 size={11} /></button>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {e.payments.length > 0 && (
                <div className="mt-2 pt-2 border-t border-stone-100">
                  <p className="text-[11px] font-bold text-stone-400 mb-1">{t('paymentsHistory')}</p>
                  <div className="space-y-0.5 max-h-24 overflow-y-auto">
                    {e.payments.sort((a, b) => bDateCompare(a.date, b.date)).slice(0, 4).map((p) => (
                      <div key={p.id} className="flex justify-between text-[11px] font-semibold text-stone-500">
                        <span>{fmtDate(p.date)}</span>
                        <span className="text-gold-600">{money(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <h2 className="text-sm font-bold text-stone-600 mt-6 mb-3 flex items-center gap-2">
        <CalendarCheck size={16} />{t('attendanceHistory')}
      </h2>
      {attendance.length === 0 ? <Empty /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-stone-500 border-b border-stone-200 bg-stone-50">
                <th className="text-start px-4 py-3 font-bold">{t('date')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('employees')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('attendance')}</th>
                <th className="text-start px-4 py-3 font-bold">{t('notes')}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((a) => (
                <tr key={a.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 text-stone-500">{fmtDate(a.date)}</td>
                  <td className="px-4 py-3 font-bold text-stone-800">{a.workerName}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${a.source === 'production' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'}`}>
                      {a.source === 'production' ? t('autoAttendance') : t('manualAttendance')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-stone-500">{a.note || '—'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => removeAttendance(a)} className="p-2 rounded-lg text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={empModalOpen} title={editing ? t('edit') : t('add')} onClose={() => setEmpModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid sm:grid-cols-2 gap-3">
          <div><label className="label">{t('nameAr')}</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="label">{t('role')}</label><input className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></div>
          <div><label className="label">{t('phone')}</label><input className="input" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">{t('dailyWage')}</label><input className="input" type="number" step="0.01" min="0" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></div>
          <div><label className="label">{t('hiredDate')}</label><input className="input" type="date" value={form.hired_date} onChange={(e) => setForm({ ...form, hired_date: e.target.value })} /></div>
          <div><label className="label">{t('status')}</label>
            <select className="input" value={form.active ? '1' : '0'} onChange={(e) => setForm({ ...form, active: e.target.value === '1' })}>
              <option value="1">{t('active')}</option>
              <option value="0">{t('inactive')}</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex gap-2 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setEmpModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!payFor} title={t('paySalary')} onClose={() => setPayFor(null)}>
        <form onSubmit={(e) => { e.preventDefault(); pay(); }} className="space-y-3">
          <p className="text-sm font-bold text-stone-700">{payFor?.name}</p>
          <div className="bg-stone-50 rounded-xl p-3 text-xs font-bold space-y-1">
            <div className="flex justify-between"><span className="text-stone-500">{t('dailyWage')} + {t('overtime')}</span><span className="text-brand-800">{money((payFor?.salary ?? 0) + (payFor?.overtimeTotal ?? 0))}</span></div>
            <div className="flex justify-between"><span className="text-stone-500">{t('paidTotal')}</span><span className="text-emerald-700">{money(payFor?.paidTotal ?? 0)}</span></div>
          </div>
          <div><label className="label">{t('paid')}</label><input className="input" type="number" step="0.01" min="0" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} /></div>
          <div><label className="label">{t('notes')} ({t('optional')})</label><input className="input" value={payNote} onChange={(e) => setPayNote(e.target.value)} /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setPayFor(null)}>{t('cancel')}</button>
            <button type="submit" className="btn-gold">{t('save')}</button>
          </div>
        </form>
      </Modal>

      <Modal open={otModalOpen} title={`${t('addOvertime')} — ${otFor?.name ?? ''}`} onClose={() => setOtModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); saveOvertime(); }} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">{t('date')}</label><input className="input" type="date" value={otForm.date} onChange={(e) => setOtForm({ ...otForm, date: e.target.value })} /></div>
            <div><label className="label">{t('boxes')}</label><input className="input" type="number" step="1" min="0" value={otForm.boxes} onChange={(e) => setOtForm({ ...otForm, boxes: e.target.value })} /></div>
          </div>
          <div><label className="label">{t('hourlyRate')}</label><input className="input" type="number" step="0.01" min="0" value={otForm.rate} onChange={(e) => setOtForm({ ...otForm, rate: e.target.value })} /></div>
          <div className="bg-stone-50 rounded-xl p-3 flex justify-between items-center">
            <span className="text-xs font-bold text-stone-500">{t('overtimeAmount')}</span>
            <span className="font-extrabold text-sky-700">{money((Number(otForm.boxes) || 0) * (Number(otForm.rate) || 0))}</span>
          </div>
          <div><label className="label">{t('notes')} ({t('optional')})</label><input className="input" value={otForm.note} onChange={(e) => setOtForm({ ...otForm, note: e.target.value })} /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setOtModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>
      <Modal open={attModalOpen} title={t('addAttendance')} onClose={() => setAttModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); saveAttendance(); }} className="space-y-3">
          <div>
            <label className="label">{t('employees')}</label>
            <select className="input" value={attForm.employee_id} onChange={(e) => setAttForm({ ...attForm, employee_id: e.target.value })}>
              {list.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div><label className="label">{t('date')}</label><input className="input" type="date" value={attForm.date} onChange={(e) => setAttForm({ ...attForm, date: e.target.value })} /></div>
          <div><label className="label">{t('notes')} ({t('optional')})</label><input className="input" value={attForm.note} onChange={(e) => setAttForm({ ...attForm, note: e.target.value })} /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn-secondary" onClick={() => setAttModalOpen(false)}>{t('cancel')}</button>
            <button type="submit" className="btn-primary">{t('save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function bDateCompare(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? 1 : -1;
}
