import { useEffect, useState, type FormEvent } from 'react'
import { supabase, type Outward, errText } from '../lib/supabase'
import { useI18n } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { PageHead, Loading, Empty, ErrorBox, OkBox, Pager, Modal, Field, fmtDate } from '../components/ui'
const PER = 25
const MODES = ['post', 'registered_post', 'speed_post', 'courier', 'email', 'hand', 'fax', 'other']
export default function OutwardPage() {
  const { t } = useI18n(); const { offices, can } = useAuth()
  const [rows, setRows] = useState<Outward[] | null>(null); const [total, setTotal] = useState(0); const [page, setPage] = useState(1); const [q, setQ] = useState(''); const [office, setOffice] = useState('')
  const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState<string | null>(null); const [show, setShow] = useState(false)
  const regOffices = offices.filter(o => o.active && can(o.id, ['outward_clerk', 'office_admin']))
  async function load() {
    setRows(null); setErr(null)
    let b = supabase.from('outward_letters').select('*', { count: 'exact' }).is('deleted_at', null)
    if (office) b = b.eq('office_id', office)
    const s = q.trim(); if (s) { if (/^\d+$/.test(s)) b = b.eq('dispatch_no', +s); else b = b.textSearch('search', s.split(/\s+/).map(w => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).map(w => w + ':*').join(' & '), { config: 'simple' }) }
    const { data, error, count } = await b.order('dispatch_date', { ascending: false }).order('dispatch_no', { ascending: false }).range((page - 1) * PER, page * PER - 1)
    if (error) { setErr(errText(error)); setRows([]); return }
    setRows(data as Outward[]); setTotal(count || 0)
  }
  useEffect(() => { load() }, [page, office]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div><PageHead title={t('outward')} actions={<>{regOffices.length > 0 && <button className="btn-primary" onClick={() => setShow(true)}>+ {t('newOutward')}</button>}<button className="btn-ghost" onClick={() => window.print()}>{t('print')}</button></>} />
    <ErrorBox msg={err} /><OkBox msg={ok} />
    <div className="card p-3 mb-4 flex flex-wrap gap-2 print:hidden">
      <form className="flex gap-2 flex-1 min-w-[240px]" onSubmit={e => { e.preventDefault(); setPage(1); load() }}><input className="input" placeholder={t('searchPh')} value={q} onChange={e => setQ(e.target.value)} aria-label={t('search')} /><button className="btn-primary">{t('search')}</button></form>
      <select className="input w-auto" value={office} onChange={e => { setOffice(e.target.value); setPage(1) }}><option value="">{t('office')}: {t('all')}</option>{offices.map(o => <option key={o.id} value={o.id}>{o.code} — {o.name}</option>)}</select></div>
    <div className="card overflow-hidden">{rows === null ? <Loading /> : rows.length === 0 ? <Empty /> : <div className="overflow-x-auto"><table className="w-full">
      <thead className="bg-slate-50 dark:bg-navy-900"><tr><th className="th">{t('dispatchNo')}</th><th className="th">{t('dispatchDate')}</th><th className="th">{t('letterNo')}</th><th className="th">{t('recipient')}</th><th className="th">{t('subject')}</th><th className="th">{t('mode')}</th><th className="th">{t('postalNo')}</th></tr></thead>
      <tbody>{rows.map(l => <tr key={l.id}><td className="td font-mono font-semibold whitespace-nowrap">{l.dispatch_no}/{l.year_label}</td><td className="td whitespace-nowrap">{fmtDate(l.dispatch_date)}</td><td className="td">{l.letter_no || '—'}</td><td className="td">{l.recipient}</td><td className="td max-w-md">{l.subject}<div className="text-[11px] text-slate-400 font-mono">{l.tracking_id}</div></td><td className="td">{l.mode.replace('_', ' ')}</td><td className="td">{l.postal_tracking_no || '—'}</td></tr>)}</tbody></table></div>}
      <Pager page={page} pages={Math.ceil(total / PER)} setPage={setPage} /></div>
    {show && <DispatchForm offices={regOffices} onClose={() => setShow(false)} onDone={m => { setShow(false); setOk(m); setPage(1); load() }} />}</div>
}
function DispatchForm({ offices, onClose, onDone }: { offices: { id: string; code: string; name: string }[]; onClose: () => void; onDone: (m: string) => void }) {
  const { t } = useI18n(); const [f, setF] = useState<Record<string, string>>({ office_id: offices[0]?.id || '', mode: 'post' })
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true)
    const p = { ...f }
    if (p.reply_tracking) { const { data } = await supabase.from('inward_letters').select('id').eq('tracking_id', p.reply_tracking.trim()).maybeSingle(); if (!data) { setBusy(false); setErr('Inward tracking ID not found.'); return } p.inward_id = data.id }
    delete p.reply_tracking
    const { data, error } = await supabase.rpc('register_outward', { p }); setBusy(false)
    if (error) { setErr(errText(error)); return }
    const r = data as { dispatch_no: number; year_label: string; tracking_id: string }; onDone(`${t('registered')}: ${r.dispatch_no}/${r.year_label} — ${r.tracking_id}`)
  }
  return <Modal title={t('newOutward')} onClose={onClose}><ErrorBox msg={err} /><form onSubmit={submit} className="grid sm:grid-cols-2 gap-3">
    <Field label={t('office')}><select className="input" value={f.office_id} onChange={set('office_id')}>{offices.map(o => <option key={o.id} value={o.id}>{o.code} — {o.name}</option>)}</select></Field>
    <Field label={t('dispatchDate')}><input className="input" type="date" onChange={set('dispatch_date')} /></Field>
    <Field label={t('recipient') + ' *'}><input className="input" required onChange={set('recipient')} /></Field>
    <Field label={t('letterNo')}><input className="input" onChange={set('letter_no')} /></Field>
    <Field label={t('address')} wide><input className="input" onChange={set('recipient_address')} /></Field>
    <Field label={t('subject') + ' *'} wide><textarea className="input h-20 py-2" required onChange={set('subject')} /></Field>
    <Field label={t('mode')}><select className="input" value={f.mode} onChange={set('mode')}>{MODES.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></Field>
    <Field label={t('postalNo')}><input className="input" onChange={set('postal_tracking_no')} /></Field>
    <Field label={t('replyTo')} wide><input className="input font-mono" placeholder="VTPS/IN/2026/00012" onChange={set('reply_tracking')} /></Field>
    <Field label={t('remarks')} wide><input className="input" onChange={set('remarks')} /></Field>
    <div className="sm:col-span-2 flex justify-end gap-2 mt-2"><button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn-primary" disabled={busy}>{busy ? t('loading') : t('save')}</button></div></form></Modal>
}
