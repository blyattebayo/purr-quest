import { describe, expect, it } from 'vitest';
import { glyph } from './glyph';

describe('glyph (F9)', () => {
  it('maps a known code to its emoji', () => {
    expect(glyph('basket')).toBe('🧺');
    expect(glyph('paw')).toBe('🐾');
  });

  it('passes a ready emoji through unchanged', () => {
    expect(glyph('🎓')).toBe('🎓');
  });

  it('returns the fallback for an unknown ASCII code instead of raw text', () => {
    expect(glyph('aggression')).toBe('🐾');
    expect(glyph('new_category', '🎓')).toBe('🎓');
  });

  it('returns the fallback for empty input', () => {
    expect(glyph(undefined)).toBe('🐾');
    expect(glyph(null)).toBe('🐾');
  });
});
