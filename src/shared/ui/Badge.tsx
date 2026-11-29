import type { ReactNode } from 'react'
import { cn } from './cn'

type Tone = 'neutral' | 'sand' | 'success' | 'info' | 'warning' | 'danger'

interface Props {
  children: ReactNode
  tone?: Tone
  /** `pill` solo para estados; `square` para etiquetas y licencias. */
  shape?: 'pill' | 'square'
  className?: string
}

const tones: Record<Tone, string> = {
  neutral: 'border-line bg-ink-50 text-ink-600',
  sand: 'border-sand bg-sand text-ink-900',
  success: 'border-success/30 bg-success/10 text-success',
  info: 'border-info/30 bg-info/10 text-info',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  danger: 'border-danger/30 bg-danger/10 text-danger',
}

export function Badge({ children, tone = 'neutral', shape = 'pill', className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]',
        shape === 'pill' ? 'rounded-full' : 'rounded-none',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
