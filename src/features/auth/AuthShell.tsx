import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/shared/ui/BrandMark'

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="theme-canvas relative grid min-h-screen place-items-center overflow-hidden bg-canvas px-4 py-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-ink-900" />
      <div className="pointer-events-none absolute inset-x-0 top-1.5 h-0.5 bg-gold" />

      <div className="relative w-full max-w-md">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center bg-ink-900 text-sand">
            <BrandMark size={16} />
          </span>
          <span className="font-display text-sm font-bold tracking-[0.12em] text-ink-900">NEXO</span>
        </div>        {children}

        <div className="mt-5 flex justify-between gap-4 border-t border-ink-900/25 pt-3 text-[11px] font-semibold text-ink-500">
          <Link to="/" className="transition-colors hover:text-ink-900">
            Volver al portal
          </Link>
          <Link to="/login" className="transition-colors hover:text-ink-900">
            Acceso de organización
          </Link>
        </div>
      </div>
    </main>
  )
}
