import type {
  CategoryConfig,
  CoachRecommendation,
  FinanceState,
  MonthSummary,
} from '../types/finance';
import { formatMoney, getMonthKey, SHORT_MONTHS } from './format';

export interface CategoryUsage {
  category: CategoryConfig;
  spent: number;
  budget: number;
  usagePctOfIncome: number; // % of THIS month's actual income
  budgetUsagePct: number; // % of optional category budget
  remaining: number;
  status: 'ok' | 'near' | 'over' | 'unbudgeted';
  count: number;
}

export interface MonthInsights {
  monthKey: string;
  income: number;
  salaryIncome: number;
  otherIncome: number;
  expenses: number;
  netSavings: number;
  savingsRate: number;
  expensePctOfIncome: number;
  needsSpent: number;
  wantsSpent: number;
  needsPctOfIncome: number;
  wantsPctOfIncome: number;
  totalExpenseBudget: number;
  budgetUsedPct: number;
  recurringExpenses: number;
  categoryUsage: CategoryUsage[];
  topExpenses: { category: string; amount: number; sharePct: number; pctOfIncome: number }[];
  safeDailySpend: number;
  avgDailySpendSoFar: number;
  daysInMonth: number;
  daysRemaining: number;
}

export interface YearlyOverview {
  year: number;
  months: MonthSummary[];
  ytdIncome: number;
  ytdExpenses: number;
  ytdSavings: number;
  ytdSavingsRate: number;
  activeMonthsCount: number;
  avgMonthlyIncome: number;
  avgMonthlyExpenses: number;
  avgMonthlySavings: number;
  projectedYearEndSavings: number;
  yearlyGoal: number;
  goalProgressPct: number;
  remainingToGoal: number;
  monthsLeftInYear: number;
  neededPerMonthToHitGoal: number;
  onTrack: boolean;
}

function getBucketMap(categories: CategoryConfig[]) {
  const map = new Map<string, CategoryConfig>();
  for (const cat of categories) {
    map.set(cat.name, cat);
  }
  return map;
}

