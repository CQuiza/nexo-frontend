import type { ReactNode } from 'react'
import { cn } from './cn'

interface Props {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  display?: boolean
  className?: string
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
  display = true,
  className,
}: Props) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div>
        {eyebrow ? <p className="micro">{eyebrow}</p> : null}
        <h2
          className={cn(
            'mt-2 text-2xl leading-[1.1] text-ink-900',
            display ? 'font-display font-bold tracking-[-0.02em]' : 'font-sans font-bold',
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className="measure mt-2 text-[14px] leading-relaxed text-ink-600">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
