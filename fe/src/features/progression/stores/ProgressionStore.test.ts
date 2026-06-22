import { describe, expect, it, vi } from 'vitest';
import type { PurrQuestApi } from '../../../api/createApi';
import type { ProgressionSummary } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';
import { ProgressionStore } from './ProgressionStore';

const summary: ProgressionSummary = {
  level: 2,
  totalXp: 175,
  currentLevelXp: 100,
  nextLevelXp: 250,
  streakDays: 3,
  longestStreakDays: 5,
  weekActivity: [],
};

function makeStore(api: Partial<PurrQuestApi>) {
  const notifications = { error: vi.fn() } as unknown as NotificationService;
  return new ProgressionStore(api as PurrQuestApi, notifications);
}

describe('ProgressionStore', () => {
  it('levelProgressPct считает долю внутри уровня', async () => {
    const store = makeStore({ progression: vi.fn().mockResolvedValue(summary) });
    await store.load();

    // (175 - 100) / (250 - 100) = 50%
    expect(store.levelProgressPct).toBe(50);
  });

  it('без сводки прогресс = 0', () => {
    const store = makeStore({});
    expect(store.levelProgressPct).toBe(0);
  });

  it('setSummary обновляет вычисляемое', () => {
    const store = makeStore({});
    store.setSummary({ ...summary, totalXp: 100 });
    expect(store.levelProgressPct).toBe(0);
  });
});
