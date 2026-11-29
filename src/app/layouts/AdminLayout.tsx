import { Globe2, LogOut, ScrollText } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { usePlatformAuth } from '@/features/auth/auth-context'
import { BrandMark } from '@/shared/ui/BrandMark'
import { useDocumentTitle } from '@/shared/seo/useDocumentTitle'

const items = [
  { to: '/admin/tenants', label: 'Tenants', icon: Globe2 },
  { to: '/admin/auditoria', label: 'Auditoría', icon: ScrollText },
]

export function AdminLayout() {
  const auth = usePlatformAuth()
  useDocumentTitle('Consola · NEXO')

  return (
    <div className="theme-dark flex min-h-screen bg-ink-950 text-canvas">
      <aside className="hidden w-[236px] flex-col border-r border-white/10 bg-ink-950 lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <span className="grid h-9 w-9 place-items-center bg-sand text-ink-950">
            <BrandMark size={18} />
          </span>
          <div>
            <p className="font-display text-sm font-bold leading-none tracking-[0.12em]">NEXO</p>
            <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.15em] text-ink-400">
              Consola
            </p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-5" aria-label="Navegación de administración">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 border-l-2 px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                  isActive
                    ? 'border-sand bg-sand text-ink-950'
                    : 'border-transparent text-ink-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 px-5 py-4">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-400">
            Plataforma
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
            Administración de tenants y auditoría global.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-400">
              Administración
            </p>
            <h1 className="text-base font-bold">Consola de plataforma</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-[11px] font-semibold text-canvas">
                {auth.user?.full_name ?? auth.user?.email}
              </span>
              <span className="block text-[10px] text-ink-400">{auth.user?.email}</span>
            </span>
            <button
              type="button"
              onClick={() => void auth.logout()}
              className="grid h-9 w-9 place-items-center border border-white/20 text-ink-200 transition-colors hover:border-sand hover:text-sand"
              aria-label="Cerrar sesión de plataforma"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-5 text-canvas">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
