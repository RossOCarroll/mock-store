import { createContext } from 'react'
import type { AuthContextValue } from '../types.ts'

// Provided by AuthProvider; read it with the useAuth() hook.
export const AuthContext = createContext<AuthContextValue | null>(null)
