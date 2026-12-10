import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarRange,
  FileSpreadsheet,
  LayoutDashboard,
  Lightbulb,
  Plus,
  Table2,
} from 'lucide-react';
import { CoachTab } from './components/CoachTab';
import { DataTab } from './components/DataTab';
import { OverviewTab } from './components/OverviewTab';
import { QuickAddModal } from './components/QuickAddModal';
import { SheetTab } from './components/SheetTab';
import { YearlyTab } from './components/YearlyTab';
import { createEmptyState, PAYMENT_METHODS } from './data/defaults';
import type { AppSettings, FinanceState, SavingsGoal, Transaction } from './types/finance';
import { exportTransactionsCsv, exportWorkbookXlsx } from './utils/excel';
import { computeYearlyOverview, generateCoachPlan } from './utils/financeEngine';
import { getMonthKey } from './utils/format';
import { loadFinanceState, saveFinanceState } from './utils/storage';

type TabId = 'overview' | 'sheet' | 'yearly' | 'coach' | 'data';

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function App() {
  const [state, setState] = useState<FinanceState>(() => loadFinanceState());
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [monthKey, setMonthKey] = useState<string>(() => currentMonthKey());
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [sheetCategoryFilter, setSheetCategoryFilter] = useState<string>('ALL');
  const [quickAddOpen, setQuickAddOpen] = useState<boolean>(false);

  useEffect(() => {
    saveFinanceState(state);
  }, [state]);

  const yearlyOverview = useMemo(
    () => computeYearlyOverview(state, year),
    [state, year]
  );

  const coachRecommendations = useMemo(
    () => generateCoachPlan(state, monthKey, yearlyOverview),
    [state, monthKey, yearlyOverview]
  );

  const handleChangeMonth = (delta: number) => {
    const next = shiftMonthKey(monthKey, delta);
    setMonthKey(next);
    setYear(Number(next.slice(0, 4)));
  };

  const handleSelectMonth = (targetMonthKey: string) => {
    setMonthKey(targetMonthKey);
    setYear(Number(targetMonthKey.slice(0, 4)));
    setActiveTab('overview');
  };

  const handleSetMonthlySalary = (targetMonthKey: string, amount: number) => {
    setState((prev) => {
      const existingSalaryIdx = prev.transactions.findIndex(
        (t) =>
          getMonthKey(t.date) === targetMonthKey &&
          t.type === 'income' &&
          t.category === 'Salary'
      );

      if (amount <= 0) {
        if (existingSalaryIdx === -1) return prev;
        return {
          ...prev,
          transactions: prev.transactions.filter((_, idx) => idx !== existingSalaryIdx),
        };
      }

      if (existingSalaryIdx !== -1) {
        return {
          ...prev,
          transactions: prev.transactions.map((t, idx) =>
            idx === existingSalaryIdx ? { ...t, amount } : t
          ),
        };
      }

      const day = String(Math.min(28, Math.max(1, prev.settings.paydayDay))).padStart(2, '0');
      const created: Transaction = {
        id: `sal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: `${targetMonthKey}-${day}`,
        type: 'income',
        category: 'Salary',
        description: 'Monthly Salary',
        amount,
        paymentMethod: 'Debit / Bank',
        recurring: true,
        note: '',
      };

      return {
        ...prev,
        transactions: [created, ...prev.transactions],
      };
    });
  };

  const handleAddTransaction = (tx: Omit<Transaction, 'id'>) => {
    const created: Transaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => ({
      ...prev,
      transactions: [created, ...prev.transactions],
    }));
    const createdMonth = created.date.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(createdMonth)) {
      setMonthKey(createdMonth);
      setYear(Number(createdMonth.slice(0, 4)));
    }
  };

  const handleAddBlankRow = () => {
    const today = new Date().toISOString().slice(0, 10);
    const defaultDate = today.startsWith(monthKey) ? today : `${monthKey}-01`;
    const blank: Transaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: defaultDate,
      type: 'expense',
      category: 'Food & Groceries',
      description: 'New item',
      amount: 0,
      paymentMethod: PAYMENT_METHODS[0],
      recurring: false,
      note: '',
    };
    setState((prev) => ({
      ...prev,
      transactions: [blank, ...prev.transactions],
    }));
  };

  const handleUpdateRow = (id: string, patch: Partial<Transaction>) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const handleDuplicateRow = (tx: Transaction) => {
    const copy: Transaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: `${tx.description} (copy)`,
    };
    setState((prev) => ({
      ...prev,
      transactions: [copy, ...prev.transactions],
    }));
  };

  const handleDeleteRow = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  };

  const handleUpdateCategoryBudget = (categoryId: string, newBudget: number) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId ? { ...c, monthlyBudget: newBudget } : c
      ),
    }));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleUpdateGoals = (goals: SavingsGoal[]) => {
    setState((prev) => ({ ...prev, goals }));
  };

  const handleToggleActionStep = (stepId: string) => {
    setState((prev) => {
      const exists = prev.settings.completedActionIds.includes(stepId);
      const next = exists
        ? prev.settings.completedActionIds.filter((id) => id !== stepId)
        : [...prev.settings.completedActionIds, stepId];
      return {
        ...prev,
        settings: { ...prev.settings, completedActionIds: next },
      };
    });
  };

  const handleImportTransactions = (rows: Transaction[], mode: 'merge' | 'replace') => {
    setState((prev) => ({
      ...prev,
      transactions: mode === 'replace' ? rows : [...rows, ...prev.transactions],
    }));
  };

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'sheet', label: 'Sheet', icon: <Table2 className="w-4 h-4" /> },
    { id: 'yearly', label: 'Yearly', icon: <CalendarRange className="w-4 h-4" /> },
    { id: 'coach', label: 'Coach', icon: <Lightbulb className="w-4 h-4" /> },
    { id: 'data', label: 'Excel & Setup', icon: <FileSpreadsheet className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 md:pb-10">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center shadow-2xs shrink-0">
              NT$
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm sm:text-base text-slate-900 truncate">
                MoneySheet
              </div>
              <div className="text-[11px] text-emerald-700 font-medium truncate">
                Local Excel Workbook · Auto-Saved
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id !== 'sheet') setSheetCategoryFilter('ALL');
                    setActiveTab(item.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-emerald-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold shadow-sm transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6">
        {activeTab === 'overview' && (
          <OverviewTab
            state={state}
            monthKey={monthKey}
            onChangeMonth={handleChangeMonth}
            onSetMonthlySalary={handleSetMonthlySalary}
            onUpdateCategoryBudget={handleUpdateCategoryBudget}
            topRecommendation={coachRecommendations[0]}
            onOpenCoach={() => setActiveTab('coach')}
            onOpenSheetForCategory={(cat) => {
              setSheetCategoryFilter(cat);
              setActiveTab('sheet');
            }}
          />
        )}

        {activeTab === 'sheet' && (
          <SheetTab
            transactions={state.transactions}
            categories={state.categories}
            currency={state.settings.currencyCode}
            monthKey={monthKey}
            initialCategoryFilter={sheetCategoryFilter}
            onAddBlankRow={handleAddBlankRow}
            onUpdateRow={handleUpdateRow}
            onDuplicateRow={handleDuplicateRow}
            onDeleteRow={handleDeleteRow}
            onExportXlsx={() => exportWorkbookXlsx(state, year)}
          />
        )}

        {activeTab === 'yearly' && (
          <YearlyTab
            state={state}
            year={year}
            onChangeYear={setYear}
            onSelectMonth={handleSelectMonth}
            onUpdateYearlyGoal={(amt) => handleUpdateSettings({ yearlySavingsGoal: amt })}
            onUpdateGoals={handleUpdateGoals}
          />
        )}

        {activeTab === 'coach' && (
          <CoachTab
            state={state}
            monthKey={monthKey}
            year={year}
            onToggleActionStep={handleToggleActionStep}
          />
        )}

        {activeTab === 'data' && (
          <DataTab
            state={state}
            year={year}
            onUpdateSettings={handleUpdateSettings}
            onExportXlsx={() => exportWorkbookXlsx(state, year)}
            onExportCsv={() => exportTransactionsCsv(state)}
            onImportTransactions={handleImportTransactions}
            onClearAllData={() => setState(createEmptyState())}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 safe-bottom">
        <div className="grid grid-cols-5 h-16">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'sheet') setSheetCategoryFilter('ALL');
                  setActiveTab(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition ${
                  active ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {item.icon}
                <span className="truncate max-w-full px-1">
                  {item.id === 'data' ? 'Excel' : item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onAdd={handleAddTransaction}
        categories={state.categories}
        currency={state.settings.currencyCode}
        defaultMonthKey={monthKey}
      />
    </div>
  );
}

export default App;
