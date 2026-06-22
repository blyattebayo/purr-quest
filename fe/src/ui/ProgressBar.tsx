/** Полоса прогресса в стиле макета (XP/скиллы). */
export function ProgressBar({
  percent,
  className = '',
  barClassName = 'bg-orange-reward',
  height = 'h-3',
}: {
  percent: number;
  className?: string;
  barClassName?: string;
  height?: string;
}) {
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <div className={`${height} w-full overflow-hidden rounded-full bg-beige/40 ring-1 ring-inset ring-border ${className}`}>
      <div className={`h-full rounded-full ${barClassName}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}
