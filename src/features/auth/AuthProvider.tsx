import type { ReactNode } from 'react'
import { AuthContext } from './auth-context'
import { useAuthSession } from './useAuthSession'

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useAuthSession('tenant')
  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>
}
