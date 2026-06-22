/** Спиннер загрузки в фирменном стиле. */
export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-brown-ink/60" role="status" aria-live="polite">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-beige/50 border-t-orange-reward" />
      {label ? <span className="text-sm font-bold">{label}</span> : <span className="sr-only">Загрузка</span>}
    </div>
  );
}
