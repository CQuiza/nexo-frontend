import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { usePublicPortal } from '@/features/public/api'
import { useAuth, usePlatformAuth } from '@/features/auth/auth-context'
import { BrandMark } from '@/shared/ui/BrandMark'

const links = [
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/mapa', label: 'Visor' },
  { to: '/tableros', label: 'Tableros' },
  { to: '/desarrolladores', label: 'API' },
]

const resources = [
  { to: '/desarrolladores', label: 'Desarrolladores' },
  { to: '/legal', label: 'Legal' },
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
  const contact = portal.data?.legal.contact ?? ''
  const accessLinks = [
    ...(tenantAuth.isAuthenticated ? [{ to: '/gestion/catalogo', label: 'Gestión' }] : []),
    ...(platformAuth.isAuthenticated ? [{ to: '/admin/tenants', label: 'Consola' }] : []),
  ]
  if (accessLinks.length === 0) accessLinks.push({ to: '/login', label: 'Ingresar' })

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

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
    <div className="theme-canvas min-h-screen bg-canvas text-ink-900">
      <aside className="theme-dark fixed inset-y-0 left-0 z-40 hidden w-[236px] flex-col bg-ink-900 text-canvas lg:flex">
        <div className="flex flex-1 flex-col overflow-y-auto px-[22px] py-7">
          <Link to="/" className="flex items-center gap-3" aria-label="NEXO, inicio">
            <span className="grid h-10 w-10 shrink-0 place-items-center bg-canvas text-ink-900">
              <BrandMark size={20} />
            </span>
            <span className="font-display text-lg font-bold tracking-[0.12em]">NEXO</span>
          </Link>

          <p className="mt-3.5 max-w-[9.5rem] text-[11px] uppercase leading-relaxed tracking-[0.04em] text-canvas/60">
            Plataforma on-prem de datos territoriales
          </p>

          {name !== 'NEXO' ? (
            <div className="mt-4 flex items-center gap-2.5 border-t border-canvas/15 pt-3.5">
              {logo ? (
                <img src={logo} alt={name} className="h-7 w-7 object-contain" />
              ) : null}
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-canvas/40">
                  Portal de
                </p>
                <p className="truncate text-[11px] font-semibold text-canvas/80">{name}</p>
              </div>
            </div>
          ) : null}

          <nav className="mt-[42px] flex flex-col" aria-label="Navegación pública">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `group flex items-center gap-2.5 py-2.5 text-[13px] transition-colors ${
                    isActive ? 'text-sand' : 'text-canvas/70 hover:text-sand'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 transition-colors ${
                        isActive ? 'bg-sand' : 'bg-canvas/40 group-hover:bg-sand'
                      }`}
                    />
                    {link.label}
                  </>
                )}
              </NavLink>
            ))}

            <p className="mt-7 text-[9px] font-bold uppercase tracking-[0.16em] text-canvas/40">
              Recursos
            </p>
            <div className="mt-2 flex flex-col border-t border-canvas/15 pt-2">
              {resources.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `py-2 text-[12px] transition-colors ${
                      isActive ? 'text-sand' : 'text-canvas/60 hover:text-sand'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
          </nav>
        </div>

        <div className="px-[22px] pb-7">
          <div aria-hidden="true" className="mb-4 h-px bg-canvas/20" />
          <div className="flex flex-col gap-2">
            {accessLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="inline-flex h-9 items-center justify-center border border-canvas/25 px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-canvas transition-colors hover:border-sand hover:text-sand"
              >
                {link.label}
              </Link>
            ))}
          </div>
          {contact ? (
            <p className="mt-4 break-words text-[11px] leading-relaxed text-canvas/60">{contact}</p>
          ) : null}
          <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.14em] text-canvas/40">
            Instalación on-prem
          </p>
        </div>
      </aside>

      <header className="sticky top-0 z-40 border-b border-ink-900/25 bg-canvas lg:hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <Link to="/" className="flex items-center gap-2.5" aria-label="NEXO, inicio">
            <span className="grid h-8 w-8 place-items-center bg-ink-900 text-sand">
              <BrandMark size={16} />
            </span>
            <span className="font-display text-base font-bold tracking-[0.12em]">NEXO</span>
          </Link>
          <div className="flex items-center gap-2">
            {logo ? <img src={logo} alt={name} className="h-7 w-7 object-contain" /> : null}
            <button
              type="button"
              className="grid h-9 w-9 place-items-center border border-ink-900/30 text-ink-900"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={menuOpen}
            >
              <Menu className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/60"
            onClick={() => setMenuOpen(false)}
            aria-label="Cerrar menú"
          />
          <aside className="theme-dark absolute inset-y-0 left-0 flex w-[292px] flex-col overflow-y-auto bg-ink-900 px-6 py-6 text-canvas shadow-plate">
            <div className="flex items-center justify-between gap-3">
              <Link to="/" className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center bg-canvas text-ink-900">
                  <BrandMark size={18} />
                </span>
                <span className="font-display text-base font-bold tracking-[0.12em]">NEXO</span>
              </Link>
              <button
                type="button"
                className="grid h-9 w-9 place-items-center border border-canvas/25 text-canvas"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <p className="mt-4 text-[10px] uppercase leading-relaxed tracking-[0.04em] text-canvas/60">
              Plataforma on-prem de datos territoriales
            </p>
            {name !== 'NEXO' ? (
              <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-canvas/40">
                Portal de {name}
              </p>
            ) : null}

            <nav className="mt-8 flex flex-col" aria-label="Navegación pública móvil">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 border-b border-canvas/10 py-3 text-[13px] font-semibold ${
                      isActive ? 'text-sand' : 'text-canvas/75'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 shrink-0 ${isActive ? 'bg-sand' : 'bg-canvas/40'}`}
                      />
                      {link.label}
                    </>
                  )}
                </NavLink>
              ))}
              <p className="mt-6 text-[9px] font-bold uppercase tracking-[0.16em] text-canvas/40">
                Recursos
              </p>
              {resources.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `border-b border-canvas/10 py-2.5 text-[12px] ${
                      isActive ? 'text-sand' : 'text-canvas/60'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-auto pt-8">
              <div aria-hidden="true" className="mb-4 h-px bg-canvas/20" />
              <div className="flex flex-col gap-2">
                {accessLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="inline-flex h-9 items-center justify-center border border-canvas/25 px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-canvas"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              {contact ? (
                <p className="mt-4 break-words text-[11px] leading-relaxed text-canvas/60">
                  {contact}
                </p>
              ) : null}
              <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.14em] text-canvas/40">
                Instalación on-prem
              </p>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-screen flex-col lg:pl-[236px]">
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
                  Integración, gobernanza y publicación de datos territoriales sobre una sola
                  versión aprobada.
                </p>
              </div>

              <nav aria-label="Explorar">
                <p className="micro">Explorar</p>
                <ul className="mt-3 space-y-2 border-t border-ink-900/20 pt-3 text-[12px]">
                  {links.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className="text-ink-600 transition-colors hover:text-ink-900"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <nav aria-label="Recursos">
                <p className="micro">Recursos</p>
                <ul className="mt-3 space-y-2 border-t border-ink-900/20 pt-3 text-[12px]">
                  {resources.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className="text-ink-600 transition-colors hover:text-ink-900"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <a href="/redoc" className="text-ink-600 transition-colors hover:text-ink-900">
                      OpenAPI
                    </a>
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
    </div>
  )
}
