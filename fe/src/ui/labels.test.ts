import { describe, expect, it } from 'vitest';
import { pointsWord } from './labels';

describe('pointsWord', () => {
  it('согласует слово "пункт" с числительным', () => {
    expect(pointsWord(1)).toBe('пункт');
    expect(pointsWord(2)).toBe('пункта');
    expect(pointsWord(5)).toBe('пунктов');
    expect(pointsWord(21)).toBe('пункт');
  });
});
