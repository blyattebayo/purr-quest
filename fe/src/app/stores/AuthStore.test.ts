import { describe, expect, it, vi } from 'vitest';
import type { PurrQuestApi } from '../../api/createApi';
import type { AuthUser } from '../../api/types';
import type { NotificationService } from '../../shared/services/NotificationService';
import { AuthStore } from './AuthStore';

function makeStore(user: AuthUser | null, api: Partial<PurrQuestApi> = {}) {
  const notifications = { success: vi.fn(), error: vi.fn(), warning: vi.fn() } as unknown as NotificationService;
  const store = new AuthStore(api as PurrQuestApi, notifications);
  store.user = user;
  return { store, notifications };
}

describe('AuthStore email verification', () => {
  it('напоминает о верификации только при явном emailVerified === false', () => {
    expect(makeStore({ id: 1, email: 'a@b.c', emailVerified: false }).store.needsEmailVerification).toBe(true);
    expect(makeStore({ id: 1, email: 'a@b.c', emailVerified: true }).store.needsEmailVerification).toBe(false);
    // поле отсутствует (host-режим) — не напоминаем
    expect(makeStore({ id: 1, email: 'a@b.c' }).store.needsEmailVerification).toBe(false);
  });

  it('resendVerification сообщает об успехе', async () => {
    const { store, notifications } = makeStore(
      { id: 1, email: 'a@b.c', emailVerified: false },
      { resendVerification: vi.fn().mockResolvedValue(undefined) },
    );

    await store.resendVerification();

    expect(notifications.success).toHaveBeenCalledOnce();
    expect(notifications.error).not.toHaveBeenCalled();
  });

  it('resendVerification сообщает об ошибке', async () => {
    const { store, notifications } = makeStore(
      { id: 1, email: 'a@b.c', emailVerified: false },
      { resendVerification: vi.fn().mockRejectedValue(new Error('boom')) },
    );

    await store.resendVerification();

    expect(notifications.error).toHaveBeenCalledOnce();
  });

  it('logout очищает standalone-пользователя', async () => {
    const logout = vi.fn().mockResolvedValue(undefined);
    const { store, notifications } = makeStore(null, { logout });
    store.user = { id: 1, email: 'a@b.c', name: 'Алекс' };

    await expect(store.logout()).resolves.toBe(true);

    expect(logout).toHaveBeenCalledOnce();
    expect(store.user).toBeNull();
    expect(notifications.success).toHaveBeenCalledOnce();
  });

  it('logout работает и для host-user через core auth', async () => {
    const logout = vi.fn().mockResolvedValue(undefined);
    const { store } = makeStore({ id: 1, email: 'a@b.c', name: 'Host User' }, { logout });

    await expect(store.logout()).resolves.toBe(true);

    expect(logout).toHaveBeenCalledOnce();
    expect(store.user).toBeNull();
  });
});
