import type { ReactNode } from 'react';
import { useApp } from '@/context/AppContext';

interface PageHeaderProps {
  title: string;
  action?: ReactNode;
}

export function PageHeader({ title, action }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3 mb-5">
      <h1 className="text-xl md:text-2xl font-extrabold text-stone-800">{title}</h1>
      {action}
    </div>
  );
}

export function Empty({ label }: { label?: string }) {
  const { t } = useApp();
  return (
    <div className="card p-10 text-center text-stone-400 text-sm font-semibold">
      {label ?? t('noData')}
    </div>
  );
}

export function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useApp();
  return (
    <input
      className="input"
      placeholder={t('search')}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