export function computeMonthInsights(
  state: FinanceState,
  monthKey: string,
  referenceDate = new Date()
): MonthInsights {
  const catMap = getBucketMap(state.categories);
  const monthTxs = state.transactions.filter((t) => getMonthKey(t.date) === monthKey);

  let income = 0;
  let salaryIncome = 0;
  let otherIncome = 0;
  let expenses = 0;
  let needsSpent = 0;
  let wantsSpent = 0;
  let recurringExpenses = 0;

  const spentByCategory = new Map<string, { spent: number; count: number }>();

  for (const tx of monthTxs) {
    if (tx.type === 'income') {
      income += tx.amount;
      if (tx.category === 'Salary') salaryIncome += tx.amount;
      else otherIncome += tx.amount;
    } else {
      expenses += tx.amount;
      if (tx.recurring) recurringExpenses += tx.amount;
      const cat = catMap.get(tx.category);
      if (cat?.bucket === 'need') needsSpent += tx.amount;
      else wantsSpent += tx.amount;

      const prev = spentByCategory.get(tx.category) ?? { spent: 0, count: 0 };
      spentByCategory.set(tx.category, {
        spent: prev.spent + tx.amount,
        count: prev.count + 1,
      });
    }
  }

  const netSavings = income - expenses;
  const savingsRate = income > 0 ? (netSavings / income) * 100 : 0;
  const expensePctOfIncome = income > 0 ? (expenses / income) * 100 : 0;

  const expenseCategories = state.categories.filter((c) => c.type === 'expense');
  const categoryUsage: CategoryUsage[] = expenseCategories.map((cat) => {
    const entry = spentByCategory.get(cat.name) ?? { spent: 0, count: 0 };
    const budget = cat.monthlyBudget;
    const usagePctOfIncome = income > 0 ? (entry.spent / income) * 100 : 0;
    const budgetUsagePct = budget > 0 ? (entry.spent / budget) * 100 : 0;
    const remaining = budget - entry.spent;

    let status: CategoryUsage['status'] = 'ok';
    if (budget > 0) {
      if (budgetUsagePct > 100) status = 'over';
      else if (budgetUsagePct >= 80) status = 'near';
    } else if (income > 0 && usagePctOfIncome >= 35) {
      status = 'near';
    } else if (entry.spent > 0) {
      status = 'unbudgeted';
    }

    return {
      category: cat,
      spent: entry.spent,
      budget,
      usagePctOfIncome,
      budgetUsagePct,
      remaining,
      status,
      count: entry.count,
    };
  });

  // Include any ad-hoc category names from imported Excel rows or custom entries
  for (const [catName, entry] of spentByCategory.entries()) {
    if (!expenseCategories.some((c) => c.name === catName)) {
      const usagePctOfIncome = income > 0 ? (entry.spent / income) * 100 : 0;
      categoryUsage.push({
        category: {
          id: `adhoc-${catName}`,
          name: catName,
          type: 'expense',
          bucket: 'want',
          monthlyBudget: 0,
          color: '#64748b',
        },
        spent: entry.spent,
        budget: 0,
        usagePctOfIncome,
        budgetUsagePct: 0,
        remaining: -entry.spent,
        status: 'unbudgeted',
        count: entry.count,
      });
    }
  }

  categoryUsage.sort((a, b) => b.spent - a.spent);

  const totalExpenseBudget = expenseCategories.reduce((sum, c) => sum + c.monthlyBudget, 0);
  const budgetUsedPct = totalExpenseBudget > 0 ? (expenses / totalExpenseBudget) * 100 : 0;

  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = y && m ? new Date(y, m, 0).getDate() : 30;
  const isCurrentMonth =
    referenceDate.getFullYear() === y && referenceDate.getMonth() + 1 === m;
  const elapsedDays = isCurrentMonth ? Math.max(1, referenceDate.getDate()) : daysInMonth;
  const daysRemaining = isCurrentMonth ? Math.max(1, daysInMonth - referenceDate.getDate() + 1) : 0;

  const targetSavingsAmt = income > 0 ? (income * state.settings.targetSavingsRate) / 100 : 0;
  const spendableCap = income > 0 ? Math.max(0, income - targetSavingsAmt) : 0;
  const remainingSpendable = Math.max(0, spendableCap - expenses);
  const safeDailySpend = daysRemaining > 0 && income > 0 ? remainingSpendable / daysRemaining : 0;
  const avgDailySpendSoFar = expenses / elapsedDays;

  const topExpenses = categoryUsage
    .filter((u) => u.spent > 0)
    .slice(0, 4)
    .map((u) => ({
      category: u.category.name,
      amount: u.spent,
      sharePct: expenses > 0 ? (u.spent / expenses) * 100 : 0,
      pctOfIncome: income > 0 ? (u.spent / income) * 100 : 0,
    }));

  return {
    monthKey,
    income,
    salaryIncome,
    otherIncome,
    expenses,
    netSavings,
    savingsRate,
    expensePctOfIncome,
    needsSpent,
    wantsSpent,
    needsPctOfIncome: income > 0 ? (needsSpent / income) * 100 : 0,
    wantsPctOfIncome: income > 0 ? (wantsSpent / income) * 100 : 0,
    totalExpenseBudget,
    budgetUsedPct,
    recurringExpenses,
    categoryUsage,
    topExpenses,
    safeDailySpend,
    avgDailySpendSoFar,
    daysInMonth,
    daysRemaining,
  };
}

