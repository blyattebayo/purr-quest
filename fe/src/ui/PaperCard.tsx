import type { ReactNode } from 'react';

const WOBBLE = { 0: '', 1: 'wobble-1', 2: 'wobble-2', 3: 'wobble-3' } as const;

/** Бумажная карточка-скрапбук: слоистая тень, опц. «скотч» и наклон. */
export function PaperCard({
  children,
  tape = false,
  wobble = 0,
  className = '',
  onClick,
}: {
  children: ReactNode;
  tape?: boolean;
  wobble?: 0 | 1 | 2 | 3;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`paper-card relative ${WOBBLE[wobble]} ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {tape ? <span className="tape-strip" /> : null}
      {children}
    </div>
  );
}
