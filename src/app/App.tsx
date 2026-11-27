import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { ErrorBoundary } from './ErrorBoundary'
import { router } from './routes'
import { queryClient } from '@/shared/query'
import { ToastProvider } from '@/shared/ui/toast'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { PlatformAuthProvider } from '@/features/auth/PlatformAuthProvider'

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PlatformAuthProvider>
          <QueryClientProvider client={queryClient}>
            <ToastProvider>
              <RouterProvider router={router} />
            </ToastProvider>
          </QueryClientProvider>
        </PlatformAuthProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
