import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';

const CODE_KEY = 'rg-access-code';

export function getAccessCode(): string {
  return localStorage.getItem(CODE_KEY) || '1234';
}

export function setAccessCode(code: string): void {
  localStorage.setItem(CODE_KEY, code);
}

export function isUnlocked(): boolean {
  return sessionStorage.getItem('rg-unlocked') === '1';
}

export function AccessGate({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useAppSafe();
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);

  const submit = () => {
    if (code === getAccessCode()) {
      sessionStorage.setItem('rg-unlocked', '1');
      onUnlock();
    } else {
      setError(true);
      setCode('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-100 px-4">
      <div className="card p-6 w-full max-w-sm">
        <div className="flex flex-col items-center gap-3 mb-5">
          <div className="rounded-2xl bg-brand-800 text-white p-4"><Lock size={28} /></div>
          <h1 className="font-extrabold text-stone-800">👑 {t('appName')}</h1>
          <p className="text-xs font-semibold text-stone-500 text-center">{t('accessCodeHint')}</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-3">
          <input
            className={`input text-center tracking-[0.5em] ${error ? 'border-red-400' : ''}`}
            type="password" inputMode="numeric" autoFocus
            placeholder="••••" maxLength={8} dir="ltr"
            value={code}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setError(false); }}
          />
          {error && <p className="text-xs font-bold text-red-600 text-center">{t('wrongCode')}</p>}
          <button type="submit" className="btn-primary w-full" disabled={code.length < 3}>{t('enter')}</button>
        </form>
      </div>
    </div>
  );
}

function useAppSafe() {
  // minimal label provider to avoid circular import with AppContext
  const lang = (localStorage.getItem('rg-lang') || 'ar') as 'ar' | 'fr';
  const labels: Record<string, { ar: string; fr: string }> = {
    appName: { ar: 'ملكة الحلويات', fr: 'Reine des Gâteaux' },
    accessCodeHint: { ar: 'أدخل رمز الدخول للمتابعة', fr: 'Entrez le code d\'accès' },
    wrongCode: { ar: 'رمز خاطئ، أعد المحاولة', fr: 'Code incorrect, réessayez' },
    enter: { ar: 'دخول', fr: 'Entrer' },
  };
  return { t: (k: string) => labels[k]?.[lang] ?? k };
}
