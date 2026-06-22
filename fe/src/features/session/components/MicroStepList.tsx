import type { MicroStep } from '../../../api/types';

/** Ключ шага (стабилен в рамках попытки): индекс + текст. */
export function microStepKey(step: MicroStep, index: number): string {
  return `${index}:${step.text}`;
}

/**
 * Чек-лист микрошагов дрилла. Презентационный — отмеченные ключи и переключение
 * приходят сверху. Вынесен из SessionPlayer (F3).
 */
export function MicroStepList({
  steps,
  checked,
  onToggle,
}: {
  steps: MicroStep[];
  checked: string[];
  onToggle: (key: string) => void;
}) {
  return (
    <>
      <h3 className="mt-6 text-base font-bold">Шаги</h3>
      <ol className="mt-3 list-none space-y-3 pl-0">
        {steps.map((step, i) => {
          const key = microStepKey(step, i);
          const isDone = checked.includes(key);
          return (
            <li key={key}>
              <button
                onClick={() => onToggle(key)}
                aria-pressed={isDone}
                className={`flex w-full items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-all ${
                  isDone ? 'border-sage bg-sage/15' : 'border-border bg-ivory'
                }`}
              >
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-extrabold ${
                    isDone ? 'border-sage bg-sage text-primary-foreground' : 'border-border bg-parchment text-brown-ink/50'
                  }`}
                >
                  {isDone ? '✓' : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{step.text}</span>
                  {step.example ? <span className="mt-1 block text-xs text-brown-ink/60">Фраза: {step.example}</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
