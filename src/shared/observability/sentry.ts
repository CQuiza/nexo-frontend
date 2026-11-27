import * as Sentry from '@sentry/react'

export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined
  if (!dsn) return
  Sentry.init({
    dsn,
    environment:
      (import.meta.env.VITE_SENTRY_ENVIRONMENT as string | undefined) ??
      import.meta.env.MODE,
    release: (import.meta.env.VITE_SENTRY_RELEASE as string | undefined) ?? 'nexo-frontend@dev',
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0),
    sendDefaultPii: false,
    beforeSend(event) {
      if (event.request) {
        delete event.request.data
        delete event.request.cookies
        if (event.request.headers) {
          event.request.headers = Object.fromEntries(
            Object.entries(event.request.headers).filter(([key]) =>
              ['user-agent', 'x-request-id'].includes(key.toLowerCase()),
            ),
          )
        }
      }
      if (event.extra) {
        for (const key of Object.keys(event.extra)) {
          if (/password|secret|token|authorization|cookie|api[_-]?key/i.test(key)) {
            delete event.extra[key]
          }
        }
      }
      return event
    },
  })
}
