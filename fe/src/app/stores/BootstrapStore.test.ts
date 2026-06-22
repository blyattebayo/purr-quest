import { describe, expect, it, vi } from 'vitest';
import type { PurrQuestApi } from '../../api/createApi';
import type { BootstrapPayload } from '../../api/types';
import type { NotificationService } from '../../shared/services/NotificationService';
import { BootstrapStore } from './BootstrapStore';

function makeStore(api: Partial<PurrQuestApi>) {
  const notifications = { error: vi.fn() } as unknown as NotificationService;
  return new BootstrapStore(api as PurrQuestApi, notifications);
}

const payload = { pets: [], featureFlags: { canManageContent: false } } as unknown as BootstrapPayload;

describe('BootstrapStore.failed (F1)', () => {
  it('is not failed before any load', () => {
    const store = makeStore({});
    expect(store.failed).toBe(false);
    expect(store.ready).toBe(false);
  });

  it('reports failed when the load rejects and there is no payload', async () => {
    const store = makeStore({ bootstrap: vi.fn().mockRejectedValue(new Error('network')) });
    await store.load();

    expect(store.failed).toBe(true);
    expect(store.ready).toBe(false);
  });

  it('clears failed and becomes ready after a successful (re)load', async () => {
    const bootstrap = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(payload);
    const store = makeStore({ bootstrap });

    await store.load();
    expect(store.failed).toBe(true);

    await store.load(); // retry
    expect(store.failed).toBe(false);
    expect(store.ready).toBe(true);
  });
});
