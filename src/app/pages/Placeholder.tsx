import { Construction } from 'lucide-react'
import { Link } from 'react-router-dom'

interface Props {
  title: string
  description: string
}

export function Placeholder({ title, description }: Props) {
  return (
    <section className="rounded-xl bg-white p-6 shadow-card">
      <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        <Construction className="h-3.5 w-3.5" aria-hidden />
        En construcción
      </span>
      <h2 className="mt-4 text-xl font-bold text-navy-900">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-navy-500">{description}</p>
      <p className="mt-4 text-sm text-navy-400">
        La estructura y el shell están listos. Esta capacidad se implementa en una fase
        posterior del plan.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-md border border-navy-200 px-3 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
      >
        Volver al portal
      </Link>
    </section>
  )
}
