import type { PluginHost } from '@polymorph/plugin-sdk';

export class NotificationService {
  constructor(private readonly host: PluginHost) {}

  success(message: string) {
    this.host.notifications?.success(message);
  }

  warning(message: string) {
    this.host.notifications?.warning(message);
  }

  error(message: string) {
    this.host.notifications?.error(message);
  }
}