export function computeYearlyOverview(
  state: FinanceState,
  year: number,
  referenceDate = new Date()
): YearlyOverview {
  const catMap = getBucketMap(state.categories);
  const months: MonthSummary[] = [];
  let cumulative = 0;

  for (let m = 0; m < 12; m++) {
    const monthKey = `${year}-${String(m + 1).padStart(2, '0')}`;
    const txs = state.transactions.filter((t) => getMonthKey(t.date) === monthKey);
    let income = 0;
    let expenses = 0;
    let needs = 0;
    let wants = 0;

    for (const tx of txs) {
      if (tx.type === 'income') {
        income += tx.amount;
      } else {
        expenses += tx.amount;
        const cat = catMap.get(tx.category);
        if (cat?.bucket === 'need') needs += tx.amount;
        else wants += tx.amount;
      }
    }

    const netSavings = income - expenses;
    cumulative += netSavings;
    const savingsRate = income > 0 ? (netSavings / income) * 100 : 0;

    months.push({
      monthKey,
      monthIndex: m,
      label: SHORT_MONTHS[m],
      income,
      expenses,
      needs,
      wants,
      netSavings,
      savingsRate,
      cumulativeSavings: cumulative,
      transactionCount: txs.length,
    });
  }

  const activeMonths = months.filter((m) => m.transactionCount > 0);
  const activeMonthsCount = activeMonths.length;
  const ytdIncome = months.reduce((s, m) => s + m.income, 0);
  const ytdExpenses = months.reduce((s, m) => s + m.expenses, 0);
  const ytdSavings = ytdIncome - ytdExpenses;
  const ytdSavingsRate = ytdIncome > 0 ? (ytdSavings / ytdIncome) * 100 : 0;

  const avgMonthlyIncome = activeMonthsCount > 0 ? ytdIncome / activeMonthsCount : 0;
  const avgMonthlyExpenses = activeMonthsCount > 0 ? ytdExpenses / activeMonthsCount : 0;
  const avgMonthlySavings = activeMonthsCount > 0 ? ytdSavings / activeMonthsCount : 0;

  const isCurrentYear = year === referenceDate.getFullYear();
  const monthsLeftInYear = isCurrentYear
    ? Math.max(0, 11 - referenceDate.getMonth())
    : year > referenceDate.getFullYear()
      ? 12
      : 0;

  const projectedYearEndSavings =
    activeMonthsCount > 0
      ? ytdSavings + avgMonthlySavings * monthsLeftInYear
      : 0;

  const yearlyGoal = state.settings.yearlySavingsGoal;
  const goalProgressPct = yearlyGoal > 0 ? Math.max(0, (ytdSavings / yearlyGoal) * 100) : 0;
  const remainingToGoal = Math.max(0, yearlyGoal - ytdSavings);
  const effectiveMonthsRemaining = Math.max(1, monthsLeftInYear + (isCurrentYear ? 1 : 0));
  const neededPerMonthToHitGoal =
    remainingToGoal > 0 ? remainingToGoal / effectiveMonthsRemaining : 0;
  const onTrack = projectedYearEndSavings >= yearlyGoal && yearlyGoal > 0;

  return {
    year,
    months,
    ytdIncome,
    ytdExpenses,
    ytdSavings,
    ytdSavingsRate,
    activeMonthsCount,
    avgMonthlyIncome,
    avgMonthlyExpenses,
    avgMonthlySavings,
    projectedYearEndSavings,
    yearlyGoal,
    goalProgressPct,
    remainingToGoal,
    monthsLeftInYear,
    neededPerMonthToHitGoal,
    onTrack,
  };
}

