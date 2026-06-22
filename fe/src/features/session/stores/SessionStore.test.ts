import { describe, expect, it, vi } from 'vitest';
import type { PurrQuestApi } from '../../../api/createApi';
import type { AttemptDto, FinishResponse } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';
import { SessionStore } from './SessionStore';

const attempt = { id: 42, programCode: 'carrier_friends', stageCode: 'carrier_home', blockCode: 'carrier_voluntary_entry', status: 'running' } as unknown as AttemptDto;
const finish: FinishResponse = {
  result: 'completed',
  xp: 15,
  outcome: 'calm',
  coaching: null,
  masteredDrill: false,
  graduated: [],
  unlocked: [],
  attempt: { ...attempt, status: 'completed', finishedAt: '2026-06-13T00:00:00Z' } as unknown as AttemptDto,
};

function makeStore(api: Partial<PurrQuestApi>) {
  const notifications = { error: vi.fn() } as unknown as NotificationService;
  return new SessionStore(api as PurrQuestApi, notifications);
}

describe('SessionStore', () => {
  it('старт возвращает id попытки и кеширует её', async () => {
    const store = makeStore({ startAttempt: vi.fn().mockResolvedValue(attempt) });
    const id = await store.start('carrier_friends', 'carrier_home', 'carrier_voluntary_entry');

    expect(id).toBe(42);
    expect(store.attempt?.id).toBe(42);
  });

  it('финиш сохраняет результат для RewardModal и передаёт заметку', async () => {
    const finishAttempt = vi.fn().mockResolvedValue(finish);
    const store = makeStore({ finishAttempt });
    const payload = { outcome: 'calm' as const, journalNote: 'Подошёл спокойно.' };
    const result = await store.finish(42, payload);

    expect(result?.xp).toBe(15);
    expect(store.finishResult?.xp).toBe(15);
    expect(store.attempt?.status).toBe('completed');
    expect(finishAttempt).toHaveBeenCalledWith(42, payload);
  });

  it('финиш идемпотентен: повторный вызов не шлёт второй запрос (F8)', async () => {
    const finishAttempt = vi.fn().mockResolvedValue(finish);
    const store = makeStore({ finishAttempt });

    await store.finish(42, { outcome: 'calm' });
    const second = await store.finish(42, { outcome: 'stressed' }); // повторный тап/модалка

    expect(finishAttempt).toHaveBeenCalledTimes(1);
    expect(second?.xp).toBe(15); // вернулся уже сохранённый результат
  });

  it('clearFinish сбрасывает результат', async () => {
    const store = makeStore({ finishAttempt: vi.fn().mockResolvedValue(finish) });
    await store.finish(42, { outcome: 'calm' });
    store.clearFinish();

    expect(store.finishResult).toBeNull();
  });
});
