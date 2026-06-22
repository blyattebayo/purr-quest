import { makeAutoObservable, runInAction } from 'mobx';
import type { PurrQuestApi } from '../../../api/createApi';
import { getApiErrorMessage } from '../../../api/errors';
import type { AttemptHistoryDto } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';
import { runAsyncAction } from '../../../shared/stores/runAsyncAction';

export class JournalStore {
  attempts: AttemptHistoryDto[] = [];
  loading = false;
  saving = false;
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

  async load(petId?: number): Promise<void> {
    await runAsyncAction(this, this.notifications, () => this.api.attemptHistory(petId), {
      fallback: 'Не удалось загрузить журнал',
      onSuccess: (attempts) => {
        this.attempts = attempts;
      },
    });
  }

  async saveNote(attemptId: number, journalNote: string): Promise<boolean> {
    this.saving = true;
    try {
      const updated = await this.api.updateAttemptNote(attemptId, journalNote);
      runInAction(() => {
        this.attempts = this.attempts.map((attempt) => (attempt.id === attemptId ? updated : attempt));
      });
      this.notifications.success('Заметка сохранена');
      return true;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error, 'Не удалось сохранить заметку'));
      return false;
    } finally {
      runInAction(() => {
        this.saving = false;
      });
    }
  }
}
