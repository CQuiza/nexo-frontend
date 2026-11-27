import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-navy-900 p-4">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(31,138,112,0.3),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(47,111,237,0.22),transparent_40%)]" />
      <div className="relative w-full max-w-md">
        {children}
        <div className="mt-4 flex justify-center gap-4 text-xs text-navy-300">
          <Link to="/" className="hover:text-white">
            Volver al portal
          </Link>
          <Link to="/login" className="hover:text-white">
            Acceso de organización
          </Link>
        </div>
      </div>
    </main>
  )
}
