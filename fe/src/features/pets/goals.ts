export type GoalCode = 'walk' | 'commands' | 'routine' | 'behavior' | 'litterbox' | 'health' | 'travel';

/**
 * Цели питомца маппятся на категории/рекомендации программ, а не на tracks-каталог.
 */
export const GOAL_OPTIONS: { code: GoalCode; label: string }[] = [
  { code: 'walk', label: 'Выгул' },
  { code: 'commands', label: 'Команды' },
  { code: 'routine', label: 'Ритуалы' },
  { code: 'behavior', label: 'Поведение' },
  { code: 'litterbox', label: 'Лоток' },
  { code: 'health', label: 'Здоровье' },
  { code: 'travel', label: 'Поездки' },
];

const LABEL_BY_CODE = new Map(GOAL_OPTIONS.map((g) => [g.code, g.label]));

/** Лейбл цели по коду; неизвестный код показываем как есть (graceful). */
export const goalLabel = (code: string): string => LABEL_BY_CODE.get(code as GoalCode) ?? code;
