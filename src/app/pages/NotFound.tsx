import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-navy-50 p-6">
      <section className="max-w-md rounded-xl bg-white p-8 text-center shadow-card">
        <p className="text-sm font-semibold uppercase tracking-widest text-plaza-600">404</p>
        <h1 className="mt-3 text-2xl font-bold text-navy-900">Página no encontrada</h1>
        <p className="mt-2 text-sm text-navy-500">
          La ruta que buscas no existe o fue movida.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver al inicio
        </Link>
      </section>
    </main>
  )
}
