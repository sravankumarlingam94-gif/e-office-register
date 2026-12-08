import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, type Profile, type UserRole, type Office } from './supabase'
interface AuthState { session: Session | null; profile: Profile | null; roles: UserRole[]; offices: Office[]; loading: boolean; refresh: () => Promise<void>; isSuper: boolean; isAdminOf: (officeId: string) => boolean; can: (officeId: string, r: UserRole['role'][]) => boolean }
const Ctx = createContext<AuthState>({} as AuthState)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [roles, setRoles] = useState<UserRole[]>([])
  const [offices, setOffices] = useState<Office[]>([])
  const [loading, setLoading] = useState(true)
  const load = useCallback(async (s: Session | null) => {
    if (!s) { setProfile(null); setRoles([]); setOffices([]); setLoading(false); return }
    const [p, r, o] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle(),
      supabase.from('user_roles').select('*').eq('user_id', s.user.id),
      supabase.from('offices').select('*').order('name'),
    ])
    setProfile((p.data as Profile) || null); setRoles((r.data as UserRole[]) || []); setOffices((o.data as Office[]) || []); setLoading(false)
  }, [])
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); load(data.session) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); load(s) })
    return () => data.subscription.unsubscribe()
  }, [load])
  const isSuper = roles.some(r => r.role === 'super_admin')
  const can = (officeId: string, rs: UserRole['role'][]) => isSuper || roles.some(r => r.office_id === officeId && rs.includes(r.role))
  const isAdminOf = (officeId: string) => can(officeId, ['office_admin'])
  return <Ctx.Provider value={{ session, profile, roles, offices, loading, refresh: () => load(session), isSuper, isAdminOf, can }}>{children}</Ctx.Provider>
}
export const useAuth = () => useContext(Ctx)
