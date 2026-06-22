import { describe, expect, it } from 'vitest';
import type { AssessmentOption } from '../api/types';
import { assessmentProgressPercent, nextMultiSelection } from './AssessmentPage';

const options: AssessmentOption[] = [
  { value: 'litterbox', label: 'Лоток / метки' },
  { value: 'aggression', label: 'Агрессия / укусы' },
  { value: 'none', label: 'Ничего особенного' },
];

describe('AssessmentPage helpers', () => {
  it('считает прогресс по отображаемому шагу', () => {
    expect(assessmentProgressPercent(0, 4)).toBe(25);
    expect(assessmentProgressPercent(3, 4)).toBe(100);
    expect(assessmentProgressPercent(0, 0)).toBe(0);
  });

  it('делает вариант "ничего" взаимоисключающим в мультивыборе', () => {
    expect(nextMultiSelection(options, ['litterbox'], 'none')).toEqual(['none']);
    expect(nextMultiSelection(options, ['none'], 'aggression')).toEqual(['aggression']);
    expect(nextMultiSelection(options, ['none'], 'none')).toEqual([]);
  });
});
