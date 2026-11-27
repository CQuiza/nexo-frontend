import { useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import {
  useMarkAllRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotifications,
} from './api'

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const unread = useUnreadNotifications()
  const list = useNotifications(8)
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllRead()
  const count = unread.data?.unread ?? 0

  async function openNotification(id: string, href: string | null, read: boolean) {
    if (!read) await markRead.mutateAsync(id)
    setOpen(false)
    if (href) navigate(href)
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative grid h-9 w-9 place-items-center rounded-full bg-navy-100 text-navy-700 hover:bg-navy-200"
        aria-label={`Notificaciones${count ? `, ${count} sin leer` : ''}`}
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" aria-hidden />
        {count > 0 ? (
          <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-red-600 px-1 text-[10px] font-bold leading-4 text-white">
            {count > 99 ? '99+' : count}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-navy-100 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-navy-50 px-4 py-2">
            <p className="text-sm font-bold text-navy-900">Notificaciones</p>
            <button
              className="inline-flex items-center gap-1 text-xs text-navy-500 hover:text-navy-900"
              onClick={() => void markAll.mutateAsync()}
              disabled={count === 0}
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden />
              Marcar todas
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {list.isLoading ? <p className="p-4 text-sm text-navy-500">Cargando…</p> : null}
            {!list.isLoading && (list.data?.items.length ?? 0) === 0 ? (
              <p className="p-4 text-sm text-navy-500">Sin notificaciones.</p>
            ) : null}
            {(list.data?.items ?? []).map((item) => (
              <button
                key={item.id}
                onClick={() =>
                  void openNotification(item.id, item.href, Boolean(item.read_at))
                }
                className={`block w-full border-b border-navy-50 px-4 py-3 text-left hover:bg-navy-50 ${
                  item.read_at ? 'opacity-70' : ''
                }`}
              >
                <p className="text-sm font-semibold text-navy-800">{item.title}</p>
                {item.body ? <p className="mt-1 line-clamp-2 text-xs text-navy-500">{item.body}</p> : null}
                <p className="mt-1 text-[10px] text-navy-400">
                  {new Date(item.created_at).toLocaleString('es-MX')}
                </p>
              </button>
            ))}
          </div>
          <div className="flex justify-between border-t border-navy-50 px-4 py-2 text-xs">
            <Link to="/gestion/notificaciones" onClick={() => setOpen(false)} className="font-semibold text-plaza-700">
              Ver todas
            </Link>
            <Link
              to="/gestion/ajustes/notificaciones"
              onClick={() => setOpen(false)}
              className="text-navy-500 hover:text-navy-900"
            >
              Preferencias
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}
