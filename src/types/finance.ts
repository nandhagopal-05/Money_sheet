export type TransactionType = 'income' | 'expense';
export type ExpenseBucket = 'need' | 'want';

export interface CategoryConfig {
  id: string;
  name: string;
  type: TransactionType;
  bucket?: ExpenseBucket;
  monthlyBudget: number;
  color: string;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  paymentMethod: string;
  recurring: boolean;
  note: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedSoFar: number;
  monthlyAllocation: number;
  priority: 'high' | 'medium' | 'low';
}

export type CurrencyCode = 'TWD' | 'USD' | 'SGD' | 'MYR';

export interface AppSettings {
  currencyCode: CurrencyCode;
  yearlySavingsGoal: number;
  targetSavingsRate: number; // percentage e.g. 25
  expectedMonthlyIncome: number;
  paydayDay: number;
  completedActionIds: string[];
}

export interface FinanceState {
  transactions: Transaction[];
  categories: CategoryConfig[];
  goals: SavingsGoal[];
  settings: AppSettings;
}

export interface MonthSummary {
  monthKey: string; // YYYY-MM
  monthIndex: number; // 0..11
  label: string;
  income: number;
  expenses: number;
  needs: number;
  wants: number;
  netSavings: number;
  savingsRate: number; // 0..100
  cumulativeSavings: number;
  transactionCount: number;
}

export interface CoachRecommendation {
  id: string;
  severity: 'critical' | 'warning' | 'good' | 'tip';
  badge: string;
  title: string;
  whatWeNoticed: string;
  whatToDo: string;
  howToDoSteps: { id: string; text: string }[];
  potentialMonthlyImpact: number;
}

