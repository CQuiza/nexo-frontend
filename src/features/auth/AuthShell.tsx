import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import nexoTerritorio from '@/assets/nexo-territorio.jpg'
import { brandDocumentTitle, publicTabBrand } from '@/features/public/brand'
import { useDocumentTitle } from '@/shared/seo/useDocumentTitle'
import { BrandMark } from '@/shared/ui/BrandMark'

export function AuthShell({ children }: { children: ReactNode }) {
  useDocumentTitle(brandDocumentTitle('Acceso', publicTabBrand()))

  return (
    <main className="theme-canvas relative grid min-h-screen place-items-center overflow-hidden bg-ink-950 px-4 py-10">
      <img
        src={nexoTerritorio}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover grayscale contrast-[1.05]"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-ink-950/75" />
      <div aria-hidden="true" className="absolute inset-0 bg-sand/15 mix-blend-overlay" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/50 to-ink-950/20"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-sand" />

      <div className="relative w-full max-w-md">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sand"
          aria-label="NEXO, volver al portal"
        >
          <span className="grid h-8 w-8 place-items-center bg-canvas text-ink-900">
            <BrandMark size={16} />
          </span>
          <span className="font-display text-sm font-bold tracking-[0.12em] text-canvas">
            NEXO
          </span>
        </Link>

        {children}

        <p className="mt-4 text-[8.5px] uppercase tracking-[0.1em] text-canvas/40">
          Foto: Denys Nevozhai / Unsplash
        </p>
      </div>
    </main>
  )
}
