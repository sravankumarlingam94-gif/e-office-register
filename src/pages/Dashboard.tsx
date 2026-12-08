import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, type Inward, errText } from '../lib/supabase'
import { useI18n } from '../lib/i18n'
import { PageHead, Loading, Empty, ErrorBox, Pri, Stat, fmtDate } from '../components/ui'
export default function Dashboard() {
  const { t } = useI18n()
  const [c, setC] = useState<Record<string, number> | null>(null); const [recent, setRecent] = useState<Inward[]>([]); const [err, setErr] = useState<string | null>(null)
  useEffect(() => { (async () => {
    try {
      const today = new Date().toISOString().slice(0, 10)
      const q = (f?: (b: any) => any) => { let b: any = supabase.from('inward_letters').select('id', { count: 'exact', head: true }).is('deleted_at', null); if (f) b = f(b); return b }
      const [a, p, o, d, out, r] = await Promise.all([q(), q(b => b.neq('status', 'closed')), q(b => b.neq('status', 'closed').lt('due_date', today)), q(b => b.eq('status', 'closed')),
        supabase.from('outward_letters').select('id', { count: 'exact', head: true }).is('deleted_at', null),
        supabase.from('inward_letters').select('*').is('deleted_at', null).order('received_at', { ascending: false }).limit(8)])
      for (const x of [a, p, o, d, out, r]) if (x.error) throw x.error
      setC({ total: a.count || 0, pending: p.count || 0, overdue: o.count || 0, closed: d.count || 0, outward: out.count || 0 }); setRecent((r.data as Inward[]) || [])
    } catch (e) { setErr(errText(e)) } })() }, [])
  const cards: [string, string, string][] = [['total', t('totalInward'), 'from-navy-700 to-navy-900'], ['pending', t('pending'), 'from-amber-500 to-amber-700'], ['overdue', t('overdue'), 'from-red-500 to-red-700'], ['closed', t('closed'), 'from-emerald-500 to-emerald-700'], ['outward', t('totalOutward'), 'from-sky-500 to-sky-700']]
  return <div><PageHead title={t('dashboard')} sub={t('phase')} /><ErrorBox msg={err} />
    {!c ? <Loading /> : <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">{cards.map(([k, l, g]) => <div key={k} className={'rounded-xl p-4 text-white bg-gradient-to-br ' + g}><div className="text-xs opacity-90">{l}</div><div className="text-3xl font-bold mt-1">{c[k]}</div></div>)}</div>}
    <div className="card"><div className="flex justify-between items-center px-4 py-3 border-b border-slate-200 dark:border-navy-800"><h2 className="font-semibold">{t('recent')}</h2><Link to="/inward" className="text-sm text-navy-600 dark:text-navy-300 underline">{t('inward')} →</Link></div>
      {recent.length ? <div className="overflow-x-auto"><table className="w-full"><thead><tr><th className="th">{t('dno')}</th><th className="th">{t('received')}</th><th className="th">{t('sender')}</th><th className="th">{t('subject')}</th><th className="th">{t('priority')}</th><th className="th">{t('status')}</th></tr></thead>
        <tbody>{recent.map(l => <tr key={l.id}><td className="td font-mono">{l.d_no}/{l.year_label}</td><td className="td whitespace-nowrap">{fmtDate(l.received_at)}</td><td className="td">{l.sender}</td><td className="td">{l.subject}</td><td className="td"><Pri p={l.priority} /></td><td className="td"><Stat s={l.status} /></td></tr>)}</tbody></table></div> : c && <Empty />}</div></div>
}
