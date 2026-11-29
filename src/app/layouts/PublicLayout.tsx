import { useEffect, useState } from 'react'
import { BookOpen, Database, LayoutDashboard, MapPinned, Menu, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { usePublicPortal } from '@/features/public/api'
import { useAuth, usePlatformAuth } from '@/features/auth/auth-context'
import { BrandMark } from '@/shared/ui/BrandMark'

const links = [
  { to: '/catalogo', label: 'Catálogo', icon: Database },
  { to: '/mapa', label: 'Visor', icon: MapPinned },
  { to: '/tableros', label: 'Tableros', icon: LayoutDashboard },
  { to: '/api', label: 'API', icon: BookOpen },
]

export function PublicLayout() {
  const portal = usePublicPortal()
  const tenantAuth = useAuth()
  const platformAuth = usePlatformAuth()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const branding = portal.data?.tenant.branding
  const name = branding?.name ?? 'NEXO'
  const logo = branding?.logo_url
  const accessLinks = [
    ...(tenantAuth.isAuthenticated ? [{ to: '/gestion/catalogo', label: 'Gestión' }] : []),
    ...(platformAuth.isAuthenticated ? [{ to: '/admin/tenants', label: 'Consola' }] : []),
  ]
  if (accessLinks.length === 0) accessLinks.push({ to: '/login', label: 'Ingresar' })

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!branding?.favicon_url) return
    let icon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!icon) {
      icon = document.createElement('link')
      icon.rel = 'icon'
      document.head.appendChild(icon)
    }
    icon.href = branding.favicon_url
  }, [branding?.favicon_url])

  return (
    <div className="theme-canvas flex min-h-screen flex-col bg-canvas text-ink-900">
      <header className="relative z-40 border-b border-ink-900/25 bg-canvas">
        <div className="mx-auto flex max-w-shell items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label="NEXO, inicio">
            {logo ? (
              <img src={logo} alt={name} className="h-9 w-9 object-contain" />
            ) : (
              <span className="grid h-9 w-9 shrink-0 place-items-center bg-ink-900 text-sand">
                <BrandMark size={18} />
              </span>
            )}
            <span>
              <span className="block font-display text-base font-bold leading-none tracking-[0.12em] text-ink-900">
                NEXO
              </span>
              <span className="mt-1 block text-[9.5px] font-bold uppercase leading-none tracking-[0.16em] text-ink-500">
                {name === 'NEXO' ? 'Datos abiertos' : name}
              </span>
            </span>
          </Link>

          <nav className="hidden items-stretch gap-6 md:flex" aria-label="Navegación pública">
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center border-b-2 py-2 text-[11px] font-bold uppercase tracking-[0.13em] transition-colors ${
                    isActive
                      ? 'border-ink-900 text-ink-900'
                      : 'border-transparent text-ink-500 hover:border-sand-deep hover:text-ink-900'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">
              {accessLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="inline-flex h-9 items-center border border-ink-900/40 px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-900 transition-colors hover:border-ink-900 hover:bg-ink-900 hover:text-canvas"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <button
              type="button"
              className="grid h-9 w-9 place-items-center border border-ink-900/30 text-ink-900 md:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div className="absolute inset-x-0 top-full border-b border-ink-900/25 bg-canvas px-5 pb-5 pt-2 md:hidden">
            <nav className="flex flex-col" aria-label="Navegación pública móvil">
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 border-b border-ink-900/15 py-3 text-[12px] font-bold uppercase tracking-[0.1em] ${
                      isActive ? 'text-ink-900' : 'text-ink-500'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-wrap gap-2">
              {accessLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="inline-flex h-9 items-center border border-ink-900/40 px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-900"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-ink-900/25 bg-canvas">
        <div className="mx-auto max-w-shell px-5 pb-6 pt-8 sm:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center bg-ink-900 text-sand">
                  <BrandMark size={16} />
                </span>
                <span className="font-display text-sm font-bold tracking-[0.12em]">NEXO</span>
              </div>
              <p className="mt-3 max-w-[34ch] text-[11.5px] leading-relaxed text-ink-500">
                Integración, gobernanza y publicación de datos territoriales sobre una sola versión
                aprobada.
              </p>
            </div>

            <nav aria-label="Explorar">
              <p className="micro">Explorar</p>
              <ul className="mt-3 space-y-2 border-t border-ink-900/20 pt-3 text-[12px]">
                {links.map(({ to, label }) => (
                  <li key={to}>
                    <Link to={to} className="text-ink-600 transition-colors hover:text-ink-900">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Recursos">
              <p className="micro">Recursos</p>
              <ul className="mt-3 space-y-2 border-t border-ink-900/20 pt-3 text-[12px]">
                <li>
                  <Link to="/desarrolladores" className="text-ink-600 transition-colors hover:text-ink-900">
                    Desarrolladores
                  </Link>
                </li>
                <li>
                  <a href="/redoc" className="text-ink-600 transition-colors hover:text-ink-900">
                    OpenAPI
                  </a>
                </li>
                <li>
                  <Link to="/legal" className="text-ink-600 transition-colors hover:text-ink-900">
                    Privacidad y términos
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-ink-900/25 pt-4 text-[10.5px] uppercase tracking-[0.12em] text-ink-500 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 NEXO</span>
            <span>{name} · Portal de datos abiertos</span>
            <span>Instalación on-prem</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
