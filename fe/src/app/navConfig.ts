import { PLUGIN_MOUNT_PATH } from './paths';

/** Пункт нижней таб-навигации. */
export type NavItem = {
  /** Сегмент пути относительно mountPath ('' — дашборд). */
  segment: string;
  label: string;
  icon: string;
  /** Показывать только контент-менеджерам. */
  adminOnly?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { segment: '', label: 'Главная', icon: '🏠' },
  { segment: 'programs', label: 'Программы', icon: '🎓' },
  { segment: 'progress', label: 'Прогресс', icon: '🌿' },
  { segment: 'rewards', label: 'Награды', icon: '⭐' },
  { segment: 'profile', label: 'Профиль', icon: '🐾' },
];

/** Абсолютный путь сегмента в SPA хоста (mountPath + segment). */
export const segmentPath = (segment: string): string =>
  segment ? `${PLUGIN_MOUNT_PATH}/${segment}` : PLUGIN_MOUNT_PATH;
