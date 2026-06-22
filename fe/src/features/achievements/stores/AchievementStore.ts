import { makeAutoObservable } from 'mobx';
import type { PurrQuestApi } from '../../../api/createApi';
import type { AchievementDto } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';
import { runAsyncAction } from '../../../shared/stores/runAsyncAction';

/** Альбом стикеров-достижений активного питомца. */
export class AchievementStore {
  album: AchievementDto[] = [];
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

  get earnedCount(): number {
    return this.album.filter((a) => a.earned).length;
  }

  async load() {
    await runAsyncAction(this, this.notifications, () => this.api.achievements(), {
      fallback: 'Не удалось загрузить стикеры',
      onSuccess: (album) => {
        this.album = album;
      },
    });
  }
}
