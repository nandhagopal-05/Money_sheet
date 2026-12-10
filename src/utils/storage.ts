import { createEmptyState } from '../data/defaults';
import type { FinanceState } from '../types/finance';

const STORAGE_KEY = 'moneysheet_ntd_state_v2';
const LEGACY_STORAGE_KEY = 'moneysheet_ntd_state_v1';

export function loadFinanceState(): FinanceState {
  try {
    // Clear legacy sample-seeded state so user starts completely fresh
    if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createEmptyState();
    }
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    const fallback = createEmptyState();

    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : fallback.transactions,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : fallback.categories,
      goals: Array.isArray(parsed.goals) ? parsed.goals : fallback.goals,
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
        completedActionIds: Array.isArray(parsed.settings?.completedActionIds)
          ? parsed.settings.completedActionIds
          : [],
      },
    };
  } catch {
    return createEmptyState();
  }
}

export function saveFinanceState(state: FinanceState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}
