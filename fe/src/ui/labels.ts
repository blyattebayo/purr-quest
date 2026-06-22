/** Локализованные ярлыки категорий программ (вместо сырых кодов в UI). */
const CATEGORY_LABELS: Record<string, string> = {
  travel: 'Поездки',
  walk: 'Выгул',
  behavior: 'Поведение',
  commands: 'Команды',
  routine: 'Ритуалы',
  litterbox: 'Лоток',
  health: 'Здоровье',
  social: 'Социализация',
};

export function categoryLabel(code?: string | null): string {
  if (!code) {
    return '';
  }
  return CATEGORY_LABELS[code] ?? code;
}

/** Русское согласование числительного: forms = [1, 2–4, 5+]. */
export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

export const stagesWord = (n: number) => plural(n, ['этап', 'этапа', 'этапов']);
export const blocksWord = (n: number) => plural(n, ['блок', 'блока', 'блоков']);
export const pointsWord = (n: number) => plural(n, ['пункт', 'пункта', 'пунктов']);
export const weeksWord = (n: number) => plural(n, ['неделя', 'недели', 'недель']);
export const daysWord = (n: number) => plural(n, ['день', 'дня', 'дней']);

/** Единая подпись позиции в программе: «Этап N из M». */
export function stagePosition(stageNumber: number, stagesTotal: number): string {
  return `Этап ${Math.max(1, stageNumber)} из ${stagesTotal}`;
}

/**
 * Человекочитаемый портрет из профиля ассессмента (характер модалкой больше
 * не собирается — источник истины это ассессмент).
 */
export function profileTraits(
  p: { fear_level?: number; sociability?: number; energy?: number } | null | undefined,
): string[] {
  if (!p) return [];
  const traits: string[] = [];
  const fear = p.fear_level ?? 5;
  const soc = p.sociability ?? 5;
  const energy = p.energy ?? 5;
  if (fear >= 7) traits.push('тревожный');
  else if (fear <= 3) traits.push('спокойный');
  if (soc >= 7) traits.push('общительный');
  else if (soc <= 3) traits.push('сдержанный');
  if (energy >= 7) traits.push('энергичный');
  else if (energy <= 3) traits.push('размеренный');
  return traits;
}

/** Локализация сложности программы (без англицизмов в UI). */
export function difficultyLabel(code?: string | null): string {
  return {
    easy: 'просто',
    medium: 'средне',
    hard: 'сложно',
  }[code ?? ''] ?? (code ?? '');
}
