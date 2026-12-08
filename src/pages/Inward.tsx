import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { supabase, type Inward, type Section, errText } from '../lib/supabase'
import { useI18n } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { PageHead, Loading, Empty, ErrorBox, OkBox, Pri, Stat, Pager, Modal, Field, fmtDate } from '../components/ui'
const PER = 25
export default function InwardPage() {
  const { t, lang } = useI18n(); const { offices, can } = useAuth()
  const [rows, setRows] = useState<Inward[] | null>(null); const [total, setTotal] = useState(0); const [page, setPage] = useState(1)
  const [q, setQ] = useState(''); const [office, setOffice] = useState(''); const [year, setYear] = useState(''); const [status, setStatus] = useState('')
  const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState<string | null>(null); const [show, setShow] = useState(false)
  const [sections, setSections] = useState<Section[]>([])
  const regOffices = offices.filter(o => o.active && can(o.id, ['inward_clerk', 'office_admin']))
  useEffect(() => { supabase.from('sections').select('*').eq('active', true).order('name').then(r => setSections((r.data as Section[]) || [])) }, [])
  async function load() {
    setRows(null); setErr(null)
    let b = supabase.from('inward_letters').select('*', { count: 'exact' }).is('deleted_at', null)
    if (office) b = b.eq('office_id', office); if (year) b = b.eq('year_label', year); if (status) b = b.eq('status', status)
    const s = q.trim()
    if (s) { if (/^\d+$/.test(s)) b = b.eq('d_no', +s); else b = b.textSearch('search', s.split(/\s+/).map(w => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).map(w => w + ':*').join(' & '), { config: 'simple' }) }
    const { data, error, count } = await b.order('received_at', { ascending: false }).order('d_no', { ascending: false }).range((page - 1) * PER, page * PER - 1)
    if (error) { setErr(errText(error)); setRows([]); return }
    setRows(data as Inward[]); setTotal(count || 0)
  }
  useEffect(() => { load() }, [page, office, year, status]) // eslint-disable-line react-hooks/exhaustive-deps
  const years = useMemo(() => { const y = new Date().getFullYear(); return [String(y), String(y - 1), `${y}-${String((y + 1) % 100).padStart(2, '0')}`, `${y - 1}-${String(y % 100).padStart(2, '0')}`] }, [])
  const secName = (id: string | null) => { const s = sections.find(x => x.id === id); return s ? (lang === 'te' && s.name_te ? s.name_te : s.name) : '—' }
  const offCode = (id: string) => offices.find(o => o.id === id)?.code || ''
  return <div>
    <PageHead title={t('inward')} sub={t('phase')} actions={<>{regOffices.length > 0 && <button className="btn-primary" onClick={() => setShow(true)}>+ {t('newInward')}</button>}<button className="btn-ghost" onClick={() => window.print()}>{t('print')}</button></>} />
    <ErrorBox msg={err} /><OkBox msg={ok} />
    <div className="card p-3 mb-4 flex flex-wrap gap-2 print:hidden">
      <form className="flex gap-2 flex-1 min-w-[240px]" onSubmit={e => { e.preventDefault(); setPage(1); load() }}><input className="input" placeholder={t('searchPh')} value={q} onChange={e => setQ(e.target.value)} aria-label={t('search')} /><button className="btn-primary">{t('search')}</button></form>
      <select className="input w-auto" value={office} onChange={e => { setOffice(e.target.value); setPage(1) }} aria-label={t('office')}><option value="">{t('office')}: {t('all')}</option>{offices.map(o => <option key={o.id} value={o.id}>{o.code} — {o.name}</option>)}</select>
      <select className="input w-auto" value={year} onChange={e => { setYear(e.target.value); setPage(1) }} aria-label={t('year')}><option value="">{t('year')}: {t('all')}</option>{years.map(y => <option key={y}>{y}</option>)}</select>
      <select className="input w-auto" value={status} onChange={e => { setStatus(e.target.value); setPage(1) }} aria-label={t('status')}><option value="">{t('status')}: {t('all')}</option>{['registered', 'forwarded', 'received', 'acknowledged', 'returned', 'in_progress', 'closed', 'reopened'].map(s => <option key={s} value={s}>{t('s_' + s)}</option>)}</select>
    </div>
    <div className="card overflow-hidden">{rows === null ? <Loading /> : rows.length === 0 ? <Empty /> : <div className="overflow-x-auto"><table className="w-full">
      <thead className="bg-slate-50 dark:bg-navy-900"><tr><th className="th">{t('dno')}</th><th className="th">{t('received')}</th><th className="th">{t('letterNo')}</th><th className="th">{t('sender')}</th><th className="th">{t('subject')}</th><th className="th">{t('section')}</th><th className="th">{t('priority')}</th><th className="th">{t('status')}</th></tr></thead>
      <tbody>{rows.map(l => <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-navy-900">
        <td className="td whitespace-nowrap"><div className="font-mono font-semibold">{l.d_no}/{l.year_label}</div><div className="text-[11px] text-slate-500">{offCode(l.office_id)}</div></td>
        <td className="td whitespace-nowrap">{fmtDate(l.received_at)}</td><td className="td">{l.letter_no || '—'}{l.letter_date && <div className="text-xs text-slate-500">{fmtDate(l.letter_date)}</div>}</td>
        <td className="td">{l.sender}{l.sender_office && <div className="text-xs text-slate-500">{l.sender_office}</div>}</td>
        <td className="td max-w-md">{l.confidential && <span className="badge bg-red-100 text-red-800 mr-1">🔒</span>}{l.subject}<div className="text-[11px] text-slate-400 font-mono">{l.tracking_id}</div></td>
        <td className="td">{secName(l.current_section_id)}</td><td className="td"><Pri p={l.priority} /></td><td className="td"><Stat s={l.status} /></td></tr>)}</tbody></table></div>}
      <Pager page={page} pages={Math.ceil(total / PER)} setPage={setPage} /></div>
    {show && <RegisterForm offices={regOffices} sections={sections} onClose={() => setShow(false)} onDone={(m) => { setShow(false); setOk(m); setPage(1); load() }} />}
  </div>
}
function RegisterForm({ offices, sections, onClose, onDone }: { offices: { id: string; code: string; name: string }[]; sections: Section[]; onClose: () => void; onDone: (m: string) => void }) {
  const { t } = useI18n()
  const [f, setF] = useState<Record<string, string | boolean>>({ office_id: offices[0]?.id || '', priority: 'normal', confidential: false })
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(null)
    if (!String(f.sender || '').trim() || !String(f.subject || '').trim()) { setErr(t('required')); return }
    setBusy(true)
    const { data, error } = await supabase.rpc('register_inward', { p: f })
    setBusy(false)
    if (error) { setErr(errText(error)); return }
    const r = data as { d_no: number; year_label: string; tracking_id: string }
    onDone(`${t('registered')}: D.No.${r.d_no}/${r.year_label} — ${r.tracking_id}`)
  }
  return <Modal title={t('newInward')} onClose={onClose}><ErrorBox msg={err} />
    <form onSubmit={submit} className="grid sm:grid-cols-2 gap-3">
      <Field label={t('office')}><select className="input" value={String(f.office_id)} onChange={set('office_id')}>{offices.map(o => <option key={o.id} value={o.id}>{o.code} — {o.name}</option>)}</select></Field>
      <Field label={t('received')}><input className="input" type="datetime-local" onChange={e => setF({ ...f, received_at: e.target.value ? new Date(e.target.value).toISOString() : '' })} /></Field>
      <Field label={t('letterNo')}><input className="input" onChange={set('letter_no')} /></Field>
      <Field label={t('letterDate')}><input className="input" type="date" onChange={set('letter_date')} /></Field>
      <Field label={t('sender') + ' *'}><input className="input" required onChange={set('sender')} /></Field>
      <Field label={t('senderOffice')}><input className="input" onChange={set('sender_office')} /></Field>
      <Field label={t('subject') + ' *'} wide><textarea className="input h-20 py-2" required onChange={set('subject')} /></Field>
      <Field label={t('refs')}><input className="input" onChange={set('reference_nos')} /></Field>
      <Field label={t('section')}><select className="input" onChange={set('receiving_section_id')}><option value="">—</option>{sections.filter(s => s.office_id === f.office_id).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
      <Field label={t('priority')}><select className="input" value={String(f.priority)} onChange={set('priority')}>{['normal', 'urgent', 'most_urgent'].map(p => <option key={p} value={p}>{t('p_' + p)}</option>)}</select></Field>
      <Field label={t('dueDate')}><input className="input" type="date" onChange={set('due_date')} /></Field>
      <Field label={t('remarks')} wide><input className="input" onChange={set('remarks')} /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={!!f.confidential} onChange={e => setF({ ...f, confidential: e.target.checked })} />{t('confidential')}</label>
      <div className="sm:col-span-2 flex justify-end gap-2 mt-2"><button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn-primary" disabled={busy}>{busy ? t('loading') : t('save')}</button></div>
    </form></Modal>
}
