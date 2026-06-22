import { makeAutoObservable } from 'mobx';
import type { PurrQuestApi } from '../../../api/createApi';
import type { ProgressionSummary } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';
import { runAsyncAction } from '../../../shared/stores/runAsyncAction';

/** Авторитетная сводка прогрессии (GET /v1/progression). Источник для хедера. */
export class ProgressionStore {
  summary: ProgressionSummary | null = null;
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

  /** Доля прогресса внутри текущего уровня (0..100). Вычисляемое — не храним. */
  get levelProgressPct(): number {
    const s = this.summary;
    if (!s) {
      return 0;
    }
    const span = s.nextLevelXp - s.currentLevelXp;
    if (span <= 0) {
      return 100;
    }
    return Math.min(100, Math.max(0, Math.round(((s.totalXp - s.currentLevelXp) / span) * 100)));
  }

  /** Принимает свежую сводку (например, из ответа finish/bootstrap). */
  setSummary(summary: ProgressionSummary | null): void {
    this.summary = summary;
  }

  async load() {
    await runAsyncAction(this, this.notifications, () => this.api.progression(), {
      fallback: 'Не удалось загрузить прогресс',
      onSuccess: (summary) => {
        this.summary = summary;
      },
    });
  }
}
