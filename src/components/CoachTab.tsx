import React, { useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  SlidersHorizontal,
  Sparkles,
  Square,
} from 'lucide-react';
import type { CurrencyCode, FinanceState } from '../types/finance';
import {
  computeMonthInsights,
  computeYearlyOverview,
  generateCoachPlan,
} from '../utils/financeEngine';
import { formatMoney, formatMonthLabel, formatPercent } from '../utils/format';

interface CoachTabProps {
  state: FinanceState;
  monthKey: string;
  year: number;
  onToggleActionStep: (stepId: string) => void;
}

const PLAYBOOK_GUIDES = [
  {
    id: 'guide-payday',
    title: '5-Minute Payday Routine (How to monitor like Excel without burnout)',
    summary: 'Do these 4 steps once a month on payday.',
    steps: [
      'Step 1 — Log your salary row in the Sheet tab as Income (+).',
      'Step 2 — Transfer your target savings (e.g., 25%) into a separate savings account right away ("Pay Yourself First").',
      'Step 3 — Check your recurring fixed bills (Rent, Phone, MRT TPASS, Subscriptions) so you know your locked-in Needs.',
      'Step 4 — Check your Safe Daily Spend on the Overview tab. As long as daily spending stays near that number, you automatically hit your yearly goal.',
    ],
  },
  {
    id: 'guide-503020',
    title: 'How the 50 / 30 / 20 Rule works in NTD',
    summary: 'Simple ratios that tell you if your spending is balanced.',
    steps: [
      '50% Needs (Essentials): Rent, groceries, utilities, MRT/commute, health insurance. Example on NT$65,000 income: up to NT$32,500.',
      '30% Wants (Lifestyle): Eating out, bubble tea, shopping, subscriptions, travel. Example: up to NT$19,500.',
      '20%+ Savings & Investing: Emergency fund, ETFs, and yearly goals. Example: NT$13,000–NT$16,250/month = NT$156,000–NT$195,000/year.',
    ],
  },
  {
    id: 'guide-emergency',
    title: 'How to build a 6-Month Emergency Fund step by step',
    summary: 'Protect yourself before aggressive investing.',
    steps: [
      '1. Calculate 1 month of core Needs (Rent + Food + Bills + Transport).',
      '2. Multiply by 3 for a starter safety net, and by 6 for full peace of mind.',
      '3. Keep it in a separate high-interest digital savings account—not your daily Line Pay / checking card.',
      '4. Track its progress in the Yearly tab under "Savings Goal Buckets".',
    ],
  },
  {
    id: 'guide-leaks',
    title: 'How to stop silent monthly spending leaks',
    summary: 'Small daily habits compound over 12 months.',
    steps: [
      'Multiply any monthly subscription or daily drink by 12 to see its true yearly cost (NT$150/day = NT$54,750/year).',
      'Use a 48-hour wait rule for online shopping carts over NT$1,000.',
      'Label recurring costs in the Sheet tab with the "Recur" checkbox so you spot forgotten charges quickly.',
    ],
  },
];

