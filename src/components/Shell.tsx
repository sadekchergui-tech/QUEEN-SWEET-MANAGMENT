import { useState } from 'react';
import {
  LayoutDashboard, Cookie, BookOpen, Wheat, ShoppingCart, Factory, Package,
  Receipt, Users, UserCog, Wallet, BarChart3, Settings, Menu, X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { money } from '@/lib/format';

export type PageKey =
  | 'dashboard' | 'products' | 'recipes' | 'materials' | 'purchases' | 'production'
  | 'stock' | 'sales' | 'customers' | 'employees' | 'treasury' | 'reports' | 'settings';

const NAV: { key: PageKey; icon: typeof Cookie }[] = [
  { key: 'dashboard', icon: LayoutDashboard },
  { key: 'products', icon: Cookie },
  { key: 'recipes', icon: BookOpen },
  { key: 'materials', icon: Wheat },
  { key: 'purchases', icon: ShoppingCart },
  { key: 'production', icon: Factory },
  { key: 'stock', icon: Package },
  { key: 'sales', icon: Receipt },
  { key: 'customers', icon: Users },
  { key: 'employees', icon: UserCog },
  { key: 'treasury', icon: Wallet },
  { key: 'reports', icon: BarChart3 },
  { key: 'settings', icon: Settings },
];

export function Shell({ page, setPage, children }: { page: PageKey; setPage: (p: PageKey) => void; children: React.ReactNode }) {
  const { t } = useApp();
  const { materials, products, customers, treasury } = useData();
  const [menuOpen, setMenuOpen] = useState(false);

  const lowMaterials = materials.filter((m) => m.min_stock > 0 && m.qty <= m.min_stock).length;
  const lowProducts = products.filter((p) => p.min_stock > 0 && p.qty <= p.min_stock).length;
  const debts = customers.reduce((s, c) => s + c.balance, 0);
  const balance = treasury.reduce((s, tx) => s + (tx.type === 'in' ? tx.amount : -tx.amount), 0);

  const badgeFor = (key: PageKey): number | null => {
    if (key === 'materials') return lowMaterials || null;
    if (key === 'stock') return lowProducts || null;
    if (key === 'customers') return debts > 0 ? -1 : null;
    return null;
  };

  const go = (key: PageKey) => {
    setPage(key);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Top bar (mobile) */}
      <header className="md:hidden sticky top-0 z-40 bg-brand-900 text-white flex items-center justify-between px-4 py-3 shadow">
        <div className="flex items-center gap-2">
          <span className="text-lg">👑</span>
          <span className="font-extrabold">{t('appName')}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-gold-400">{money(balance)}</span>
          <button onClick={() => setMenuOpen(true)} className="p-1"><Menu size={22} /></button>
        </div>
      </header>

      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-brand-900 text-white sticky top-0 h-screen overflow-y-auto">
        <div className="px-5 py-6 flex items-center gap-3 border-b border-white/10">
          <span className="text-2xl">👑</span>
          <div>
            <div className="font-extrabold leading-tight">{t('appName')}</div>
            <div className="text-[11px] text-gold-400 font-semibold">Reine des Gâteaux</div>
          </div>
        </div>
        <nav className="flex-1 py-3 px-2 space-y-0.5">
          {NAV.map(({ key, icon: Icon }) => {
            const badge = badgeFor(key);
            return (
              <button
                key={key}
                onClick={() => go(key)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  page === key ? 'bg-white text-brand-900' : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <Icon size={18} />
                <span className="flex-1 text-start">{t(key)}</span>
                {badge !== null && badge > 0 && (
                  <span className="bg-red-500 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5">{badge}</span>
                )}
                {badge === -1 && <span className="w-2 h-2 rounded-full bg-red-500" />}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 end-0 w-72 bg-brand-900 text-white flex flex-col animate-fade-up">
            <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="text-xl">👑</span>
                <span className="font-extrabold">{t('appName')}</span>
              </div>
              <button onClick={() => setMenuOpen(false)} className="p-1"><X size={20} /></button>
            </div>
            <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
              {NAV.map(({ key, icon: Icon }) => {
                const badge = badgeFor(key);
                return (
                  <button
                    key={key}
                    onClick={() => go(key)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${
                      page === key ? 'bg-white text-brand-900' : 'text-white/85'
                    }`}
                  >
                    <Icon size={18} />
                    <span className="flex-1 text-start">{t(key)}</span>
                    {badge !== null && badge > 0 && (
                      <span className="bg-red-500 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5">{badge}</span>
                    )}
                    {badge === -1 && <span className="w-2 h-2 rounded-full bg-red-500" />}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 px-4 py-5 md:px-8 md:py-8 pb-24 md:pb-8">{children}</main>

      {/* Bottom nav (mobile) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200 flex justify-around px-1 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        {NAV.slice(0, 5).map(({ key, icon: Icon }) => (
          <button
            key={key}
            onClick={() => go(key)}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold ${
              page === key ? 'text-brand-800' : 'text-stone-400'
            }`}
          >
            <Icon size={20} />
            <span className="truncate max-w-14">{t(key)}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
