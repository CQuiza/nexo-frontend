import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/shared/ui/BrandMark'

export function NotFound() {
  return (
    <main className="theme-canvas grid min-h-screen place-items-center bg-canvas p-6">
      <section className="w-full max-w-md border border-line bg-surface p-8 text-center shadow-plate">
        <span className="mx-auto grid h-10 w-10 place-items-center bg-ink-900 text-sand">
          <BrandMark size={20} />
        </span>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-gold">404</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">Página no encontrada</h1>
        <p className="mt-2 text-[13px] text-ink-500">La ruta que buscas no existe o fue movida.</p>
        <Link
          to="/"
          className="mt-6 inline-flex h-10 items-center gap-2 border border-ink-900 bg-ink-900 px-4 text-[11px] font-bold uppercase tracking-[0.1em] text-canvas transition-colors hover:bg-ink-950"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver al inicio
        </Link>
      </section>
    </main>
  )
}
