import { makeAutoObservable } from 'mobx';
import type { PurrQuestApi } from '../../api/createApi';
import type {
  BootstrapPayload,
  HabitCard,
  PetDto,
  PlanDto,
  ProgressionSummaryDto,
} from '../../api/types';
import type { NotificationService } from '../../shared/services/NotificationService';
import { runAsyncAction } from '../../shared/stores/runAsyncAction';

/**
 * Источник стартовых данных приложения (GET /v1/bootstrap): пользователь,
 * питомцы, next action, привычки, сводка прогрессии и feature-флаги.
 */
export class BootstrapStore {
  payload: BootstrapPayload | null = null;
  loading = false;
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

  get ready(): boolean {
    return this.payload !== null;
  }

  /** Загрузка провалилась и данных нет — гейт должен показать ошибку с «Повторить», а не вечный спиннер (F1). */
  get failed(): boolean {
    return this.error !== null && this.payload === null;
  }

  get pets(): PetDto[] {
    return this.payload?.pets ?? [];
  }

  get plan(): PlanDto | null {
    return this.payload?.plan ?? null;
  }

  get habits(): HabitCard[] {
    return this.payload?.habits ?? [];
  }

  get needsAssessment(): boolean {
    return this.payload?.needsAssessment ?? false;
  }

  get progression(): ProgressionSummaryDto {
    return this.payload?.progression ?? null;
  }

  get canManageContent(): boolean {
    return this.payload?.featureFlags?.canManageContent ?? false;
  }

  async load() {
    await runAsyncAction(this, this.notifications, () => this.api.bootstrap(), {
      fallback: 'Не удалось загрузить PurrQuest',
      onSuccess: (payload) => {
        this.payload = payload;
      },
    });
  }
}
