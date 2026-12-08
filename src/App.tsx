import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { I18nProvider, useI18n } from './lib/i18n'
import { Layout } from './components/Layout'
import { Loading } from './components/ui'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import InwardPage from './pages/Inward'
import OutwardPage from './pages/Outward'
import { Offices, Sections, Designations, Users, Audit } from './pages/Admin'
import { supabase } from './lib/supabase'
function Gate() {
  const { session, roles, loading, isSuper, profile } = useAuth(); const { t } = useI18n()
  if (loading) return <Loading />
  if (!session) return <Login />
  if (profile && !profile.active) return <Msg text="Your account is deactivated." />
  if (!roles.length) return <Msg text={t('noRole')} />
  const admin = isSuper || roles.some(r => r.role === 'office_admin'); const aud = admin || roles.some(r => r.role === 'auditor')
  return <Layout><Routes>
    <Route path="/" element={<Dashboard />} /><Route path="/inward" element={<InwardPage />} /><Route path="/outward" element={<OutwardPage />} />
    {isSuper && <Route path="/admin/offices" element={<Offices />} />}{admin && <Route path="/admin/sections" element={<Sections />} />}
    {isSuper && <Route path="/admin/designations" element={<Designations />} />}{admin && <Route path="/admin/users" element={<Users />} />}
    {aud && <Route path="/audit" element={<Audit />} />}<Route path="*" element={<Navigate to="/" />} /></Routes></Layout>
}
function Msg({ text }: { text: string }) { const { t } = useI18n(); const { session } = useAuth(); return <div className="min-h-screen grid place-items-center p-6"><div className="card p-8 max-w-md text-center"><div className="w-12 h-12 rounded-xl bg-saffron text-navy-950 grid place-items-center font-bold mx-auto mb-4">eO</div><p className="mb-2">{text}</p><p className="text-sm text-slate-500 mb-6">{session?.user.email}</p><button className="btn-ghost" onClick={() => supabase.auth.signOut()}>{t('signOut')}</button></div></div> }
export default function App() { return <I18nProvider><AuthProvider><HashRouter><Gate /></HashRouter></AuthProvider></I18nProvider> }
