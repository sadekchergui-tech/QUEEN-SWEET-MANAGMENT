export function money(n: number): string {
  const v = Math.round((n + Number.EPSILON) * 100) / 100;
  return `${v.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} DA`;
}

export function num(n: number): string {
  return (Math.round((n + Number.EPSILON) * 1000) / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function fmtDate(s: string): string {
  if (!s) return '';
  const d = new Date(s + 'T00:00:00');
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString('fr-FR', { year: 'numeric', month: '2-digit', day: '2-digit' });
}
