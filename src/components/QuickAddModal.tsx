import React, { useState } from 'react';
import { X, Plus, Repeat } from 'lucide-react';
import { PAYMENT_METHODS } from '../data/defaults';
import type { CategoryConfig, CurrencyCode, Transaction, TransactionType } from '../types/finance';
import { getCurrencyMeta } from '../utils/format';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (tx: Omit<Transaction, 'id'>) => void;
  categories: CategoryConfig[];
  currency: CurrencyCode;
  defaultMonthKey: string;
}

const NTD_CHIPS = [100, 300, 500, 1000, 3000, 10000];

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  categories,
  currency,
  defaultMonthKey,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const initialDate = today.startsWith(defaultMonthKey) ? today : `${defaultMonthKey}-15`;

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<string>('Food & Groceries');
  const [description, setDescription] = useState<string>('');
  const [date, setDate] = useState<string>(initialDate);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[1]);
  const [recurring, setRecurring] = useState<boolean>(false);
  const [note, setNote] = useState<string>('');

  if (!isOpen) return null;

  const filteredCategories = categories.filter((c) => c.type === type);
  const meta = getCurrencyMeta(currency);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const firstCat = categories.find((c) => c.type === nextType);
    if (firstCat) setCategory(firstCat.name);
  };

  const handleChip = (delta: number) => {
    const current = Number(amount) || 0;
    setAmount(String(current + delta));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    onAdd({
      date,
      type,
      category: category || (type === 'income' ? 'Salary' : 'Misc / Family'),
      description: description.trim() || category,
      amount: numeric,
      paymentMethod,
      recurring,
      note: note.trim(),
    });

    setAmount('');
    setDescription('');
    setNote('');
    setRecurring(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Log Entry (Sheet Row)</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`py-2.5 text-sm font-semibold rounded-lg transition ${
                type === 'expense'
                  ? 'bg-white text-rose-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expense (-)
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`py-2.5 text-sm font-semibold rounded-lg transition ${
                type === 'income'
                  ? 'bg-white text-emerald-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Income (+)
            </button>
          </div>

          {/* Amount Input + Quick Chips */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Amount ({meta.label})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">
                {meta.symbol}
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="1"
                required
                autoFocus
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-14 pr-4 py-3 text-2xl font-bold tabular-nums rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {NTD_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleChip(chip)}
                  className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 rounded-lg border border-slate-200 transition tabular-nums"
                >
                  +{chip.toLocaleString()}
                </button>
              ))}
              {amount && (
                <button
                  type="button"
                  onClick={() => setAmount('')}
                  className="px-2.5 py-1 text-xs font-medium text-slate-400 hover:text-rose-600"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Category Pills */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Category</label>
            <div className="flex flex-wrap gap-1.5">
              {filteredCategories.map((c) => {
                const active = category === c.name;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.name)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                      active
                        ? type === 'income'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Item / Description
              </label>
              <input
                type="text"
                placeholder={type === 'income' ? 'e.g., Monthly Salary' : 'e.g., Lunch bento & tea'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Payment Method & Recurring */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              <Repeat className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-700 font-medium">Monthly Recurring</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Note (optional)
            </label>
            <input
              type="text"
              placeholder="Any memo for your Excel sheet..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Save to Sheet
          </button>
        </form>
      </div>
    </div>
  );
};

