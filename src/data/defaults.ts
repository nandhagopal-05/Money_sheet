import type { AppSettings, CategoryConfig, FinanceState } from '../types/finance';

export const PAYMENT_METHODS = [
  'Cash',
  'Line Pay / JKO',
  'Credit Card',
  'Debit / Bank',
  'EasyCard / iPass',
];

export const DEFAULT_CATEGORIES: CategoryConfig[] = [
  // Income
  { id: 'cat-salary', name: 'Salary', type: 'income', monthlyBudget: 0, color: '#059669' },
  { id: 'cat-freelance', name: 'Side / Freelance', type: 'income', monthlyBudget: 0, color: '#10b981' },
  { id: 'cat-bonus', name: 'Bonus / Dividend', type: 'income', monthlyBudget: 0, color: '#34d399' },
  { id: 'cat-other-in', name: 'Other Income', type: 'income', monthlyBudget: 0, color: '#6ee7b7' },
  // Expense - Needs
  { id: 'cat-housing', name: 'Rent / Housing', type: 'expense', bucket: 'need', monthlyBudget: 0, color: '#3b82f6' },
  { id: 'cat-food', name: 'Food & Groceries', type: 'expense', bucket: 'need', monthlyBudget: 0, color: '#f59e0b' },
  { id: 'cat-transport', name: 'Transport / MRT', type: 'expense', bucket: 'need', monthlyBudget: 0, color: '#6366f1' },
  { id: 'cat-utilities', name: 'Bills & Phone', type: 'expense', bucket: 'need', monthlyBudget: 0, color: '#0ea5e9' },
  { id: 'cat-health', name: 'Health & Insurance', type: 'expense', bucket: 'need', monthlyBudget: 0, color: '#14b8a6' },
  // Expense - Wants
  { id: 'cat-dining', name: 'Dining Out & Drinks', type: 'expense', bucket: 'want', monthlyBudget: 0, color: '#f97316' },
  { id: 'cat-shopping', name: 'Shopping & Gear', type: 'expense', bucket: 'want', monthlyBudget: 0, color: '#ec4899' },
  { id: 'cat-subs', name: 'Subscriptions', type: 'expense', bucket: 'want', monthlyBudget: 0, color: '#8b5cf6' },
  { id: 'cat-travel', name: 'Travel & Fun', type: 'expense', bucket: 'want', monthlyBudget: 0, color: '#e11d48' },
  { id: 'cat-other-ex', name: 'Misc / Family', type: 'expense', bucket: 'want', monthlyBudget: 0, color: '#64748b' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  currencyCode: 'TWD',
  yearlySavingsGoal: 0,
  targetSavingsRate: 20,
  expectedMonthlyIncome: 0,
  paydayDay: 5,
  completedActionIds: [],
};

export function createEmptyState(): FinanceState {
  return {
    transactions: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    goals: [],
    settings: { ...DEFAULT_SETTINGS, completedActionIds: [] },
  };
}
