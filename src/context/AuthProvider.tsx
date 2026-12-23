import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { getSupabase, isSupabaseConfigured } from '../lib/supabase.ts'
import type { AuthContextValue, AuthUser } from '../types.ts'
import { publicUrl } from '../utils/publicUrl.ts'
import { AuthContext } from './authContext.ts'

const actions: Pick<AuthContextValue, 'signIn' | 'signUp' | 'signOut'> = {
  signIn: async (email, password) => {
    const { error } = await getSupabase().auth.signInWithPassword({ email, password })
    if (error) throw error
  },
  signUp: async (email, password) => {
    const { data, error } = await getSupabase().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin + publicUrl('/account') },
    })
    if (error) throw error
    return { needsConfirmation: !data.session }
  },
  signOut: async () => {
    // "local" logs out this browser only, not the customer's other devices.
    const { error } = await getSupabase().auth.signOut({ scope: 'local' })
    if (error) throw error
  },
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)
  const [adminCheck, setAdminCheck] = useState<{ userId: string; isAdmin: boolean } | null>(null)
  const userId = user?.id

  useEffect(() => {
    if (!isSupabaseConfigured) return
    // Fires once with the restored session, then on every login, logout and token refresh.
    // Supabase calls made inside this callback can deadlock, so it only sets state.
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setUser(session ? { id: session.user.id, email: session.user.email ?? '' } : null)
      setIsLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // This only decides what the UI shows. The database enforces who can do what.
  useEffect(() => {
    if (!userId) return
    let isStale = false
    getSupabase()
      .from('admins')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (isStale) return
        if (error) console.error('Could not check admin access:', error)
        setAdminCheck({ userId, isAdmin: Boolean(data) })
      })
    return () => {
      isStale = true
    }
  }, [userId])

  const value = useMemo<AuthContextValue>(() => {
    const isChecked = adminCheck !== null && adminCheck.userId === user?.id
    return {
      ...actions,
      user,
      isLoading,
      isAdmin: isChecked && adminCheck.isAdmin,
      isAdminLoading: isLoading || (user !== null && !isChecked),
    }
  }, [user, isLoading, adminCheck])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