export function generateCoachPlan(
  state: FinanceState,
  monthKey: string,
  yearly: YearlyOverview,
  referenceDate = new Date()
): CoachRecommendation[] {
  const insights = computeMonthInsights(state, monthKey, referenceDate);
  const cur = state.settings.currencyCode;
  const recs: CoachRecommendation[] = [];

  if (insights.income === 0) {
    return [
      {
        id: 'coach-enter-income',
        severity: 'tip',
        badge: 'Step 1',
        title: 'Enter this month’s salary (income) to unlock usage % & savings advice',
        whatWeNoticed:
          insights.expenses > 0
            ? `You have logged ${formatMoney(insights.expenses, cur)} in expenses this month, but no income is entered yet.`
            : 'This month starts clean—enter your salary for this month first.',
        whatToDo:
          'Enter this month’s salary on the Overview tab so every expense category automatically shows its exact % of your income.',
        howToDoSteps: [
          {
            id: 'start-1',
            text: 'Go to Overview and enter this month’s Salary in the "This Month’s Income" box.',
          },
          {
            id: 'start-2',
            text: 'Log expenses using "+ Add" or type directly inside the Sheet tab like Excel.',
          },
          {
            id: 'start-3',
            text: 'Return here to see category usage %, safe daily spend, and step-by-step savings tips.',
          },
        ],
        potentialMonthlyImpact: 0,
      },
    ];
  }

  // 1. Over-budget categories notice (if user set explicit budget caps)
  const overCats = insights.categoryUsage.filter((u) => u.status === 'over');
  if (overCats.length > 0) {
    const worst = overCats[0];
    const overBy = worst.spent - worst.budget;
    const totalOver = overCats.reduce((s, c) => s + (c.spent - c.budget), 0);

    recs.push({
      id: `coach-over-${worst.category.id}`,
      severity: 'critical',
      badge: 'Over Cap',
      title: `${worst.category.name} is ${formatMoney(overBy, cur)} over your cap (${worst.usagePctOfIncome.toFixed(1)}% of income)`,
      whatWeNoticed: `${overCats.length} categor${overCats.length > 1 ? 'ies are' : 'y is'} above your set cap this month (${overCats.map((c) => c.category.name).join(', ')}), adding ${formatMoney(totalOver, cur)} in extra spending.`,
      whatToDo: `Pause non-essential ${worst.category.name} spending for the rest of the month and shift ${formatMoney(Math.round(overBy / 2), cur)} from lower-priority Wants to balance your sheet.`,
      howToDoSteps: [
        {
          id: `over-${worst.category.id}-1`,
          text: `Freeze extra "${worst.category.name}" purchases until next month’s payday (day ${state.settings.paydayDay}).`,
        },
        {
          id: `over-${worst.category.id}-2`,
          text: `Set a weekly mini-cap of ${formatMoney(Math.round(worst.budget / 4), cur)}/week so it stays under ${formatMoney(worst.budget, cur)}.`,
        },
        {
          id: `over-${worst.category.id}-3`,
          text: `Filter the Sheet tab by "${worst.category.name}" to review which rows pushed the usage % up.`,
        },
      ],
      potentialMonthlyImpact: totalOver,
    });
  }

  // 2. Savings rate check against this month's actual income
  const targetRate = state.settings.targetSavingsRate;
  const targetSavingsAmount = (insights.income * targetRate) / 100;
  const savingsGap = targetSavingsAmount - insights.netSavings;

  if (insights.savingsRate < targetRate) {
    recs.push({
      id: 'coach-savings-rate',
      severity: insights.netSavings < 0 ? 'critical' : 'warning',
      badge: 'Savings Rate',
      title:
        insights.netSavings < 0
          ? `Spending exceeds this month’s income by ${formatMoney(Math.abs(insights.netSavings), cur)}`
          : `Savings rate is ${insights.savingsRate.toFixed(1)}% of income (target: ${targetRate}%)`,
      whatWeNoticed: `You have used ${insights.expensePctOfIncome.toFixed(1)}% of your ${formatMoney(insights.income, cur)} income and kept ${formatMoney(insights.netSavings, cur)}. To reach ${targetRate}%, you need ${formatMoney(Math.max(0, Math.round(savingsGap)), cur)} more saved.`,
      whatToDo: `Move ${formatMoney(Math.round(targetSavingsAmount), cur)} (${targetRate}% of this month’s income) into savings right on payday before spending the remainder.`,
      howToDoSteps: [
        {
          id: 'sr-1',
          text: `Transfer ${formatMoney(Math.round(targetSavingsAmount), cur)} to a separate savings account on payday (day ${state.settings.paydayDay}).`,
        },
        {
          id: 'sr-2',
          text: `Keep Wants under 30% of this month’s income (${formatMoney(Math.round(insights.income * 0.3), cur)}). Currently at ${insights.wantsPctOfIncome.toFixed(1)}%.`,
        },
        {
          id: 'sr-3',
          text:
            insights.daysRemaining > 0
              ? `Stick to ${formatMoney(Math.round(insights.safeDailySpend), cur)}/day for the remaining ${insights.daysRemaining} days of this month.`
              : 'Carry this savings target into day 1 of next month.',
        },
      ],
      potentialMonthlyImpact: Math.max(0, Math.round(savingsGap)),
    });
  } else {
    recs.push({
      id: 'coach-savings-good',
      severity: 'good',
      badge: 'On Target',
      title: `Strong month! Saving ${insights.savingsRate.toFixed(1)}% of this month’s income`,
      whatWeNoticed: `You kept ${formatMoney(insights.netSavings, cur)} out of ${formatMoney(insights.income, cur)} (${insights.expensePctOfIncome.toFixed(1)}% used), beating your ${targetRate}% target.`,
      whatToDo: 'Put your surplus into a dedicated savings goal bucket so it does not drift into impulse spending.',
      howToDoSteps: [
        {
          id: 'sg-1',
          text: 'Prioritize building a 3–6 month Emergency Fund first.',
        },
        {
          id: 'sg-2',
          text: `Allocate surplus above ${formatMoney(Math.round(targetSavingsAmount), cur)} into your long-term savings or investment bucket.`,
        },
      ],
      potentialMonthlyImpact: 0,
    });
  }

  // 3. Wants vs 30% of this month's income
  if (insights.wantsPctOfIncome > 30 && insights.wantsSpent > 0) {
    const excessWants = insights.wantsSpent - insights.income * 0.3;
    recs.push({
      id: 'coach-wants-trim',
      severity: 'warning',
      badge: 'Monthly Usage',
      title: `Lifestyle ("Wants") is using ${insights.wantsPctOfIncome.toFixed(1)}% of this month’s income`,
      whatWeNoticed: `Dining Out, Shopping, Subscriptions, and Fun total ${formatMoney(insights.wantsSpent, cur)} (recommended benchmark is 30% or less).`,
      whatToDo: `Trim ${formatMoney(Math.max(500, Math.round(excessWants)), cur)}/month from your top Want categories—without cutting essential Needs.`,
      howToDoSteps: [
        {
          id: 'wt-1',
          text: 'Wait 48 hours before any non-essential purchase over NT$1,000.',
        },
        {
          id: 'wt-2',
          text: 'Swap 2–3 delivery or café orders per week for home prep to bring Wants back under 30%.',
        },
        {
          id: 'wt-3',
          text: `Review your ${formatMoney(insights.recurringExpenses, cur)}/mo recurring charges and cancel anything unused.`,
        },
      ],
      potentialMonthlyImpact: Math.max(500, Math.round(excessWants)),
    });
  }

  // 4. Yearly Savings Goal tracker (only if user set a yearly goal)
  if (yearly.yearlyGoal > 0) {
    if (!yearly.onTrack && yearly.remainingToGoal > 0) {
      recs.push({
        id: 'coach-yearly-gap',
        severity: 'tip',
        badge: 'Yearly Goal',
        title: `Need ${formatMoney(Math.round(yearly.neededPerMonthToHitGoal), cur)}/mo to hit your ${formatMoney(yearly.yearlyGoal, cur)} yearly target`,
        whatWeNoticed: `Saved ${formatMoney(yearly.ytdSavings, cur)} year-to-date. At your current monthly average (${formatMoney(Math.round(yearly.avgMonthlySavings), cur)}/mo), year-end projection is ${formatMoney(Math.round(yearly.projectedYearEndSavings), cur)}.`,
        whatToDo: 'Close the yearly gap by trimming top Wants or routing extra income/bonuses straight to savings.',
        howToDoSteps: [
          {
            id: 'yg-1',
            text: 'Set a clear % cap per category on Overview so higher-spending fields stay in check.',
          },
          {
            id: 'yg-2',
            text: 'Save at least 70% of any bonus or side income you earn in higher-income months.',
          },
        ],
        potentialMonthlyImpact: Math.max(0, Math.round(yearly.neededPerMonthToHitGoal - yearly.avgMonthlySavings)),
      });
    } else {
      recs.push({
        id: 'coach-yearly-track',
        severity: 'good',
        badge: 'Yearly Goal',
        title: `Projected to reach ${formatMoney(Math.round(yearly.projectedYearEndSavings), cur)} by December`,
        whatWeNoticed: `Ahead of pace for your ${formatMoney(yearly.yearlyGoal, cur)} yearly target (${Math.round(yearly.goalProgressPct)}% saved so far).`,
        whatToDo: 'Keep logging each month’s salary and expenses so your projection stays accurate even as your monthly income varies.',
        howToDoSteps: [
          {
            id: 'ygt-1',
            text: 'Update your Savings Goal Buckets in the Yearly tab once a month.',
          },
          {
            id: 'ygt-2',
            text: 'Export an Excel backup at the end of every quarter.',
          },
        ],
        potentialMonthlyImpact: 0,
      });
    }
  }

  return recs;
}
