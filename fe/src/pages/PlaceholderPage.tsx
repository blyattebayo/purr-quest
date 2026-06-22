import { PaperCard } from '../ui/PaperCard';

/** Заглушка ещё не реализованных экранов (наполняются в следующих блоках). */
export function PlaceholderPage({ title, block }: { title: string; block: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <PaperCard wobble={1} className="mt-5 p-6 text-center">
        <div className="text-4xl">🐾</div>
        <p className="mt-3 text-sm text-brown-ink/60">Появится в {block}.</p>
      </PaperCard>
    </div>
  );
}
