import * as XLSX from 'xlsx';
import type { FinanceState, Transaction, TransactionType } from '../types/finance';
import { computeYearlyOverview } from './financeEngine';

export function exportWorkbookXlsx(state: FinanceState, year: number): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Transactions (Excel Ledger)
  const txRows = [...state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((t) => ({
      Date: t.date,
      Type: t.type === 'income' ? 'Income' : 'Expense',
      Category: t.category,
      Description: t.description,
      Amount: t.amount,
      PaymentMethod: t.paymentMethod,
      Recurring: t.recurring ? 'Yes' : 'No',
      Note: t.note,
    }));

  const wsTx = XLSX.utils.json_to_sheet(txRows);
  wsTx['!cols'] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 20 },
    { wch: 28 },
    { wch: 14 },
    { wch: 18 },
    { wch: 10 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transactions');

  // Sheet 2: Yearly Summary
  const yearly = computeYearlyOverview(state, year);
  const summaryRows = yearly.months.map((m) => ({
    Month: m.monthKey,
    Income: m.income,
    Expenses: m.expenses,
    Needs: m.needs,
    Wants: m.wants,
    NetSavings: m.netSavings,
    SavingsRatePct: Number(m.savingsRate.toFixed(1)),
    CumulativeSavings: m.cumulativeSavings,
  }));
  summaryRows.push({
    Month: `${year} TOTAL`,
    Income: yearly.ytdIncome,
    Expenses: yearly.ytdExpenses,
    Needs: yearly.months.reduce((s, m) => s + m.needs, 0),
    Wants: yearly.months.reduce((s, m) => s + m.wants, 0),
    NetSavings: yearly.ytdSavings,
    SavingsRatePct: Number(yearly.ytdSavingsRate.toFixed(1)),
    CumulativeSavings: yearly.ytdSavings,
  });
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Yearly Summary');

  // Sheet 3: Budgets & Goals
  const budgetRows = state.categories.map((c) => ({
    Category: c.name,
    Type: c.type,
    Bucket: c.bucket ?? 'income',
    MonthlyBudget: c.monthlyBudget,
  }));
  const wsBudgets = XLSX.utils.json_to_sheet(budgetRows);
  XLSX.utils.book_append_sheet(wb, wsBudgets, 'Budgets');

  const filename = `MoneySheet_${state.settings.currencyCode}_${year}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function exportTransactionsCsv(state: FinanceState): void {
  const headers = ['Date', 'Type', 'Category', 'Description', 'Amount', 'PaymentMethod', 'Recurring', 'Note'];
  const escape = (val: string | number | boolean) => {
    const s = String(val ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const lines = [
    headers.join(','),
    ...[...state.transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((t) =>
        [
          t.date,
          t.type === 'income' ? 'Income' : 'Expense',
          t.category,
          t.description,
          t.amount,
          t.paymentMethod,
          t.recurring ? 'Yes' : 'No',
          t.note,
        ]
          .map(escape)
          .join(',')
      ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MoneySheet_${state.settings.currencyCode}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function normalizeDate(raw: unknown): string {
  if (typeof raw === 'number' && raw > 25000 && raw < 80000) {
    // Excel serial date
    const utcDays = Math.floor(raw - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return d.toISOString().slice(0, 10);
  }
  const s = String(raw ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

export async function parseSpreadsheetFile(file: File): Promise<Transaction[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes('transaction')) ?? wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  if (!sheet) return [];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  const imported: Transaction[] = [];
  let idx = 1;

  for (const row of rows) {
    const keys = Object.keys(row);
    const findVal = (candidates: string[]) => {
      for (const k of keys) {
        const lower = k.toLowerCase().replace(/[^a-z]/g, '');
        if (candidates.includes(lower)) return row[k];
      }
      return undefined;
    };

    const rawAmount = findVal(['amount', 'amt', 'cost', 'price', 'total', 'value', 'ntd']);
    const numericAmount = Number(String(rawAmount ?? '').replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(numericAmount) || numericAmount === 0) continue;

    const rawType = String(findVal(['type', 'kind', 'flow']) ?? '').toLowerCase();
    const type: TransactionType =
      rawType.includes('inc') || (numericAmount > 0 && rawType === '' && String(findVal(['category']) ?? '').toLowerCase().includes('salary'))
        ? 'income'
        : rawType.includes('exp')
          ? 'expense'
          : numericAmount < 0
            ? 'expense'
            : 'expense';

    const date = normalizeDate(findVal(['date', 'day', 'time', 'month']));
    const category = String(findVal(['category', 'cat', 'group']) ?? (type === 'income' ? 'Salary' : 'Misc / Family')).trim() || 'Misc / Family';
    const description = String(findVal(['description', 'desc', 'item', 'title', 'name', 'merchant']) ?? category).trim();
    const paymentMethod = String(findVal(['paymentmethod', 'payment', 'method', 'account', 'card']) ?? 'Cash').trim() || 'Cash';
    const recRaw = String(findVal(['recurring', 'repeat', 'fixed']) ?? '').toLowerCase();
    const recurring = recRaw === 'yes' || recRaw === 'true' || recRaw === '1';
    const note = String(findVal(['note', 'notes', 'memo', 'remark']) ?? '').trim();

    imported.push({
      id: `imp-${Date.now()}-${idx++}`,
      date,
      type,
      category,
      description,
      amount: Math.abs(numericAmount),
      paymentMethod,
      recurring,
      note,
    });
  }

  return imported;
}

