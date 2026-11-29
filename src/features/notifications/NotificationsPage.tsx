import { Bell, CheckCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  useMarkAllRead,
  useMarkNotificationRead,
  useNotifications,
} from './api'
import { Button } from '@/shared/ui/Button'

export function NotificationsPage() {
  const navigate = useNavigate()
  const list = useNotifications(50)
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllRead()

  async function open(id: string, href: string | null, read: boolean) {
    if (!read) await markRead.mutateAsync(id)
    if (href) navigate(href)
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Actividad</p>
          <h2 className="font-display text-2xl font-bold text-ink-900">Notificaciones</h2>
          <p className="mt-1 text-sm text-navy-500">
            Aprobaciones, publicaciones, exportaciones y avisos de seguridad.
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={(list.data?.unread ?? 0) === 0}
          loading={markAll.isPending}
          onClick={() => void markAll.mutateAsync()}
        >
          <CheckCheck className="h-4 w-4" aria-hidden />
          Marcar todas como leídas
        </Button>
      </header>

      {list.isLoading ? <p className="text-sm text-navy-500">Cargando…</p> : null}
      {list.isError ? (
        <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
          {list.error instanceof Error ? list.error.message : 'No se pudieron cargar.'}
        </p>
      ) : null}
      {!list.isLoading && (list.data?.items.length ?? 0) === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center shadow-card">
          <Bell className="mx-auto h-8 w-8 text-navy-300" aria-hidden />
          <h3 className="mt-3 text-lg font-bold text-navy-900">Sin notificaciones</h3>
          <p className="mt-1 text-sm text-navy-500">Las novedades aparecerán aquí.</p>
        </div>
      ) : null}

      <div className="divide-y divide-navy-50 overflow-hidden rounded-xl bg-white shadow-card">
        {(list.data?.items ?? []).map((item) => (
          <button
            key={item.id}
            onClick={() => void open(item.id, item.href, Boolean(item.read_at))}
            className={`block w-full px-5 py-4 text-left hover:bg-navy-50 ${
              item.read_at ? 'opacity-70' : ''
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-navy-900">{item.title}</p>
                {item.body ? <p className="mt-1 text-sm text-navy-600">{item.body}</p> : null}
              </div>
              <span className="text-[11px] text-navy-400">
                {new Date(item.created_at).toLocaleString('es-MX')}
              </span>
            </div>
            {!item.read_at ? (
              <span className="mt-1 inline-block h-2 w-2 rounded-full bg-success" aria-label="No leída" />
            ) : null}
          </button>
        ))}
      </div>
    </div>
  )
}
