import { describe, expect, it, vi } from 'vitest';
import type { NotificationService } from '../services/NotificationService';
import { type AsyncFlags, runAsyncAction } from './runAsyncAction';

function makeTarget(): AsyncFlags {
  return { loading: false, error: null };
}

function makeNotifications() {
  return { error: vi.fn(), success: vi.fn(), warning: vi.fn() } as unknown as NotificationService;
}

describe('runAsyncAction', () => {
  it('toggles loading, applies onSuccess and returns data on success', async () => {
    const target = makeTarget();
    const notifications = makeNotifications();
    let applied: number | null = null;

    const result = await runAsyncAction(target, notifications, () => Promise.resolve(42), {
      fallback: 'fail',
      onSuccess: (n) => {
        applied = n;
      },
    });

    expect(result).toBe(42);
    expect(applied).toBe(42);
    expect(target.loading).toBe(false);
    expect(target.error).toBeNull();
    expect(notifications.error).not.toHaveBeenCalled();
  });

  it('sets error, notifies and returns undefined on failure', async () => {
    const target = makeTarget();
    const notifications = makeNotifications();

    const result = await runAsyncAction(target, notifications, () => Promise.reject(new Error('boom')), {
      fallback: 'fallback message',
    });

    expect(result).toBeUndefined();
    expect(target.loading).toBe(false);
    expect(target.error).toBe('boom');
    expect(notifications.error).toHaveBeenCalledWith('boom');
  });

  it('uses the fallback message when the error has no message', async () => {
    const target = makeTarget();
    const notifications = makeNotifications();

    await runAsyncAction(target, notifications, () => Promise.reject({}), { fallback: 'fallback message' });

    expect(target.error).toBe('fallback message');
  });

  it('suppresses the toast when notify is false', async () => {
    const target = makeTarget();
    const notifications = makeNotifications();

    await runAsyncAction(target, notifications, () => Promise.reject(new Error('x')), {
      fallback: 'f',
      notify: false,
    });

    expect(notifications.error).not.toHaveBeenCalled();
    expect(target.error).toBe('x');
  });
});
