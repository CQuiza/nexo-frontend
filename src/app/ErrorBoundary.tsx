import * as Sentry from '@sentry/react'
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    Sentry.captureException(error, { extra: { componentStack: info.componentStack } })
    console.error('Error no controlado en NEXO', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="grid min-h-screen place-items-center bg-navy-50 p-6">
          <section className="max-w-md rounded-xl bg-white p-8 shadow-card">
            <p className="text-sm font-semibold uppercase tracking-widest text-plaza-600">
              NEXO
            </p>
            <h1 className="mt-3 text-2xl font-bold text-navy-900">Algo salió mal</h1>
            <p className="mt-2 text-sm text-navy-600">
              Recarga la página. Si el problema continúa, comparte el identificador de la
              solicitud con soporte.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-md bg-plaza-600 px-4 py-2 text-sm font-semibold text-white hover:bg-plaza-700"
            >
              Recargar
            </button>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}
