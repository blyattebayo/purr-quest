/**
 * Семантические коды иконок из контента (program.icon, achievement.emoji) →
 * эмодзи. Контент хранит коды ('basket'), а не эмодзи, чтобы потом можно было
 * заменить на SVG-набор без правки данных. Если пришёл уже готовый эмодзи или
 * неизвестный код — возвращаем как есть (dev-фикстуры на эмодзи продолжают работать).
 */
const GLYPHS: Record<string, string> = {
  basket: '🧺',
  home: '🏠',
  candle: '🕯️',
  car: '🚗',
  paw: '🐾',
  stop: '🛑',
  star: '⭐',
  walk: '🚶',
  target: '🎯',
  heart: '❤️',
  broom: '🧹',
  scratch: '🐾',
  droplet: '💧',
  leaf: '🌿',
  handshake: '🤝',
  feather: '🪶',
  cat: '🐱',
  graduate: '🎓',
};

/**
 * Резолвит код иконки в эмодзи. Известный код → эмодзи; готовый эмодзи (не-ASCII)
 * пропускаем как есть; неизвестный ASCII-«код» (напр. новая категория с бэка) НЕ
 * рисуем сырым текстом на месте иконки — отдаём fallback-эмодзи (F9).
 */
export function glyph(code?: string | null, fallback = '🐾'): string {
  if (!code) {
    return fallback;
  }
  const mapped = GLYPHS[code];
  if (mapped) {
    return mapped;
  }
  // Идентификатор из ASCII-слов/дефисов — это незамапленный код, а не эмодзи.
  return /^[\w-]+$/.test(code) ? fallback : code;
}
