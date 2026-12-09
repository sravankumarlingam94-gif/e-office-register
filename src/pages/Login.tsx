import { APP_VERSION } from '../lib/version'
import { useState, type FormEvent } from 'react'
import { supabase, errText } from '../lib/supabase'
import { useI18n } from '../lib/i18n'
import { ErrorBox, OkBox } from '../components/ui'
export default function Login() {
  const { t, lang, setLang } = useI18n()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [name, setName] = useState(''); const [show, setShow] = useState(false)
  const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(null); setOk(null); setBusy(true)
    try {
      if (mode === 'in') { const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: pw }); if (error) throw error }
      else { const { error } = await supabase.auth.signUp({ email: email.trim().toLowerCase(), password: pw, options: { data: { full_name: name }, emailRedirectTo: location.origin + location.pathname } }); if (error) throw error; setOk(t('checkMail')); setMode('in') }
    } catch (e) { setErr(errText(e)) } finally { setBusy(false) }
  }
  return <div className="min-h-screen grid lg:grid-cols-2">
    <div className="hidden lg:flex flex-col justify-between bg-navy-900 text-white p-12 relative overflow-hidden">
      <div className="absolute inset-0 opacity-[.07]" style={{ backgroundImage: 'repeating-linear-gradient(0deg,#fff 0 1px,transparent 1px 36px)' }} />
      <div className="relative flex items-center gap-3"><div className="w-12 h-12 rounded-xl bg-saffron text-navy-950 grid place-items-center font-bold text-lg">eO</div><div className="font-bold text-xl">{t('appName')}</div></div>
      <div className="relative"><h1 className="text-4xl font-bold leading-tight max-w-md">{t('tagline')}</h1>
        <ul className="mt-8 space-y-3 text-navy-100 text-sm max-w-md">{['D.No register with year-wise numbering', 'Outward dispatch linked to the inward letter', 'Office-wise access, audit trail that cannot be altered', 'English and Telugu'].map(s => <li key={s} className="flex gap-3"><span className="text-saffron">●</span>{s}</li>)}</ul></div>
      <div className="relative text-xs text-navy-300">No handwritten registers. Every letter traceable.</div>
    </div>
    <div className="flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm">
        <div className="flex justify-end mb-6"><div className="flex rounded-lg border border-slate-300 overflow-hidden text-sm">{(['en', 'te'] as const).map(l => <button type="button" key={l} className={'px-3 h-9 ' + (lang === l ? 'bg-navy-800 text-white' : '')} onClick={() => setLang(l)}>{l === 'en' ? 'English' : 'తెలుగు'}</button>)}</div></div>
        <h2 className="text-2xl font-bold mb-6">{mode === 'in' ? t('signIn') : t('signUp')}</h2>
        <ErrorBox msg={err} /><OkBox msg={ok} />
        {mode === 'up' && <label className="block mb-3"><span className="label">{t('fullName')}</span><input className="input" required value={name} onChange={e => setName(e.target.value)} /></label>}
        <label className="block mb-3"><span className="label">{t('email')}</span><input className="input" type="email" required autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="block mb-5"><span className="label">{t('password')}</span><div className="flex gap-2"><input className="input" type={show ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} /><button type="button" className="btn-ghost h-11 px-3 text-sm" onClick={() => setShow(!show)}>{t('showPw')}</button></div></label>
        <button className="btn-primary w-full h-11" disabled={busy}>{busy ? t('loading') : mode === 'in' ? t('signIn') : t('signUp')}</button>
        <button type="button" className="mt-4 text-sm text-navy-600 underline w-full" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(null) }}>{mode === 'in' ? t('noAccount') : t('haveAccount')}</button>
      <div className="text-center text-[11px] text-slate-400 mt-4">Version {APP_VERSION}</div>
      </form></div></div>
}
