import { describe, expect, it } from 'vitest';
import { localDateIso } from './ProgressPage';

describe('localDateIso', () => {
  it('форматирует локальную дату без UTC-сдвига', () => {
    expect(localDateIso(new Date(2026, 5, 16, 23, 30))).toBe('2026-06-16');
  });
});
