import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  LayoutGrid,
  Plus,
  Search,
  Table2,
  Trash2,
} from 'lucide-react';
import { PAYMENT_METHODS } from '../data/defaults';
import type { CategoryConfig, CurrencyCode, Transaction, TransactionType } from '../types/finance';
import { formatMoney, formatMonthLabel, getMonthKey } from '../utils/format';

interface SheetTabProps {
  transactions: Transaction[];
  categories: CategoryConfig[];
  currency: CurrencyCode;
  monthKey: string;
  initialCategoryFilter?: string;
  onAddBlankRow: () => void;
  onUpdateRow: (id: string, patch: Partial<Transaction>) => void;
  onDuplicateRow: (tx: Transaction) => void;
  onDeleteRow: (id: string) => void;
  onExportXlsx: () => void;
}

export const SheetTab: React.FC<SheetTabProps> = ({
  transactions,
  categories,
  currency,
  monthKey,
  initialCategoryFilter = 'ALL',
  onAddBlankRow,
  onUpdateRow,
  onDuplicateRow,
  onDeleteRow,
  onExportXlsx,
}) => {
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategoryFilter);
  const [query, setQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'cards'>('grid');

  React.useEffect(() => {
    setCategoryFilter(initialCategoryFilter);
  }, [initialCategoryFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions
      .filter((t) => (scope === 'month' ? getMonthKey(t.date) === monthKey : true))
      .filter((t) => (typeFilter === 'all' ? true : t.type === typeFilter))
      .filter((t) => (categoryFilter === 'ALL' ? true : t.category === categoryFilter))
      .filter((t) => {
        if (!q) return true;
        return (
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.note.toLowerCase().includes(q) ||
          t.paymentMethod.toLowerCase().includes(q) ||
          String(t.amount).includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, scope, monthKey, typeFilter, categoryFilter, query]);

  const totals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const t of filtered) {
      if (t.type === 'income') income += t.amount;
      else expenses += t.amount;
    }
    const usagePct = income > 0 ? (expenses / income) * 100 : 0;
    return { income, expenses, net: income - expenses, usagePct };
  }, [filtered]);

  const incomeByMonth = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of transactions) {
      if (t.type === 'income') {
        const mk = getMonthKey(t.date);
        map.set(mk, (map.get(mk) ?? 0) + t.amount);
      }
    }
    return map;
  }, [transactions]);

  const uniqueCategoryNames = useMemo(() => {
    const set = new Set<string>(categories.map((c) => c.name));
    transactions.forEach((t) => set.add(t.category));
    return Array.from(set);
  }, [categories, transactions]);

  return (
    <div className="space-y-4">
      {/* Excel Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Table2 className="w-4 h-4 text-emerald-600" />
              Excel-Style Money Sheet
            </h2>
            <p className="text-xs text-slate-500">
              Tap any cell to edit directly—auto-saves locally as you type.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAddBlankRow}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Row
            </button>
            <button
              type="button"
              onClick={onExportXlsx}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              .xlsx
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search item, category, amount, note..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as 'month' | 'all')}
            className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="month">{formatMonthLabel(monthKey)} Only</option>
            <option value="all">All Months ({transactions.length})</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
            className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Types</option>
            <option value="expense">Expenses Only</option>
            <option value="income">Income Only</option>
          </select>

          <div className="flex items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="ALL">All Categories</option>
              {uniqueCategoryNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'grid' ? 'cards' : 'grid'))}
              title={viewMode === 'grid' ? 'Switch to Card view' : 'Switch to Excel Grid view'}
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 shrink-0"
            >
              {viewMode === 'grid' ? (
                <LayoutGrid className="w-4 h-4" />
              ) : (
                <Table2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Excel Formula / SUM Bar */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs tabular-nums">
          <span className="text-slate-400 font-mono">
            fx SUM({filtered.length} rows)
          </span>
          <span>
            Income: <strong className="text-emerald-400">{formatMoney(totals.income, currency)}</strong>
          </span>
          <span>
            Expense: <strong className="text-rose-400">{formatMoney(totals.expenses, currency)}</strong>
          </span>
          {totals.income > 0 && (
            <span>
              Usage: <strong className="text-amber-300">{totals.usagePct.toFixed(1)}%</strong>
            </span>
          )}
          <span>
            Net:{' '}
            <strong className={totals.net >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
              {formatMoney(totals.net, currency)}
            </strong>
          </span>
        </div>
      </div>

      {/* Sheet Body */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-600">No rows match this filter.</p>
          <button
            type="button"
            onClick={onAddBlankRow}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Insert New Row
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full border-collapse text-xs sm:text-sm min-w-[820px]">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-2 text-center font-semibold border-r border-slate-200 w-10">
                    #
                  </th>
                  <th className="py-2.5 px-2.5 text-left font-semibold border-r border-slate-200 w-32">
                    Date
                  </th>
                  <th className="py-2.5 px-2 text-left font-semibold border-r border-slate-200 w-24">
                    Type
                  </th>
                  <th className="py-2.5 px-2.5 text-left font-semibold border-r border-slate-200 w-40">
                    Category
                  </th>
                  <th className="py-2.5 px-2.5 text-left font-semibold border-r border-slate-200 min-w-[160px]">
                    Description
                  </th>
                  <th className="py-2.5 px-2.5 text-right font-semibold border-r border-slate-200 w-32">
                    Amount
                  </th>
                  <th className="py-2.5 px-2 text-right font-semibold border-r border-slate-200 w-24">
                    % Income
                  </th>
                  <th className="py-2.5 px-2.5 text-left font-semibold border-r border-slate-200 w-36">
                    Payment
                  </th>
                  <th className="py-2.5 px-2 text-center font-semibold border-r border-slate-200 w-14">
                    Recur
                  </th>
                  <th className="py-2.5 px-2.5 text-left font-semibold border-r border-slate-200 min-w-[120px]">
                    Note
                  </th>
                  <th className="py-2.5 px-2 text-center font-semibold w-20">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((row, idx) => {
                  const rowCatOptions = categories.filter((c) => c.type === row.type);
                  const monthInc = incomeByMonth.get(getMonthKey(row.date)) ?? 0;
                  const rowPct =
                    row.type === 'expense' && monthInc > 0
                      ? `${((row.amount / monthInc) * 100).toFixed(1)}%`
                      : '-';
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-emerald-50/30 odd:bg-white even:bg-slate-50/40 group"
                    >
                      <td className="px-2 py-1.5 text-center text-slate-400 font-mono text-[11px] border-r border-slate-200 select-none">
                        {idx + 1}
                      </td>
                      <td className="p-0 border-r border-slate-200">
                        <input
                          type="date"
                          value={row.date}
                          onChange={(e) => onUpdateRow(row.id, { date: e.target.value })}
                          className="w-full px-2 py-2 bg-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500 text-xs tabular-nums"
                        />
                      </td>
                      <td className="p-0 border-r border-slate-200">
                        <select
                          value={row.type}
                          onChange={(e) => {
                            const nextType = e.target.value as TransactionType;
                            const firstCat = categories.find((c) => c.type === nextType)?.name;
                            onUpdateRow(row.id, {
                              type: nextType,
                              category: firstCat ?? row.category,
                            });
                          }}
                          className={`w-full px-2 py-2 bg-transparent font-semibold text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500 ${
                            row.type === 'income' ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          <option value="expense">Expense</option>
                          <option value="income">Income</option>
                        </select>
                      </td>
                      <td className="p-0 border-r border-slate-200">
                        <select
                          value={row.category}
                          onChange={(e) => onUpdateRow(row.id, { category: e.target.value })}
                          className="w-full px-2 py-2 bg-transparent text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                        >
                          {!rowCatOptions.some((c) => c.name === row.category) && (
                            <option value={row.category}>{row.category}</option>
                          )}
                          {rowCatOptions.map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-0 border-r border-slate-200">
                        <input
                          type="text"
                          value={row.description}
                          onChange={(e) => onUpdateRow(row.id, { description: e.target.value })}
                          className="w-full px-2.5 py-2 bg-transparent text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                        />
                      </td>
                      <td className="p-0 border-r border-slate-200">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={row.amount}
                          onChange={(e) =>
                            onUpdateRow(row.id, {
                              amount: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className={`w-full px-2.5 py-2 text-right font-semibold tabular-nums bg-transparent text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500 ${
                            row.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                        />
                      </td>
                      <td className="px-2 py-2 text-right text-xs tabular-nums text-slate-500 border-r border-slate-200 select-none">
                        {rowPct}
                      </td>
                      <td className="p-0 border-r border-slate-200">
                        <select
                          value={row.paymentMethod}
                          onChange={(e) => onUpdateRow(row.id, { paymentMethod: e.target.value })}
                          className="w-full px-2 py-2 bg-transparent text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                        >
                          {!PAYMENT_METHODS.includes(row.paymentMethod) && (
                            <option value={row.paymentMethod}>{row.paymentMethod}</option>
                          )}
                          {PAYMENT_METHODS.map((pm) => (
                            <option key={pm} value={pm}>
                              {pm}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-2 text-center border-r border-slate-200">
                        <input
                          type="checkbox"
                          checked={row.recurring}
                          onChange={(e) => onUpdateRow(row.id, { recurring: e.target.checked })}
                          className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                          aria-label="Recurring monthly"
                        />
                      </td>
                      <td className="p-0 border-r border-slate-200">
                        <input
                          type="text"
                          value={row.note}
                          placeholder="-"
                          onChange={(e) => onUpdateRow(row.id, { note: e.target.value })}
                          className="w-full px-2.5 py-2 bg-transparent text-xs text-slate-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onDuplicateRow(row)}
                            title="Duplicate row"
                            className="p-1.5 rounded hover:bg-slate-200 text-slate-500 hover:text-slate-800"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRow(row.id)}
                            title="Delete row"
                            className="p-1.5 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((row) => (
            <div
              key={row.id}
              className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    value={row.description}
                    onChange={(e) => onUpdateRow(row.id, { description: e.target.value })}
                    className="w-full font-semibold text-sm text-slate-900 bg-transparent focus:outline-none focus:underline"
                  />
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                    <span>{row.date}</span>
                    <span>·</span>
                    <span>{row.category}</span>
                    <span>·</span>
                    <span>{row.paymentMethod}</span>
                    {row.recurring && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium text-[10px]">
                        Recurring
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`font-bold text-sm tabular-nums ${
                      row.type === 'income' ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {row.type === 'income' ? '+' : '-'}
                    {formatMoney(row.amount, currency)}
                  </div>
                  <div className="flex justify-end gap-1 mt-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateRow(row)}
                      className="p-1 text-slate-400 hover:text-slate-700"
                      title="Duplicate"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRow(row.id)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

