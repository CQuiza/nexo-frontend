import type { ReactNode } from 'react'
import { PlatformAuthContext } from './auth-context'
import { useAuthSession } from './useAuthSession'

export function PlatformAuthProvider({ children }: { children: ReactNode }) {
  const session = useAuthSession('platform')
  return (
    <PlatformAuthContext.Provider value={session}>
      {children}
    </PlatformAuthContext.Provider>
  )
}
