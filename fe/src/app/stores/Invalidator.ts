/**
 * Координатор инвалидации серверного состояния. Вместо ручных цепочек
 * `void aStore.load(); void bStore.load(); …` после мутаций (finish/enroll/activate)
 * сторы регистрируют загрузчик под ключом, а вызывающий просит обновить нужные
 * ключи одним вызовом `invalidate('progression', 'bootstrap', …)`. Ключи дедупятся,
 * незарегистрированные — безопасно игнорируются.
 */
export type DataKey =
  | 'bootstrap'
  | 'progression'
  | 'achievements'
  | 'journal'
  | 'pets'
  | 'programs';

export class Invalidator {
  private readonly loaders = new Map<DataKey, () => Promise<void>>();

  register(key: DataKey, loader: () => Promise<void>): void {
    this.loaders.set(key, loader);
  }

  /** Перезагружает данные по указанным ключам (дедуп). Параллельно, не падает на одном. */
  async invalidate(...keys: DataKey[]): Promise<void> {
    const unique = [...new Set(keys)];
    await Promise.all(
      unique.map((key) => {
        const loader = this.loaders.get(key);
        return loader ? loader() : Promise.resolve();
      }),
    );
  }
}
