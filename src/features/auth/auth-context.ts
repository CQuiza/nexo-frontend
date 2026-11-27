import { createContext, useContext } from 'react'
import type { AuthSession } from './useAuthSession'

export const AuthContext = createContext<AuthSession | null>(null)
export const PlatformAuthContext = createContext<AuthSession | null>(null)

export function useAuth(): AuthSession {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return context
}

export function usePlatformAuth(): AuthSession {
  const context = useContext(PlatformAuthContext)
  if (!context) {
    throw new Error('usePlatformAuth debe usarse dentro de PlatformAuthProvider')
  }
  return context
}
