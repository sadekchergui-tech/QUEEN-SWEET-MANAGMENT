import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { makeT } from '@/lib/i18n';
import type { Lang } from '@/lib/i18n';

interface AppCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: string) => string;
  toast: (msg: string) => void;
}

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('rg-lang') as Lang) || 'ar');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('rg-lang', l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (!toastMsg) return;
    const id = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(id);
  }, [toastMsg]);

  return (
    <Ctx.Provider value={{ lang, setLang, t: makeT(lang), toast: setToastMsg }}>
      {children}
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 flex justify-center z-[100] pointer-events-none px-4">
          <div className="animate-fade-up bg-stone-900 text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-lg max-w-md text-center">
            {toastMsg}
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useApp(): AppCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp outside provider');
  return ctx;
}
