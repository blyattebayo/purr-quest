import { makeAutoObservable, runInAction } from 'mobx';
import type { PurrQuestApi } from '../../../api/createApi';
import { getApiErrorMessage } from '../../../api/errors';
import type { PetDto, PetInput } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';
import { runAsyncAction } from '../../../shared/stores/runAsyncAction';

/** Питомцы пользователя (мультикот) и активный питомец. */
export class PetStore {
  pets: PetDto[] = [];
  loaded = false;
  loading = false;
  saving = false;
  error: string | null = null;

  constructor(
    private readonly api: PurrQuestApi,
    private readonly notifications: NotificationService,
    private readonly onChanged?: () => Promise<void>,
  ) {
    makeAutoObservable<this, 'api' | 'notifications' | 'onChanged'>(
      this,
      { api: false, notifications: false, onChanged: false },
      { autoBind: true },
    );
  }

  get activePet(): PetDto | null {
    if (!Array.isArray(this.pets) || this.pets.length === 0) {
      return null;
    }
    return this.pets.find((p) => p.isActive) ?? this.pets[0] ?? null;
  }

  get hasPets(): boolean {
    return Array.isArray(this.pets) && this.pets.length > 0;
  }

  /** Первичная загрузка питомцев провалилась — гейт показывает ошибку с «Повторить» (F1). */
  get failed(): boolean {
    return this.error !== null && !this.loaded;
  }

  async load() {
    await runAsyncAction(this, this.notifications, () => this.api.pets(), {
      fallback: 'Не удалось загрузить питомцев',
      onSuccess: (pets) => {
        this.pets = Array.isArray(pets) ? pets : [];
        this.loaded = true;
      },
    });
  }

  async create(input: PetInput): Promise<boolean> {
    return this.mutate(() => this.api.createPet(input), 'Питомец добавлен');
  }

  async update(id: number, input: PetInput): Promise<boolean> {
    return this.mutate(() => this.api.updatePet(id, input), 'Профиль обновлён');
  }

  async activate(id: number): Promise<boolean> {
    return this.mutate(() => this.api.activatePet(id));
  }

  async remove(id: number): Promise<boolean> {
    return this.mutate(() => this.api.deletePet(id), 'Питомец убран из активных');
  }

  private async mutate(action: () => Promise<unknown>, successMessage?: string): Promise<boolean> {
    this.saving = true;
    try {
      await action();
      if (successMessage) {
        this.notifications.success(successMessage);
      }
      await this.load();
      await this.onChanged?.();
      return true;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error, 'Не удалось сохранить'));
      return false;
    } finally {
      runInAction(() => {
        this.saving = false;
      });
    }
  }
}
