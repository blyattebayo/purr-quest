import { runInAction } from 'mobx';
import { getApiErrorMessage } from '../../api/errors';
import type { NotificationService } from '../services/NotificationService';

/** Стор с флагами загрузки/ошибки — общий контракт для раннера. */
export interface AsyncFlags {
  loading: boolean;
  error: string | null;
}

interface RunOptions<T> {
  /** Сообщение по умолчанию, если из ошибки не удалось извлечь текст. */
  fallback: string;
  /** Применить успешный результат к стору (выполняется внутри runInAction). */
  onSuccess?: (data: T) => void;
  /** Показывать ли тост об ошибке (по умолчанию да). */
  notify?: boolean;
}

/**
 * Единый раннер асинхронной загрузки для MobX-сторов (F4). Выставляет
 * loading/error, на ошибке извлекает сообщение и шлёт нотификацию, в finally
 * снимает loading. Возвращает данные или undefined при ошибке. Убирает
 * повторяющийся try/catch/finally + runInAction из каждого стора.
 */
export async function runAsyncAction<T>(
  target: AsyncFlags,
  notifications: NotificationService,
  request: () => Promise<T>,
  options: RunOptions<T>,
): Promise<T | undefined> {
  runInAction(() => {
    target.loading = true;
    target.error = null;
  });
  try {
    const data = await request();
    runInAction(() => {
      options.onSuccess?.(data);
    });
    return data;
  } catch (error) {
    const message = getApiErrorMessage(error, options.fallback);
    runInAction(() => {
      target.error = message;
    });
    if (options.notify !== false) {
      notifications.error(message);
    }
    return undefined;
  } finally {
    runInAction(() => {
      target.loading = false;
    });
  }
}
