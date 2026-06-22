import type { ReactNode } from 'react';
import { PaperCard } from './PaperCard';

/** Единый пустой/информационный стейт: эмодзи + текст + опц. действие. */
export function EmptyState({
  emoji = '🐾',
  title,
  text,
  action,
}: {
  emoji?: string;
  title?: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <PaperCard wobble={1} className="p-6 text-center">
      <div className="text-4xl">{emoji}</div>
      {title ? <p className="mt-3 font-bold">{title}</p> : null}
      <p className="mt-1 text-sm text-brown-ink/60">{text}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </PaperCard>
  );
}
