import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { MicroStep } from '../../../api/types';
import { MicroStepList, microStepKey } from './MicroStepList';

const steps: MicroStep[] = [
  { text: 'Подойти к переноске', example: 'Тихо позвать' },
  { text: 'Положить лакомство' },
];

describe('MicroStepList', () => {
  it('renders every step with its example phrase', () => {
    render(<MicroStepList steps={steps} checked={[]} onToggle={() => {}} />);

    expect(screen.getByText('Подойти к переноске')).toBeTruthy();
    expect(screen.getByText('Фраза: Тихо позвать')).toBeTruthy();
    expect(screen.getByText('Положить лакомство')).toBeTruthy();
  });

  it('emits the stable key when a step is toggled', () => {
    const onToggle = vi.fn();
    render(<MicroStepList steps={steps} checked={[]} onToggle={onToggle} />);

    fireEvent.click(screen.getByText('Подойти к переноске'));

    expect(onToggle).toHaveBeenCalledWith(microStepKey(steps[0], 0));
  });

  it('marks checked steps as pressed', () => {
    render(<MicroStepList steps={steps} checked={[microStepKey(steps[0], 0)]} onToggle={() => {}} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');
  });
});
