import type { ReactNode } from 'react';

export type StickerColor = 'yellow' | 'sage' | 'coral' | 'blue' | 'orange' | 'beige';

const BG: Record<StickerColor, string> = {
  yellow: 'bg-yellow-warm text-brown-ink',
  sage: 'bg-sage text-primary-foreground',
  coral: 'bg-coral text-primary-foreground',
  blue: 'bg-dusty-blue text-primary-foreground',
  orange: 'bg-orange-reward text-primary-foreground',
  beige: 'bg-beige text-brown-ink',
};

/** Стикер-пилюля со скруглением и фирменной тенью (из макета). */
export function Sticker({
  children,
  color = 'yellow',
  rotate = -3,
  className = '',
}: {
  children: ReactNode;
  color?: StickerColor;
  rotate?: number;
  className?: string;
}) {
  return (
    <span
      style={{ transform: `rotate(${rotate}deg)` }}
      className={`inline-flex items-center gap-1 rounded-full border-2 border-ivory px-3 py-1 text-xs font-extrabold shadow-[0_3px_0_-1px_oklch(0.5_0.03_60_/_0.25),0_6px_10px_-4px_oklch(0.4_0.04_60_/_0.3)] ${BG[color]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Дорожка лапок-индикатор прогресса/шагов. */
export function PawTrail({ count = 5, filled = 2 }: { count?: number; filled?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} className={`text-base transition-all ${i < filled ? 'scale-110 opacity-100' : 'opacity-30'}`}>
          🐾
        </span>
      ))}
    </div>
  );
}