export const CoachTab: React.FC<CoachTabProps> = ({
  state,
  monthKey,
  year,
  onToggleActionStep,
}) => {
  const cur: CurrencyCode = state.settings.currencyCode;
  const insights = computeMonthInsights(state, monthKey);
  const yearly = computeYearlyOverview(state, year);
  const recommendations = generateCoachPlan(state, monthKey, yearly);

  const [cutWants, setCutWants] = useState<number>(2000);
  const [extraIncome, setExtraIncome] = useState<number>(0);
  const [openGuideId, setOpenGuideId] = useState<string>('guide-payday');

  const baseIncome = insights.income;
  const simIncome = baseIncome + extraIncome;
  const simSavings = insights.netSavings + cutWants + extraIncome;
  const simRate = simIncome > 0 ? (simSavings / simIncome) * 100 : 0;
  const extraYearlyGain = (cutWants + extraIncome) * 12;

  const badgeStyle = (sev: string) => {
    switch (sev) {
      case 'critical':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'warning':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'good':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      default:
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-gradient-to-br from-emerald-900 to-slate-900 text-white rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          Personal Money Coach · {formatMonthLabel(monthKey)}
        </div>
        <h2 className="mt-1 text-lg sm:text-xl font-bold">
          What To Do &amp; How To Do It
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-300">
          Every recommendation below is calculated live from your sheet numbers. Check off steps as you complete them.
        </p>
      </div>

      {/* Action Plan Cards */}
      <div className="space-y-3.5">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeStyle(
                  rec.severity
                )}`}
              >
                <Lightbulb className="w-3 h-3" />
                {rec.badge}
              </span>
              {rec.potentialMonthlyImpact > 0 && (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg tabular-nums">
                  Potential impact: +{formatMoney(rec.potentialMonthlyImpact, cur)}/mo (
                  {formatMoney(rec.potentialMonthlyImpact * 12, cur)}/yr)
                </span>
              )}
            </div>

            <h3 className="text-base font-bold text-slate-900">{rec.title}</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="font-semibold text-slate-700 mb-1">What We Noticed</div>
                <p className="text-slate-600 leading-relaxed">{rec.whatWeNoticed}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <div className="font-semibold text-emerald-900 mb-1">What To Do</div>
                <p className="text-emerald-900/90 leading-relaxed">{rec.whatToDo}</p>
              </div>
            </div>

            <div className="pt-1">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                How To Do It (Checklist)
              </div>
              <div className="space-y-1.5">
                {rec.howToDoSteps.map((step) => {
                  const checked = state.settings.completedActionIds.includes(step.id);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => onToggleActionStep(step.id)}
                      className={`w-full flex items-start gap-2.5 text-left p-2.5 rounded-xl border transition ${
                        checked
                          ? 'bg-emerald-50/50 border-emerald-200 text-slate-400 line-through'
                          : 'bg-white border-slate-200 hover:border-emerald-300 text-slate-800'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span className="text-xs sm:text-sm leading-snug">{step.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive What-If Simulator */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              "What-If" Savings Simulator
            </h3>
            <p className="text-xs text-slate-500">
              Slide to see how small monthly changes add up over 12 months.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-600">Trim monthly Wants by</span>
              <span className="font-bold text-emerald-700 tabular-nums">
                {formatMoney(cutWants, cur)}/mo
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={15000}
              step={500}
              value={cutWants}
              onChange={(e) => setCutWants(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-600">Add extra monthly income</span>
              <span className="font-bold text-indigo-700 tabular-nums">
                +{formatMoney(extraIncome, cur)}/mo
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={30000}
              step={1000}
              value={extraIncome}
              onChange={(e) => setExtraIncome(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center tabular-nums">
          <div>
            <div className="text-[11px] text-slate-500">New Monthly Saved</div>
            <div className="text-sm sm:text-base font-bold text-emerald-700">
              {formatMoney(simSavings, cur)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">New Savings Rate</div>
            <div className="text-sm sm:text-base font-bold text-slate-900">
              {formatPercent(simRate)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Extra Saved / Year</div>
            <div className="text-sm sm:text-base font-bold text-indigo-700">
              +{formatMoney(extraYearlyGain, cur)}
            </div>
          </div>
        </div>
      </div>

      {/* Playbook Guides */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Money Playbook (How-To Guides)
          </h3>
        </div>

        <div className="divide-y divide-slate-100">
          {PLAYBOOK_GUIDES.map((g) => {
            const open = openGuideId === g.id;
            return (
              <div key={g.id} className="py-2.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenGuideId(open ? '' : g.id)}
                  className="w-full flex items-center justify-between gap-2 text-left py-1"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{g.title}</div>
                    <div className="text-xs text-slate-500">{g.summary}</div>
                  </div>
                  {open ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {open && (
                  <ul className="mt-2.5 space-y-1.5 pl-4 text-xs sm:text-sm text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100">
                    {g.steps.map((s) => (
                      <li key={s} className="leading-relaxed">
                        • {s}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

