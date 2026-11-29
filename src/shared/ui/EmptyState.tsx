import type { ReactNode } from 'react'

interface Props {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: Props) {
  return (
    <div className="border border-dashed border-line bg-surface p-8 text-center">
      <h2 className="font-display text-lg font-bold text-ink-900">{title}</h2>
      {description ? <p className="mx-auto mt-2 max-w-measure text-[13px] text-ink-500">{description}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  )
}
