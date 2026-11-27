import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { cn } from './cn'
import { ToastContext, type ToastItem, type ToastVariant } from './toast-context'

const styles: Record<ToastVariant, string> = {
  success: 'border-plaza-200 bg-plaza-50 text-plaza-900',
  error: 'border-red-200 bg-red-50 text-red-900',
  info: 'border-accent-200 bg-accent-50 text-accent-900',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((current) => [...current, { ...toast, id }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id))
    }, 5000)
  }, [])

  const value = useMemo(() => ({ pushToast }), [pushToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn('pointer-events-auto rounded-lg border p-4 shadow-card', styles[toast.variant])}
            role="status"
          >
            <p className="text-sm font-semibold">{toast.title}</p>
            {toast.description ? (
              <p className="mt-1 text-xs opacity-80">{toast.description}</p>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
