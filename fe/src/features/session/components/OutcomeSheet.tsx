import { useState } from 'react';
import type { QuestOutcome } from '../../../api/types';
import { Modal } from '../../../ui/Modal';

const OUTCOMES: { value: QuestOutcome; emoji: string; title: string; hint: string }[] = [
  { value: 'calm', emoji: '😌', title: 'Спокойно', hint: 'Был расслаблен и уверен' },
  { value: 'cautious', emoji: '🤔', title: 'С осторожностью', hint: 'Справились, но с трудом' },
  { value: 'refused', emoji: '🙅', title: 'Отказался', hint: 'Не захотел продолжать' },
  { value: 'stressed', emoji: '🙀', title: 'Стресс', hint: 'Сильное напряжение' },
];

/**
 * Bottom-sheet выбора реакции питомца + заметка в журнал. Заметка локальна —
 * наружу уходит только при выборе реакции. Вынесен из SessionPlayer (F3),
 * на общей ui/Modal (Esc + aria-modal).
 */
export function OutcomeSheet({
  finishing,
  onSelect,
  onClose,
}: {
  finishing: boolean;
  onSelect: (outcome: QuestOutcome, note: string) => void;
  onClose: () => void;
}) {
  const [note, setNote] = useState('');

  return (
    <Modal title="Как отреагировал питомец?" onClose={onClose}>
      <p className="text-xs text-brown-ink/60">
        Только calm двигает mastery, но любая честная остановка полезна для адаптации.
      </p>
      <label className="mt-4 block text-left">
        <span className="text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">Заметка в журнал</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Например, спокойно подошёл к переноске два раза"
          maxLength={500}
          className="mt-1.5 min-h-20 w-full rounded-2xl border border-border bg-ivory px-3 py-2 text-sm outline-none ring-orange-reward focus:ring-2"
        />
      </label>
      <div className="mt-4 grid grid-cols-2 gap-3 pb-2">
        {OUTCOMES.map((o) => (
          <button
            key={o.value}
            onClick={() => onSelect(o.value, note)}
            disabled={finishing}
            className="flex flex-col items-center gap-1 rounded-2xl border-2 border-border bg-ivory p-3 text-center transition-all hover:border-sage hover:bg-sage/10 disabled:opacity-50"
          >
            <span className="text-3xl">{o.emoji}</span>
            <span className="text-sm font-bold">{o.title}</span>
            <span className="text-[11px] text-brown-ink/60">{o.hint}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
