import type { PluginHost } from '@polymorph/plugin-sdk';
import { createApi, type PurrQuestApi } from '../../api/createApi';
import { AchievementStore } from '../../features/achievements/stores/AchievementStore';
import { AssessmentStore } from '../../features/assessment/stores/AssessmentStore';
import { JournalStore } from '../../features/journal/stores/JournalStore';
import { MetricsStore } from '../../features/metrics/stores/MetricsStore';
import { PetStore } from '../../features/pets/stores/PetStore';
import { ProgramStore } from '../../features/programs/stores/ProgramStore';
import { ProgressionStore } from '../../features/progression/stores/ProgressionStore';
import { SessionStore } from '../../features/session/stores/SessionStore';
import { NotificationService } from '../../shared/services/NotificationService';
import { AuthStore } from './AuthStore';
import { BootstrapStore } from './BootstrapStore';
import { Invalidator, type DataKey } from './Invalidator';

/**
 * Корневой MobX-контейнер плагина: host, api-клиент, нотификации и доменные stores.
 */
export class RootStore {
  readonly host: PluginHost;
  readonly api: PurrQuestApi;
  readonly notifications: NotificationService;
  readonly authStore: AuthStore;
  readonly bootstrapStore: BootstrapStore;
  readonly sessionStore: SessionStore;
  readonly progressionStore: ProgressionStore;
  readonly programStore: ProgramStore;
  readonly petStore: PetStore;
  readonly achievementStore: AchievementStore;
  readonly assessmentStore: AssessmentStore;
  readonly metricsStore: MetricsStore;
  readonly journalStore: JournalStore;
  private readonly invalidator = new Invalidator();

  constructor(host: PluginHost) {
    this.host = host;
    this.api = createApi(host);
    this.notifications = new NotificationService(host);
    this.authStore = new AuthStore(this.api, this.notifications);
    this.bootstrapStore = new BootstrapStore(this.api, this.notifications);
    this.sessionStore = new SessionStore(this.api, this.notifications);
    this.progressionStore = new ProgressionStore(this.api, this.notifications);
    this.programStore = new ProgramStore(this.api, this.notifications);
    this.achievementStore = new AchievementStore(this.api, this.notifications);
    this.assessmentStore = new AssessmentStore(this.api, this.notifications);
    this.metricsStore = new MetricsStore(this.api, this.notifications);
    this.journalStore = new JournalStore(this.api, this.notifications);
    this.petStore = new PetStore(this.api, this.notifications, () =>
      this.invalidate('bootstrap', 'progression', 'achievements', 'journal'),
    );

    // Регистрируем загрузчики серверного состояния под ключами инвалидации.
    this.invalidator.register('bootstrap', () => this.bootstrapStore.load());
    this.invalidator.register('progression', () => this.progressionStore.load());
    this.invalidator.register('achievements', () => this.achievementStore.load());
    this.invalidator.register('journal', () => this.journalStore.load());
    this.invalidator.register('pets', () => this.petStore.load());
    this.invalidator.register('programs', () => this.programStore.loadList());
  }

  get user() {
    return this.authStore.user;
  }

  /** Перезагрузить серверное состояние по ключам после мутации (finish/enroll/activate). */
  invalidate(...keys: DataKey[]): Promise<void> {
    return this.invalidator.invalidate(...keys);
  }

  dispose(): void {
    this.authStore.dispose();
  }
}
