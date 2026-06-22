import { makeAutoObservable, runInAction } from 'mobx';
import type { PurrQuestApi } from '../../../api/createApi';
import { getApiErrorMessage } from '../../../api/errors';
import type { AttemptDto, FinishAttemptInput, FinishResponse } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';

/**
 * Управляет жизненным циклом попытки на стороне клиента: старт, отправка
 * событий, идемпотентный финиш. Локальное UI-состояние плеера (шаги, таймеры,
 * поля) живёт в самом компоненте и сбрасывается через React key по attemptId —
 * сюда не тащим.
 */
export class SessionStore {
  starting = false;
  finishing = false;
  attempt: AttemptDto | null = null;
  finishResult: FinishResponse | null = null;
  error: string | null = null;

  constructor(
    private readonly api: PurrQuestApi,
    private readonly notifications: NotificationService,
  ) {
    makeAutoObservable<this, 'api' | 'notifications'>(
      this,
      { api: false, notifications: false },
      { autoBind: true },
    );
  }

  /** Стартует попытку, возвращает её id (или null при ошибке). */
  async start(programCode: string, stageCode: string, blockCode: string): Promise<number | null> {
    this.starting = true;
    this.error = null;
    try {
      const attempt = await this.api.startAttempt({ programCode, stageCode, blockCode });
      runInAction(() => {
        this.attempt = attempt;
      });
      return attempt.id;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось начать действие');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
      return null;
    } finally {
      runInAction(() => {
        this.starting = false;
      });
    }
  }

  async loadAttempt(id: number): Promise<void> {
    try {
      const attempt = await this.api.getAttempt(id);
      runInAction(() => {
        this.attempt = attempt;
      });
    } catch (error) {
      runInAction(() => {
        this.error = getApiErrorMessage(error, 'Попытка не найдена');
      });
    }
  }

  async finish(id: number, payload: FinishAttemptInput): Promise<FinishResponse | null> {
    // Клиентская идемпотентность (F8): не отправляем повторно, пока запрос в полёте
    // или результат уже получен (двойной тап / повторное открытие модалки реакции).
    if (this.finishing || this.finishResult !== null) {
      return this.finishResult;
    }
    this.finishing = true;
    try {
      const finished = await this.api.finishAttempt(id, payload);
      runInAction(() => {
        this.finishResult = finished;
        this.attempt = finished.attempt;
      });
      return finished;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось завершить действие');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
      return null;
    } finally {
      runInAction(() => {
        this.finishing = false;
      });
    }
  }

  clearFinish(): void {
    this.finishResult = null;
  }
}
