import { useEffect, type ReactNode } from 'react';

/**
 * Единая модалка/шит для плагина: оверлей, шапка с заголовком и крестиком,
 * прокручиваемое тело и липкий футер для кнопок (с отступом от контента).
 * Доступность: role=dialog, aria-modal, закрытие по Esc и клику по оверлею.
 */
export function Modal({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="pq-overlay fixed inset-0 z-40 flex items-end justify-center bg-brown-ink/40 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="pq-sheet flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-cream sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
          <h2 className="text-xl font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ivory text-brown-ink/70 shadow"
          >
            ✕
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">{children}</div>

        {footer ? (
          <footer className="border-t border-border/60 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
