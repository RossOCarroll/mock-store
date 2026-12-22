import { useContext } from 'react'
import { AuthContext } from '../context/authContext.ts'
import type { AuthContextValue } from '../types.ts'

export function useAuth(): AuthContextValue {
  const auth = useContext(AuthContext)
  if (!auth) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return auth
}
