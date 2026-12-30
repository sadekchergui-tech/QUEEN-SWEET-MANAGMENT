import { useEffect, useRef, useState } from 'react';
import { Download, Upload, Trash2, Globe, Building2, Lock, ImageUp, Check } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { supabase, query, deleteAllRows, insertRows } from '@/lib/db';
import type { TableName } from '@/lib/db';
import { PageHeader } from '@/components/ui';
import { getAccessCode, setAccessCode } from '@/components/AccessGate';

const TABLES: TableName[] = [
  'products', 'materials', 'recipes', 'recipe_items', 'purchases',
  'production', 'production_items', 'customers', 'sales', 'sale_items',
  'employees', 'employee_payments', 'employee_overtime', 'employee_attendance', 'treasury',
  'truck_loads', 'truck_items', 'truck_sales',
];

const LOGO_KEY = 'rg-logo';

function readLogo(): string {
  return localStorage.getItem(LOGO_KEY) || '';
}

export function Settings() {
  const { t, lang, setLang, toast } = useApp();
  const { refresh } = useData();
  const [name, setName] = useState(localStorage.getItem('rg-business') || '');
  const [nameSaved, setNameSaved] = useState(false);
  const [logo, setLogo] = useState(readLogo());
  const [logoBusy, setLogoBusy] = useState(false);
  const [code, setCode] = useState('');
  const [codeSaved, setCodeSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.from('settings').select('value').eq('key', 'businessLogo').maybeSingle()
      .then(({ data }) => { if (data?.value && !readLogo()) setLogo(String(data.value)); });
  }, []);

  const exportBackup = async () => {
    try {
      setBusy(true);
      const data: Record<string, unknown[]> = {};
      for (const tb of TABLES) {
        data[tb] = await query<Record<string, unknown>>(tb);
      }
      data.settings = [{ businessName: name, lang, businessLogo: logo }];
      const blob = new Blob([JSON.stringify({ app: 'reine-gateaux', version: 2, exportedAt: new Date().toISOString(), data })], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reine-gateaux-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast(t('backupDone'));
    } catch {
      toast('⚠️ ' + t('exportBackup'));
    } finally {
      setBusy(false);
    }
  };

  const importBackup = async (file: File) => {
    try {
      setBusy(true);
      const text = await file.text();
      const parsed = JSON.parse(text);
      const data = parsed.data as Record<string, Record<string, unknown>[]>;
      if (!data) throw new Error('bad file');
      for (const tb of [...TABLES].reverse()) {
        await deleteAllRows(tb);
      }
      for (const tb of TABLES) {
        const rows = data[tb];
        if (!rows || rows.length === 0) continue;
        for (let i = 0; i < rows.length; i += 200) {
          await insertRows(tb, rows.slice(i, i + 200));
        }
      }
      await refresh(['products', 'materials', 'customers', 'employees', 'treasury', 'sales']);
      toast(t('importDone'));
    } catch {
      toast('⚠️ ' + t('importBackup'));
    } finally {
      setBusy(false);
    }
  };

  const resetData = async () => {
    if (!window.confirm(t('resetWarn'))) return;
    try {
      setBusy(true);
      for (const tb of [...TABLES].reverse()) {
        await deleteAllRows(tb);
      }
      await refresh(['products', 'materials', 'customers', 'employees', 'treasury', 'sales']);
      toast(t('save') + ' ✓');
    } finally {
      setBusy(false);
    }
  };

  const saveName = async () => {
    const v = name.trim();
    if (!v) return;
    localStorage.setItem('rg-business', v);
    await supabase.from('settings').upsert({ key: 'businessName', value: v });
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
    toast(t('save') + ' ✓');
  };

  const uploadLogo = async (file: File) => {
    try {
      setLogoBusy(true);
      const ext = file.name.split('.').pop() || 'png';
      const path = `branding/logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('product-images').upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      setLogo(data.publicUrl);
      localStorage.setItem(LOGO_KEY, data.publicUrl);
      await supabase.from('settings').upsert({ key: 'businessLogo', value: data.publicUrl });
      toast(t('save') + ' ✓');
    } catch {
      toast('⚠️ ' + t('uploadImage'));
    } finally {
      setLogoBusy(false);
    }
  };

  const saveCode = () => {
    if (code.length < 3) return;
    setAccessCode(code);
    setCode('');
    setCodeSaved(true);
    setTimeout(() => setCodeSaved(false), 2000);
    toast(t('save') + ' ✓');
  };

  const savedIcon = (shown: boolean) => shown
    ? <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600"><Check size={14} />{t('save')} ✓</span>
    : null;

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('settings')} />

      <div className="space-y-4 max-w-2xl">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Globe size={18} className="text-brand-800" />
            <h2 className="font-bold text-sm text-stone-800">{t('lang')}</h2>
          </div>
          <div className="flex gap-2">
            <button className={`btn flex-1 ${lang === 'ar' ? 'bg-brand-800 text-white' : 'bg-stone-100 text-stone-600 border border-stone-200'}`} onClick={() => setLang('ar')}>العربية</button>
            <button className={`btn flex-1 ${lang === 'fr' ? 'bg-brand-800 text-white' : 'bg-stone-100 text-stone-600 border border-stone-200'}`} onClick={() => setLang('fr')}>Français</button>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Building2 size={18} className="text-brand-800" />
            <h2 className="font-bold text-sm text-stone-800">{t('businessName')}</h2>
          </div>
          <div className="flex gap-2">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn-primary shrink-0" onClick={saveName} disabled={busy || !name.trim()}>{t('save')}</button>
          </div>
          <div className="mt-1.5 h-4">{savedIcon(nameSaved)}</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <ImageUp size={18} className="text-brand-800" />
            <h2 className="font-bold text-sm text-stone-800">{t('logo')}</h2>
          </div>
          <div className="flex items-center gap-3">
            {logo ? (
              <div className="relative shrink-0">
                <img src={logo} alt="" className="w-16 h-16 rounded-xl object-cover border border-stone-200" />
                <button
                  onClick={() => { setLogo(''); localStorage.removeItem(LOGO_KEY); supabase.from('settings').upsert({ key: 'businessLogo', value: '' }); }}
                  className="absolute -top-1.5 -end-1.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center shadow"
                >✕</button>
              </div>
            ) : (
              <div className="w-16 h-16 rounded-xl bg-brand-50 flex items-center justify-center text-2xl shrink-0">👑</div>
            )}
            <input
              ref={logoRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); e.target.value = ''; }}
            />
            <button className="btn-secondary flex-1" disabled={logoBusy} onClick={() => logoRef.current?.click()}>
              <Upload size={15} />{logoBusy ? t('uploading') : t('uploadImage')}
            </button>
          </div>
          <p className="text-[11px] text-stone-400 font-semibold mt-2">{t('logoHint')}</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Lock size={18} className="text-brand-800" />
            <h2 className="font-bold text-sm text-stone-800">{t('accessCodeTitle')}</h2>
          </div>
          <div className="flex gap-2">
            <input className="input" dir="ltr" type="password" inputMode="numeric" maxLength={8} placeholder="••••" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
            <button className="btn-primary shrink-0" onClick={saveCode} disabled={code.length < 3}>{t('save')}</button>
          </div>
          <div className="mt-1.5 h-4">{savedIcon(codeSaved)}</div>
        </div>

        <div className="card p-5">
          <h2 className="font-bold text-sm text-stone-800 mb-1">{t('exportBackup')}</h2>
          <p className="text-xs text-stone-500 font-semibold mb-3">{t('backupHint')}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={exportBackup} disabled={busy}><Download size={16} />{t('exportBackup')}</button>
            <label className="btn-secondary cursor-pointer">
              <Upload size={16} />{t('importBackup')}
              <input type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ''; }} />
            </label>
          </div>
        </div>

        <div className="card p-5 border-red-200">
          <h2 className="font-bold text-sm text-red-700 mb-3 flex items-center gap-2"><Trash2 size={16} />{t('resetData')}</h2>
          <button className="btn-danger" onClick={resetData} disabled={busy}>{t('resetData')}</button>
        </div>
      </div>
    </div>
  );
}
