import type { ButtonHTMLAttributes } from 'react'
import { cn } from './cn'

type Variant = 'primary' | 'brand' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
}

const base =
  'inline-flex items-center justify-center gap-2 border font-bold uppercase tracking-[0.1em] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40'

const variants: Record<Variant, string> = {
  primary: 'border-ink-900 bg-ink-900 text-canvas hover:border-ink-950 hover:bg-ink-950',
  brand: 'border-sand bg-sand text-ink-900 hover:border-sand-deep hover:bg-sand-deep',
  secondary:
    'border-ink-900/40 bg-transparent text-ink-900 hover:border-ink-900 hover:bg-ink-900/[0.05]',
  ghost: 'border-transparent text-ink-600 hover:bg-ink-900/[0.05] hover:text-ink-900',
  danger: 'border-danger bg-danger text-white hover:border-red-700 hover:bg-red-700',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-[10.5px]',
  md: 'h-10 px-4 text-[11.5px]',
  lg: 'h-12 px-6 text-[13px]',
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  ...props
}: Props) {
  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <span
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      ) : null}
      {children}
    </button>
  )
}
