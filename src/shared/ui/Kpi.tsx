import type { ReactNode } from 'react'
import { cn } from './cn'

interface Props {
  label: string
  value: ReactNode
  detail?: string
  className?: string
}

/** Cifra editorial: regla, etiqueta micro y número en serif. */
export function Kpi({ label, value, detail, className }: Props) {
  return (
    <div className={cn('border-t border-ink-900/30 pt-3', className)}>
      <p className="micro">{label}</p>
      <p className="mt-1.5 font-display text-3xl font-bold leading-none text-ink-900">{value}</p>
      {detail ? <p className="mt-1.5 text-[11px] text-ink-500">{detail}</p> : null}
    </div>
  )
}
