import { makeAutoObservable, runInAction } from 'mobx';
import { unauthorizedEvent, type PurrQuestApi } from '../../api/createApi';
import { getApiErrorMessage } from '../../api/errors';
import type { AuthUser, LoginInput, RegisterInput, ResetPasswordInput } from '../../api/types';
import type { NotificationService } from '../../shared/services/NotificationService';

export class AuthStore {
  user: AuthUser | null = null;
  initialized = false;
  loading = false;
  error: string | null = null;

  private readonly onUnauthorized = () => {
    this.requireLogin('Войдите снова, чтобы продолжить.');
  };

  constructor(
    private readonly api: PurrQuestApi,
    private readonly notifications: NotificationService,
  ) {
    makeAutoObservable<this, 'api' | 'notifications' | 'onUnauthorized'>(
      this,
      { api: false, notifications: false, onUnauthorized: false },
      { autoBind: true },
    );

    if (typeof window !== 'undefined') {
      window.addEventListener(unauthorizedEvent, this.onUnauthorized);
    }
  }

  get isAuthenticated(): boolean {
    return this.user !== null;
  }

  get canLogout(): boolean {
    return this.user !== null;
  }

  /** Напоминаем о подтверждении только при явном false (в host-режиме поле может отсутствовать). */
  get needsEmailVerification(): boolean {
    return (this.user as AuthUser | null)?.emailVerified === false;
  }

  /** Перечитать текущего пользователя (например, после возврата по ссылке verify). */
  async refreshCurrentUser(): Promise<void> {
    try {
      const user = await this.api.currentUser();
      runInAction(() => {
        this.user = user;
      });
    } catch {
      // молча: если 401 — отработает существующий unauthorized-механизм
    }
  }

  async requestPasswordReset(email: string): Promise<boolean> {
    this.loading = true;
    this.error = null;
    try {
      await this.api.forgotPassword(email);
      // Намеренно не раскрываем существование email.
      this.notifications.success('Если такой email есть, мы отправили ссылку для сброса');
      return true;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось отправить ссылку');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
      return false;
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async resetPassword(input: ResetPasswordInput): Promise<boolean> {
    this.loading = true;
    this.error = null;
    try {
      await this.api.resetPassword(input);
      this.notifications.success('Пароль обновлён — войдите с новым паролем');
      return true;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Ссылка сброса недействительна или устарела');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
      return false;
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async logout(): Promise<boolean> {
    if (!this.canLogout) {
      return false;
    }

    this.loading = true;
    this.error = null;
    try {
      await this.api.logout();
      runInAction(() => {
        this.user = null;
        this.initialized = true;
      });
      this.notifications.success('Вы вышли из PurrQuest');
      return true;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось выйти');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
      return false;
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async resendVerification(): Promise<void> {
    try {
      await this.api.resendVerification();
      this.notifications.success('Письмо с подтверждением отправлено повторно');
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error, 'Не удалось отправить письмо'));
    }
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    this.loading = true;
    try {
      const user = await this.api.currentUser();
      runInAction(() => {
        this.user = user;
        this.initialized = true;
      });
    } catch {
      runInAction(() => {
        this.user = null;
        this.initialized = true;
      });
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async login(input: LoginInput): Promise<boolean> {
    this.loading = true;
    this.error = null;
    try {
      const response = await this.api.login(input);
      runInAction(() => {
        this.user = response.user;
      });
      this.notifications.success('Добро пожаловать в PurrQuest');
      return true;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось войти');
      runInAction(() => {
        this.error = message;
        this.user = null;
      });
      this.notifications.error(message);
      return false;
    } finally {
      runInAction(() => {
        this.loading = false;
        this.initialized = true;
      });
    }
  }

  async register(input: RegisterInput): Promise<boolean> {
    this.loading = true;
    this.error = null;
    try {
      const response = await this.api.register(input);
      runInAction(() => {
        this.user = response.user;
      });
      this.notifications.success('Аккаунт создан — добро пожаловать в PurrQuest');
      return true;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось зарегистрироваться');
      runInAction(() => {
        this.error = message;
        this.user = null;
      });
      this.notifications.error(message);
      return false;
    } finally {
      runInAction(() => {
        this.loading = false;
        this.initialized = true;
      });
    }
  }

  requireLogin(message?: string): void {
    this.user = null;
    this.initialized = true;
    if (message) {
      this.notifications.warning(message);
    }
  }

  dispose(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener(unauthorizedEvent, this.onUnauthorized);
    }
  }
}
