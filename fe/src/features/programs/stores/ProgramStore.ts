import { makeAutoObservable, runInAction } from 'mobx';
import type { PurrQuestApi } from '../../../api/createApi';
import { getApiErrorMessage } from '../../../api/errors';
import type { ProgramDetailDto, ProgramSummaryDto } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';

/** Каталог программ и текущая открытая программа (деталь) + запись (Ф2). */
export class ProgramStore {
  list: ProgramSummaryDto[] = [];
  detail: ProgramDetailDto | null = null;
  loadingList = false;
  loadingDetail = false;
  enrolling = false;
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

  async loadList() {
    this.loadingList = true;
    this.error = null;
    try {
      const list = await this.api.programs();
      runInAction(() => {
        this.list = list;
      });
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось загрузить программы');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
    } finally {
      runInAction(() => {
        this.loadingList = false;
      });
    }
  }

  async loadDetail(code: string) {
    // Переключение на ДРУГУЮ программу — сбрасываем прежнюю деталь, чтобы консьюмеры
    // не читали чужие данные между запросами (на тот же код не сбрасываем — иначе
    // мигание спиннером при рефреше после enroll) (F10).
    if (this.detail && this.detail.code !== code) {
      this.detail = null;
    }
    this.loadingDetail = true;
    this.error = null;
    try {
      const detail = await this.api.program(code);
      runInAction(() => {
        this.detail = detail;
      });
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось загрузить программу');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
    } finally {
      runInAction(() => {
        this.loadingDetail = false;
      });
    }
  }

  /** Записывает активного питомца на программу и перезагружает деталь. */
  async enroll(code: string): Promise<boolean> {
    this.enrolling = true;
    try {
      await this.api.enrollProgram(code);
      await this.loadDetail(code);
      this.notifications.success('Питомец записан на программу');
      return true;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось записаться на программу');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
      return false;
    } finally {
      runInAction(() => {
        this.enrolling = false;
      });
    }
  }
}
