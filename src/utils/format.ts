import type { CurrencyCode } from '../types/finance';

const CURRENCY_META: Record<CurrencyCode, { symbol: string; decimals: number; label: string }> = {
  TWD: { symbol: 'NT$', decimals: 0, label: 'NTD (NT$)' },
  USD: { symbol: '$', decimals: 2, label: 'USD ($)' },
  SGD: { symbol: 'S$', decimals: 2, label: 'SGD (S$)' },
  MYR: { symbol: 'RM', decimals: 2, label: 'MYR (RM)' },
};

export function getCurrencyMeta(code: CurrencyCode = 'TWD') {
  return CURRENCY_META[code] ?? CURRENCY_META.TWD;
}

export function formatMoney(amount: number, code: CurrencyCode = 'TWD', compact = false): string {
  const meta = getCurrencyMeta(code);
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (compact && abs >= 10000) {
    const formatted =
      abs >= 1000000
        ? `${(abs / 1000000).toFixed(1)}M`
        : `${(abs / 1000).toFixed(abs >= 100000 ? 0 : 1)}k`;
    return `${sign}${meta.symbol}${formatted}`;
  }

  const num = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(abs);

  return `${sign}${meta.symbol}${num}`;
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '0%';
  return `${Math.round(value)}%`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

