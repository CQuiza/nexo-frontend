import type { ReactNode } from 'react'

interface Props {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: Props) {
  return (
    <div className="rounded-xl border border-dashed border-navy-200 bg-white p-8 text-center">
      <h2 className="text-base font-bold text-navy-900">{title}</h2>
      {description ? <p className="mt-2 text-sm text-navy-500">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
