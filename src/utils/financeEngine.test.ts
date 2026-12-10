import { describe, expect, it } from 'vitest';
import { createEmptyState } from '../data/defaults';
import {
  computeMonthInsights,
  computeYearlyOverview,
  generateCoachPlan,
} from './financeEngine';
import { formatMoney } from './format';

describe('formatMoney', () => {
  it('formats NTD without decimals by default', () => {
    expect(formatMoney(65000, 'TWD')).toBe('NT$65,000');
    expect(formatMoney(-1250, 'TWD')).toBe('-NT$1,250');
  });
});

describe('financeEngine', () => {
  it('starts completely clean with zero transactions and zero goals', () => {
    const state = createEmptyState();
    expect(state.transactions).toHaveLength(0);
    expect(state.goals).toHaveLength(0);

    const insights = computeMonthInsights(state, '2026-12', new Date(2026, 11, 10));
    expect(insights.income).toBe(0);
    expect(insights.expenses).toBe(0);
    expect(insights.expensePctOfIncome).toBe(0);
    expect(insights.categoryUsage.every((u) => u.usagePctOfIncome === 0)).toBe(true);
  });

  it('calculates field usage % dynamically from each month’s variable income', () => {
    const state = createEmptyState();
    state.transactions = [
      {
        id: '1',
        date: '2026-01-05',
        type: 'income',
        category: 'Salary',
        description: 'Jan Salary',
        amount: 50000,
        paymentMethod: 'Debit / Bank',
        recurring: true,
        note: '',
      },
      {
        id: '2',
        date: '2026-01-06',
        type: 'expense',
        category: 'Rent / Housing',
        description: 'Rent',
        amount: 10000,
        paymentMethod: 'Debit / Bank',
        recurring: true,
        note: '',
      },
      {
        id: '3',
        date: '2026-02-05',
        type: 'income',
        category: 'Salary',
        description: 'Feb Salary',
        amount: 80000,
        paymentMethod: 'Debit / Bank',
        recurring: true,
        note: '',
      },
      {
        id: '4',
        date: '2026-02-06',
        type: 'expense',
        category: 'Rent / Housing',
        description: 'Rent',
        amount: 10000,
        paymentMethod: 'Debit / Bank',
        recurring: true,
        note: '',
      },
    ];

    const jan = computeMonthInsights(state, '2026-01', new Date(2026, 0, 15));
    const feb = computeMonthInsights(state, '2026-02', new Date(2026, 1, 15));

    const janRent = jan.categoryUsage.find((c) => c.category.name === 'Rent / Housing');
    const febRent = feb.categoryUsage.find((c) => c.category.name === 'Rent / Housing');

    expect(janRent?.usagePctOfIncome).toBeCloseTo(20, 4);
    expect(febRent?.usagePctOfIncome).toBeCloseTo(12.5, 4);
    expect(jan.expensePctOfIncome).toBeCloseTo(20, 4);
    expect(feb.expensePctOfIncome).toBeCloseTo(12.5, 4);
  });

  it('computes 12-month yearly summary, over-cap detection, and coach steps', () => {
    const state = createEmptyState();
    state.settings.yearlySavingsGoal = 240000;
    const diningCat = state.categories.find((c) => c.name === 'Dining Out & Drinks');
    if (diningCat) diningCat.monthlyBudget = 5000;

    state.transactions = [
      {
        id: '1',
        date: '2026-01-05',
        type: 'income',
        category: 'Salary',
        description: 'Jan Salary',
        amount: 60000,
        paymentMethod: 'Debit / Bank',
        recurring: true,
        note: '',
      },
      {
        id: '2',
        date: '2026-01-10',
        type: 'expense',
        category: 'Dining Out & Drinks',
        description: 'Eating out',
        amount: 20000,
        paymentMethod: 'Cash',
        recurring: false,
        note: '',
      },
      {
        id: '3',
        date: '2026-02-05',
        type: 'income',
        category: 'Salary',
        description: 'Feb Salary',
        amount: 60000,
        paymentMethod: 'Debit / Bank',
        recurring: true,
        note: '',
      },
      {
        id: '4',
        date: '2026-02-12',
        type: 'expense',
        category: 'Rent / Housing',
        description: 'Rent',
        amount: 16000,
        paymentMethod: 'Debit / Bank',
        recurring: true,
        note: '',
      },
    ];

    const yearly = computeYearlyOverview(state, 2026, new Date(2026, 1, 15));
    expect(yearly.ytdIncome).toBe(120000);
    expect(yearly.ytdExpenses).toBe(36000);
    expect(yearly.ytdSavings).toBe(84000);
    expect(yearly.months[0].netSavings).toBe(40000);
    expect(yearly.months[1].cumulativeSavings).toBe(84000);

    const coach = generateCoachPlan(state, '2026-01', yearly, new Date(2026, 0, 20));
    expect(coach.some((r) => r.badge === 'Over Cap')).toBe(true);
    expect(coach.some((r) => r.howToDoSteps.length >= 2)).toBe(true);
  });
});
