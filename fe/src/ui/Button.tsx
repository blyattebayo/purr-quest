import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

const VARIANT: Record<Variant, string> = {
  primary:
    'bg-orange-reward text-primary-foreground shadow-[0_6px_0_-1px_oklch(0.55_0.15_55),0_14px_20px_-8px_oklch(0.5_0.15_55_/_0.5)] active:translate-y-0.5',
  secondary: 'bg-ivory text-brown-ink shadow-[0_4px_0_-1px_oklch(0.85_0.03_75)] active:translate-y-0.5',
  ghost: 'bg-transparent text-brown-ink/70',
};

/** Кнопка в стиле макета (3D-тень, скругление). */
export function PqButton({
  children,
  variant = 'primary',
  block = false,
  loading = false,
  disabled,
  className = '',
  ...props
}: {
  children: ReactNode;
  variant?: Variant;
  block?: boolean;
  loading?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`rounded-3xl px-6 py-3.5 text-base font-extrabold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT[variant]} ${block ? 'block w-full text-center' : ''} ${className}`}
    >
      {loading ? '…' : children}
    </button>
  );
}
