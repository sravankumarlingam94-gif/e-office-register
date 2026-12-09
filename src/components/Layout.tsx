import { APP_VERSION } from '../lib/version'
import { useEffect, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useI18n } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
const I = { dash: 'M3 12l9-9 9 9M5 10v10h14V10', in: 'M4 4h16v12H4zM8 20h8M12 8v5m0 0l-3-3m3 3l3-3', out: 'M4 4h16v12H4zM8 20h8M12 13V8m0 0l-3 3m3-3l3 3', off: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6', sec: 'M4 6h16M4 12h16M4 18h10', des: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.8 7.1 18.2 8 12.7 4 8.8 9.5 8z', usr: 'M16 14a4 4 0 10-8 0M12 10a3 3 0 100-6 3 3 0 000 6zM4 21v-1a6 6 0 0112 0v1', aud: 'M9 12h6M9 16h6M7 3h10l3 3v15H4V3h3z' }
function Icon({ d }: { d: string }) { return <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg> }
export function Layout({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n()
  const { profile, roles, isSuper } = useAuth()
  const [dark, setDark] = useState(() => localStorage.getItem('eo-dark') === '1')
  const [open, setOpen] = useState(false)
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); try { localStorage.setItem('eo-dark', dark ? '1' : '') } catch { /* ignore */ } }, [dark])
  const anyAdmin = isSuper || roles.some(r => r.role === 'office_admin')
  const auditor = anyAdmin || roles.some(r => r.role === 'auditor')
  const link = (to: string, label: string, d: string) => <NavLink to={to} end onClick={() => setOpen(false)} className={({ isActive }) => 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ' + (isActive ? 'bg-white/15 text-white' : 'text-navy-100 hover:bg-white/10')}><Icon d={d} />{label}</NavLink>
  return <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
    <aside className={(open ? 'fixed inset-0 z-40 ' : 'hidden ') + 'lg:static lg:block bg-navy-900 text-white'}>
      <div className="flex flex-col h-full lg:min-h-screen p-4 gap-1">
        <div className="flex items-center gap-3 px-2 py-3 mb-3 border-b border-white/10"><div className="w-10 h-10 rounded-lg bg-saffron text-navy-950 grid place-items-center font-bold">eO</div><div><div className="font-bold leading-tight">{t('appName')}</div><div className="text-[11px] text-navy-200">{t('tagline')}</div></div>
          <button className="ml-auto lg:hidden btn h-8 px-2" onClick={() => setOpen(false)} aria-label="Close menu">✕</button></div>
        <div className="text-[11px] uppercase tracking-wider text-navy-300 px-3 mt-2 mb-1">{t('registers')}</div>
        {link('/', t('dashboard'), I.dash)}{link('/inward', t('inward'), I.in)}{link('/outward', t('outward'), I.out)}
        {anyAdmin && <><div className="text-[11px] uppercase tracking-wider text-navy-300 px-3 mt-4 mb-1">{t('admin')}</div>
          {isSuper && link('/admin/offices', t('offices'), I.off)}{link('/admin/sections', t('sections'), I.sec)}{isSuper && link('/admin/designations', t('designations'), I.des)}{link('/admin/users', t('users'), I.usr)}</>}
        {auditor && link('/audit', t('audit'), I.aud)}
        <div className="mt-auto pt-4 border-t border-white/10 text-xs text-navy-200 px-2"><div className="font-semibold text-white truncate">{profile?.full_name || profile?.email}</div><div className="truncate">{roles.map(r => t('r_' + r.role)).filter((v, i, a) => a.indexOf(v) === i).join(', ')}</div><div className="mt-1 opacity-60">Version {APP_VERSION}</div></div>
      </div></aside>
    <div className="min-w-0">
      <header className="sticky top-0 z-30 flex items-center gap-2 px-4 lg:px-8 h-14 bg-white/90 dark:bg-navy-950/90 backdrop-blur border-b border-slate-200 dark:border-navy-800">
        <button className="lg:hidden btn-ghost h-9 px-3" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-300 dark:border-navy-700 overflow-hidden text-sm">{(['en', 'te'] as const).map(l => <button key={l} className={'px-3 h-9 ' + (lang === l ? 'bg-navy-800 text-white' : '')} onClick={() => setLang(l)}>{l === 'en' ? 'English' : 'తెలుగు'}</button>)}</div>
          <button className="btn-ghost h-9" onClick={() => setDark(!dark)}>{dark ? t('light') : t('dark')}</button>
          <button className="btn-ghost h-9" onClick={async () => { const np = prompt(t('newPw')); if (!np) return; if (np.length < 8) { alert(t('newPw')); return } const { error } = await supabase.auth.updateUser({ password: np }); alert(error ? error.message : t('pwChanged')) }}>{t('changePw')}</button>
          <button className="btn-ghost h-9" onClick={() => supabase.auth.signOut()}>{t('signOut')}</button>
        </div></header>
      <main className="p-4 lg:p-8 max-w-[1400px]">{children}</main>
    </div></div>
}
