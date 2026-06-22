import { makeAutoObservable, runInAction } from 'mobx';
import type { PurrQuestApi } from '../../../api/createApi';
import { getApiErrorMessage } from '../../../api/errors';
import type { MetricsPayload, ReportDto } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';
import { runAsyncAction } from '../../../shared/stores/runAsyncAction';

/** Поведенческие метрики питомца и отчёт для специалиста (Ф4). */
export class MetricsStore {
  payload: MetricsPayload | null = null;
  report: ReportDto | null = null;
  loading = false;
  logging = false;
  loadingReport = false;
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

  get metrics() {
    return this.payload?.metrics ?? [];
  }

  async load(petId: number) {
    await runAsyncAction(this, this.notifications, () => this.api.petMetrics(petId), {
      fallback: 'Не удалось загрузить динамику',
      onSuccess: (payload) => {
        this.payload = payload;
      },
    });
  }

  async log(petId: number, metricCode: string, value: number) {
    this.logging = true;
    try {
      const payload = await this.api.logMetric(petId, metricCode, value);
      runInAction(() => {
        this.payload = payload;
      });
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error, 'Не удалось сохранить отметку'));
    } finally {
      runInAction(() => {
        this.logging = false;
      });
    }
  }

  async loadReport(petId: number) {
    this.loadingReport = true;
    this.error = null;
    try {
      const report = await this.api.petReport(petId);
      runInAction(() => {
        this.report = report;
      });
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось собрать отчёт');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
    } finally {
      runInAction(() => {
        this.loadingReport = false;
      });
    }
  }
}
