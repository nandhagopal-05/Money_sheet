import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Lightbulb,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { CoachRecommendation, CurrencyCode, FinanceState } from '../types/finance';
import { computeMonthInsights } from '../utils/financeEngine';
import { formatMoney, formatMonthLabel, formatPercent, getCurrencyMeta } from '../utils/format';

interface OverviewTabProps {
  state: FinanceState;
  monthKey: string;
  onChangeMonth: (delta: number) => void;
  onSetMonthlySalary: (monthKey: string, amount: number) => void;
  onUpdateCategoryBudget: (categoryId: string, newBudget: number) => void;
  topRecommendation?: CoachRecommendation;
  onOpenCoach: () => void;
  onOpenSheetForCategory: (category: string) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  state,
  monthKey,
  onChangeMonth,
  onSetMonthlySalary,
  onUpdateCategoryBudget,
  topRecommendation,
  onOpenCoach,
  onOpenSheetForCategory,
}) => {
  const cur: CurrencyCode = state.settings.currencyCode;
  const meta = getCurrencyMeta(cur);
  const insights = computeMonthInsights(state, monthKey);
  const overCats = insights.categoryUsage.filter((u) => u.status === 'over');
  const nearCats = insights.categoryUsage.filter((u) => u.status === 'near');

  const [salaryInput, setSalaryInput] = useState<string>(
    insights.salaryIncome > 0 ? String(insights.salaryIncome) : ''
  );
  const [savedFlash, setSavedFlash] = useState<boolean>(false);

  useEffect(() => {
    setSalaryInput(insights.salaryIncome > 0 ? String(insights.salaryIncome) : '');
  }, [monthKey, insights.salaryIncome]);

  const handleSaveSalary = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Number(salaryInput) || 0);
    onSetMonthlySalary(monthKey, val);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1600);
  };

  const monthLabel = formatMonthLabel(monthKey);

  return (
    <div className="space-y-5">
      {/* Month Switcher Bar */}
      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-2xs">
        <button
          type="button"
          onClick={() => onChangeMonth(-1)}
          className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Monthly Monitor
          </div>
          <div className="text-lg font-bold text-slate-900">{monthLabel}</div>
        </div>
        <button
          type="button"
          onClick={() => onChangeMonth(1)}
          className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition"
          aria-label="Next month"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Per-Month Income (Salary) Entry Card */}
      <form
        onSubmit={handleSaveSalary}
        className="bg-white border-2 border-emerald-200 rounded-2xl p-4 shadow-2xs space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {monthLabel} Income (Salary)
              </h2>
              <p className="text-xs text-slate-500">
                Enter this month’s salary—all field usage % below updates automatically.
              </p>
            </div>
          </div>

          {insights.otherIncome > 0 && (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg tabular-nums">
              + Other income: {formatMoney(insights.otherIncome, cur)} (Total:{' '}
              {formatMoney(insights.income, cur)})
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
              {meta.symbol}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder={`Enter ${monthLabel} salary (e.g. 55000)`}
              value={salaryInput}
              onChange={(e) => setSalaryInput(e.target.value)}
              className="w-full pl-12 pr-3 py-2.5 text-base font-bold tabular-nums rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-2xs transition shrink-0"
          >
            {savedFlash ? (
              <>
                <Check className="w-4 h-4" />
                Saved
              </>
            ) : (
              'Set Month Income'
            )}
          </button>
        </div>
      </form>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Monthly Income</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums">
            {formatMoney(insights.income, cur)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {insights.income > 0
              ? `100% baseline for ${monthLabel}`
              : 'Enter salary above'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Monthly Usage</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
            {formatMoney(insights.expenses, cur)}
          </div>
          <div className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
            {insights.income > 0
              ? `${insights.expensePctOfIncome.toFixed(1)}% of income used`
              : 'Waiting for income'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Net Savings</span>
            <PiggyBank className="w-4 h-4 text-emerald-600" />
          </div>
          <div
            className={`mt-2 text-xl sm:text-2xl font-bold tabular-nums ${
              insights.netSavings >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {formatMoney(insights.netSavings, cur)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {insights.income > 0
              ? `${insights.savingsRate.toFixed(1)}% saved (goal ${state.settings.targetSavingsRate}%)`
              : `Goal: ${state.settings.targetSavingsRate}% of income`}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Safe Daily Spend</span>
            <Wallet className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-indigo-700 tabular-nums">
            {insights.income > 0 && insights.daysRemaining > 0
              ? formatMoney(Math.round(insights.safeDailySpend), cur)
              : formatMoney(Math.round(insights.avgDailySpendSoFar), cur)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {insights.income > 0 && insights.daysRemaining > 0
              ? `For next ${insights.daysRemaining} days left`
              : 'Avg spent per day'}
          </div>
        </div>
      </div>

      {/* Expense Noticer Banner */}
      {(insights.expenses > 0 || insights.income > 0) && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Did You Notice? — {monthLabel} Alerts</span>
          </div>
          <ul className="text-xs sm:text-sm text-amber-900/90 space-y-1.5 pl-6 list-disc">
            {overCats.length > 0 ? (
              <li>
                <strong>Over cap:</strong>{' '}
                {overCats
                  .map(
                    (c) =>
                      `${c.category.name} (+${formatMoney(c.spent - c.budget, cur)} over, ${c.usagePctOfIncome.toFixed(1)}% of income)`
                  )
                  .join(', ')}
                .
              </li>
            ) : nearCats.length > 0 ? (
              <li>
                <strong>High usage:</strong>{' '}
                {nearCats
                  .map((c) => `${c.category.name} (${c.usagePctOfIncome.toFixed(1)}% of income)`)
                  .join(', ')}
                .
              </li>
            ) : insights.expenses === 0 ? (
              <li>No expenses recorded yet for {monthLabel}. Tap "+ Add" or open the Sheet tab to log rows.</li>
            ) : (
              <li>All categories are within safe limits so far this month.</li>
            )}
            {insights.topExpenses.length > 0 && (
              <li>
                <strong>Top field:</strong> {insights.topExpenses[0].category} uses{' '}
                {insights.income > 0
                  ? `${insights.topExpenses[0].pctOfIncome.toFixed(1)}% of this month’s income`
                  : `${formatPercent(insights.topExpenses[0].sharePct)} of expenses`}{' '}
                ({formatMoney(insights.topExpenses[0].amount, cur)}).
              </li>
            )}
            {insights.recurringExpenses > 0 && (
              <li>
                <strong>Recurring fixed bills:</strong> {formatMoney(insights.recurringExpenses, cur)}
                /mo ({formatMoney(insights.recurringExpenses * 12, cur)}/year).
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Category Monthly Usage (% of This Month's Income per Field) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Field-by-Field Monthly Usage (% of Income)
            </h3>
            <p className="text-xs text-slate-500">
              {insights.income > 0
                ? `Each field shows how much of your ${formatMoney(insights.income, cur)} income it used. Optional Cap column can be left 0.`
                : `Enter ${monthLabel} income above to compute each field's usage %.`}
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {insights.categoryUsage.map((item) => {
            const pctIncome = item.usagePctOfIncome;
            const barWidth =
              item.budget > 0
                ? Math.min(100, item.budgetUsagePct)
                : Math.min(100, pctIncome);
            const barClass =
              item.status === 'over'
                ? 'bg-rose-500'
                : item.status === 'near' || pctIncome >= 35
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';

            return (
              <div key={item.category.id} className="py-3 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() => onOpenSheetForCategory(item.category.name)}
                    className="flex items-center gap-2 font-semibold text-slate-800 hover:text-emerald-700 text-left"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.category.color }}
                    />
                    <span>{item.category.name}</span>
                    <span className="text-[11px] font-normal text-slate-400">
                      ({item.count})
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm tabular-nums">
                    <span
                      className={`font-bold ${
                        item.status === 'over' ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {formatMoney(item.spent, cur)}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                        item.spent === 0
                          ? 'bg-slate-100 text-slate-400'
                          : pctIncome >= 30 || item.status === 'over'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {insights.income > 0 ? `${pctIncome.toFixed(1)}% of income` : '0.0%'}
                    </span>

                    {!item.category.id.startsWith('adhoc-') && (
                      <label className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <span>Cap:</span>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={item.budget}
                          onChange={(e) =>
                            onUpdateCategoryBudget(
                              item.category.id,
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-18 px-1.5 py-0.5 text-right text-xs text-slate-700 rounded border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 tabular-nums"
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="mt-2 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barClass}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Excel-style Total Usage Summary Row */}
        <div className="mt-2 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold tabular-nums">
          <span className="text-slate-700">
            Total Used: {formatMoney(insights.expenses, cur)} (
            {insights.income > 0 ? `${insights.expensePctOfIncome.toFixed(1)}% of income` : '0.0%'})
          </span>
          <span className={insights.netSavings >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
            Remaining / Saved: {formatMoney(insights.netSavings, cur)} (
            {insights.income > 0 ? `${insights.savingsRate.toFixed(1)}%` : '0.0%'})
          </span>
        </div>
      </div>

      {/* 50/30/20 Money Usage Split */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            50 / 30 / 20 Monthly Usage Split
          </h3>
          <p className="text-xs text-slate-500">
            Calculated against your {monthLabel} income: 50% Needs · 30% Wants · 20%+ Savings
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              label: 'Needs (Essentials)',
              amount: insights.needsSpent,
              pct: insights.needsPctOfIncome,
              target: 50,
              barColor: insights.needsPctOfIncome > 55 ? 'bg-amber-500' : 'bg-blue-600',
            },
            {
              label: 'Wants (Lifestyle)',
              amount: insights.wantsSpent,
              pct: insights.wantsPctOfIncome,
              target: 30,
              barColor: insights.wantsPctOfIncome > 32 ? 'bg-rose-500' : 'bg-orange-500',
            },
            {
              label: 'Savings (Kept)',
              amount: Math.max(0, insights.netSavings),
              pct: Math.max(0, insights.savingsRate),
              target: state.settings.targetSavingsRate,
              barColor:
                insights.savingsRate >= state.settings.targetSavingsRate
                  ? 'bg-emerald-600'
                  : 'bg-amber-500',
            },
          ].map((item) => (
            <div key={item.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex justify-between text-xs font-medium text-slate-600">
                <span>{item.label}</span>
                <span className="tabular-nums font-semibold">
                  {item.pct.toFixed(1)}% / {item.target}%
                </span>
              </div>
              <div className="mt-1 text-base font-bold text-slate-900 tabular-nums">
                {formatMoney(item.amount, cur)}
              </div>
              <div className="mt-2 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${item.barColor}`}
                  style={{ width: `${Math.min(100, Math.max(0, item.pct))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Coach Action Preview */}
      {topRecommendation && (
        <div className="bg-emerald-950 text-white rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
              <Lightbulb className="w-3.5 h-3.5" />
              What To Do Next
            </div>
            <h3 className="text-base sm:text-lg font-bold">{topRecommendation.title}</h3>
            <p className="text-xs sm:text-sm text-emerald-100/90">{topRecommendation.whatToDo}</p>
          </div>
          <button
            type="button"
            onClick={onOpenCoach}
            className="mt-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-300 hover:text-white transition"
          >
            See step-by-step "How to do it" checklist
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
