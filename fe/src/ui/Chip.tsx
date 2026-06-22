import type { ReactNode } from 'react';

/**
 * Переключаемый чип (выбор характера/целей, фильтр категорий). Тап-таргет ≥44px,
 * aria-pressed для доступности, видимые active/inactive в «бумажном» стиле.
 */
export function Chip({
  selected,
  onClick,
  children,
  className = '',
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border-2 px-4 py-2 text-xs font-extrabold transition-colors ${
        selected
          ? 'border-orange-reward bg-orange-reward text-primary-foreground shadow-[0_3px_0_-1px_oklch(0.55_0.15_55)]'
          : 'border-border bg-ivory text-brown-ink/70 hover:border-orange-reward/50'
      } ${className}`}
    >
      {children}
    </button>
  );
}
