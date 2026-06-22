import type { ReactNode } from 'react';

/** Единый заголовок экрана: опц. кнопка назад, надзаголовок, заголовок, действие справа. */
export function PageHeader({
  eyebrow,
  title,
  onBack,
  right,
}: {
  eyebrow?: string;
  title: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {onBack ? (
          <button
            onClick={onBack}
            aria-label="Назад"
            className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ivory shadow"
          >
            ←
          </button>
        ) : null}
        <div className="min-w-0">
          {eyebrow ? <p className="text-sm text-brown-ink/60">{eyebrow}</p> : null}
          <h1 className="text-2xl font-bold leading-tight">{title}</h1>
        </div>
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}
