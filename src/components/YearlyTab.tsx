import React, { useState } from 'react';
import { Calendar, CheckCircle2, ChevronLeft, ChevronRight, Plus, Target, Trash2 } from 'lucide-react';
import type { CurrencyCode, FinanceState, SavingsGoal } from '../types/finance';
import { computeYearlyOverview } from '../utils/financeEngine';
import { formatMoney, formatPercent } from '../utils/format';

interface YearlyTabProps {
  state: FinanceState;
  year: number;
  onChangeYear: (year: number) => void;
  onSelectMonth: (monthKey: string) => void;
  onUpdateYearlyGoal: (amount: number) => void;
  onUpdateGoals: (goals: SavingsGoal[]) => void;
}

export const YearlyTab: React.FC<YearlyTabProps> = ({
  state,
  year,
  onChangeYear,
  onSelectMonth,
  onUpdateYearlyGoal,
  onUpdateGoals,
}) => {
  const cur: CurrencyCode = state.settings.currencyCode;
  const yearly = computeYearlyOverview(state, year);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');

  const maxBarValue = Math.max(
    1,
    ...yearly.months.map((m) => Math.max(m.income, m.expenses))
  );

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(newGoalTarget);
    if (!newGoalName.trim() || !Number.isFinite(target) || target <= 0) return;
    onUpdateGoals([
      ...state.goals,
      {
        id: `goal-${Date.now()}`,
        name: newGoalName.trim(),
        targetAmount: target,
        savedSoFar: 0,
        monthlyAllocation: Math.round(target / 12),
        priority: 'medium',
      },
    ]);
    setNewGoalName('');
    setNewGoalTarget('');
  };

  const handleGoalChange = (id: string, patch: Partial<SavingsGoal>) => {
    onUpdateGoals(state.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleDeleteGoal = (id: string) => {
    onUpdateGoals(state.goals.filter((g) => g.id !== id));
  };

  return (
    <div className="space-y-5">
      {/* Year Switcher */}
      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-2xs">
        <button
          type="button"
          onClick={() => onChangeYear(year - 1)}
          className="p-2 rounded-xl hover:bg-slate-100 text-slate-600"
          aria-label="Previous year"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Yearly Savings & Cashflow
          </div>
          <div className="text-lg font-bold text-slate-900">{year} Annual Workbook</div>
        </div>
        <button
          type="button"
          onClick={() => onChangeYear(year + 1)}
          className="p-2 rounded-xl hover:bg-slate-100 text-slate-600"
          aria-label="Next year"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Yearly Goal Progress Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                {year} Yearly Savings Target
              </h3>
              <p className="text-xs text-slate-500">
                {yearly.onTrack
                  ? 'On track to beat your annual goal based on your monthly average.'
                  : `Need ${formatMoney(Math.round(yearly.neededPerMonthToHitGoal), cur)}/mo for remaining months to hit goal.`}
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Goal:</span>
            <input
              type="number"
              min={0}
              step={5000}
              value={state.settings.yearlySavingsGoal}
              onChange={(e) => onUpdateYearlyGoal(Math.max(0, Number(e.target.value) || 0))}
              className="w-28 px-2.5 py-1.5 text-right font-bold rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 tabular-nums"
            />
          </label>
        </div>

        <div>
          <div className="flex justify-between text-xs sm:text-sm font-semibold mb-1.5 tabular-nums">
            <span className="text-emerald-700">
              Saved YTD: {formatMoney(yearly.ytdSavings, cur)}
            </span>
            <span className="text-slate-600">
              {formatPercent(yearly.goalProgressPct)} of {formatMoney(yearly.yearlyGoal, cur)}
            </span>
          </div>
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${Math.min(100, yearly.goalProgressPct)}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] text-slate-500">YTD Income</div>
            <div className="text-sm sm:text-base font-bold text-emerald-700 tabular-nums mt-0.5">
              {formatMoney(yearly.ytdIncome, cur)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] text-slate-500">YTD Expenses</div>
            <div className="text-sm sm:text-base font-bold text-rose-600 tabular-nums mt-0.5">
              {formatMoney(yearly.ytdExpenses, cur)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] text-slate-500">Avg Monthly Saved</div>
            <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums mt-0.5">
              {formatMoney(Math.round(yearly.avgMonthlySavings), cur)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] text-slate-500">Year-End Projection</div>
            <div className="text-sm sm:text-base font-bold text-indigo-700 tabular-nums mt-0.5">
              {formatMoney(Math.round(yearly.projectedYearEndSavings), cur)}
            </div>
          </div>
        </div>
      </div>

      {/* 12-Month Visual Comparison Bar Chart */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Income vs Expenses (Jan–Dec)
          </h3>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Income
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-400" /> Expense
            </span>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end h-40 pt-4">
          {yearly.months.map((m) => {
            const incH = Math.round((m.income / maxBarValue) * 100);
            const expH = Math.round((m.expenses / maxBarValue) * 100);
            return (
              <button
                key={m.monthKey}
                type="button"
                onClick={() => onSelectMonth(m.monthKey)}
                title={`${m.label}: Income ${formatMoney(m.income, cur)}, Expense ${formatMoney(m.expenses, cur)}`}
                className="flex flex-col items-center h-full justify-end group"
              >
                <div className="w-full flex items-end justify-center gap-0.5 flex-1">
                  <div
                    className="w-2 sm:w-3 bg-emerald-500 group-hover:bg-emerald-600 rounded-t-xs transition-all"
                    style={{ height: `${m.income > 0 ? Math.max(4, incH) : 0}%` }}
                  />
                  <div
                    className="w-2 sm:w-3 bg-rose-400 group-hover:bg-rose-500 rounded-t-xs transition-all"
                    style={{ height: `${m.expenses > 0 ? Math.max(4, expH) : 0}%` }}
                  />
                </div>
                <span className="mt-1.5 text-[10px] sm:text-xs text-slate-500 group-hover:text-emerald-700 font-medium">
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Excel-Style 12-Month Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              12-Month Excel Summary Matrix
            </h3>
          </div>
          <span className="text-xs text-slate-400">Tap any month to open</span>
        </div>
        <div className="overflow-x-auto sheet-scroll">
          <table className="w-full border-collapse text-xs sm:text-sm min-w-[680px] tabular-nums">
            <thead>
              <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 text-[11px] uppercase">
                <th className="py-2.5 px-3 text-left font-semibold border-r border-slate-200">
                  Month
                </th>
                <th className="py-2.5 px-3 text-right font-semibold border-r border-slate-200">
                  Income
                </th>
                <th className="py-2.5 px-3 text-right font-semibold border-r border-slate-200">
                  Expenses
                </th>
                <th className="py-2.5 px-3 text-right font-semibold border-r border-slate-200">
                  Needs
                </th>
                <th className="py-2.5 px-3 text-right font-semibold border-r border-slate-200">
                  Wants
                </th>
                <th className="py-2.5 px-3 text-right font-semibold border-r border-slate-200">
                  Net Saved
                </th>
                <th className="py-2.5 px-3 text-right font-semibold border-r border-slate-200">
                  Save %
                </th>
                <th className="py-2.5 px-3 text-right font-semibold">Cumulative</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {yearly.months.map((m) => (
                <tr
                  key={m.monthKey}
                  onClick={() => onSelectMonth(m.monthKey)}
                  className="hover:bg-emerald-50/40 cursor-pointer odd:bg-white even:bg-slate-50/40"
                >
                  <td className="py-2 px-3 font-semibold text-slate-800 border-r border-slate-200">
                    {m.label} {year}
                  </td>
                  <td className="py-2 px-3 text-right text-emerald-700 border-r border-slate-200">
                    {m.income > 0 ? formatMoney(m.income, cur) : '-'}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-800 border-r border-slate-200">
                    {m.expenses > 0 ? formatMoney(m.expenses, cur) : '-'}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-500 border-r border-slate-200">
                    {m.needs > 0 ? formatMoney(m.needs, cur) : '-'}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-500 border-r border-slate-200">
                    {m.wants > 0 ? formatMoney(m.wants, cur) : '-'}
                  </td>
                  <td
                    className={`py-2 px-3 text-right font-bold border-r border-slate-200 ${
                      m.netSavings > 0
                        ? 'text-emerald-700'
                        : m.netSavings < 0
                          ? 'text-rose-600'
                          : 'text-slate-400'
                    }`}
                  >
                    {m.transactionCount > 0 ? formatMoney(m.netSavings, cur) : '-'}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-600 border-r border-slate-200">
                    {m.income > 0 ? formatPercent(m.savingsRate) : '-'}
                  </td>
                  <td className="py-2 px-3 text-right font-medium text-indigo-700">
                    {m.transactionCount > 0 ? formatMoney(m.cumulativeSavings, cur) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-900 text-white font-bold">
                <td className="py-2.5 px-3 border-r border-slate-700">TOTAL {year}</td>
                <td className="py-2.5 px-3 text-right text-emerald-300 border-r border-slate-700">
                  {formatMoney(yearly.ytdIncome, cur)}
                </td>
                <td className="py-2.5 px-3 text-right text-rose-300 border-r border-slate-700">
                  {formatMoney(yearly.ytdExpenses, cur)}
                </td>
                <td className="py-2.5 px-3 text-right border-r border-slate-700">
                  {formatMoney(
                    yearly.months.reduce((s, m) => s + m.needs, 0),
                    cur
                  )}
                </td>
                <td className="py-2.5 px-3 text-right border-r border-slate-700">
                  {formatMoney(
                    yearly.months.reduce((s, m) => s + m.wants, 0),
                    cur
                  )}
                </td>
                <td className="py-2.5 px-3 text-right text-emerald-300 border-r border-slate-700">
                  {formatMoney(yearly.ytdSavings, cur)}
                </td>
                <td className="py-2.5 px-3 text-right border-r border-slate-700">
                  {formatPercent(yearly.ytdSavingsRate)}
                </td>
                <td className="py-2.5 px-3 text-right text-indigo-300">
                  {formatMoney(yearly.ytdSavings, cur)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Savings Goal Buckets */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Savings Goal Buckets (Where Your Saved Money Goes)
          </h3>
          <p className="text-xs text-slate-500">
            Update "Saved So Far" each month to track your Emergency Fund, Investments, or Travel goals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {state.goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, (g.savedSoFar / g.targetAmount) * 100) : 0;
            const monthsLeft =
              g.monthlyAllocation > 0
                ? Math.ceil(Math.max(0, g.targetAmount - g.savedSoFar) / g.monthlyAllocation)
                : null;
            return (
              <div
                key={g.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-sm text-slate-900 flex items-center gap-1.5">
                    {pct >= 100 && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                    <span>{g.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteGoal(g.id)}
                    className="text-slate-400 hover:text-rose-600 p-0.5"
                    aria-label={`Remove ${g.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="block">
                    <span className="text-slate-500">Saved So Far</span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={g.savedSoFar}
                      onChange={(e) =>
                        handleGoalChange(g.id, {
                          savedSoFar: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white font-semibold tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-500">Target</span>
                    <input
                      type="number"
                      min={1000}
                      step={5000}
                      value={g.targetAmount}
                      onChange={(e) =>
                        handleGoalChange(g.id, {
                          targetAmount: Math.max(1000, Number(e.target.value) || 1000),
                        })
                      }
                      className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white font-semibold tabular-nums"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>{formatPercent(pct)} funded</span>
                  <span>
                    {pct >= 100
                      ? 'Goal reached!'
                      : monthsLeft
                        ? `~${monthsLeft} mo at ${formatMoney(g.monthlyAllocation, cur)}/mo`
                        : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddGoal} className="flex flex-wrap gap-2 pt-1">
          <input
            type="text"
            placeholder="New goal name (e.g., New Laptop)"
            value={newGoalName}
            onChange={(e) => setNewGoalName(e.target.value)}
            className="flex-1 min-w-[180px] px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="number"
            min={1000}
            step={1000}
            placeholder="Target amount"
            value={newGoalTarget}
            onChange={(e) => setNewGoalTarget(e.target.value)}
            className="w-36 px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 tabular-nums"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Goal
          </button>
        </form>
      </div>
    </div>
  );
};

