import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { supabase, type Inward, type Section, errText } from '../lib/supabase'
import { useI18n } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import type { Extracted } from '../lib/extract'
import { PageHead, Loading, Empty, ErrorBox, OkBox, Pri, Stat, Pager, Modal, Field, fmtDate } from '../components/ui'
const PER = 25
export default function InwardPage() {
  const { t, lang } = useI18n(); const { offices, can } = useAuth()
  const [rows, setRows] = useState<Inward[] | null>(null); const [total, setTotal] = useState(0); const [page, setPage] = useState(1)
  const [q, setQ] = useState(''); const [office, setOffice] = useState(''); const [year, setYear] = useState(''); const [status, setStatus] = useState('')
  const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState<string | null>(null); const [show, setShow] = useState(false); const [initFile, setInitFile] = useState<File | null>(null)
  const [sections, setSections] = useState<Section[]>([])
  const [docs, setDocs] = useState<Record<string, string>>({})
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
    const ids = (data as Inward[]).map(x => x.id)
    if (ids.length) { const d = await supabase.from('documents').select('inward_id, storage_path, created_at').in('inward_id', ids).is('deleted_at', null).order('created_at'); const m: Record<string, string> = {}; for (const x of (d.data || []) as { inward_id: string; storage_path: string }[]) m[x.inward_id] = x.storage_path; setDocs(m) } else setDocs({})
  }
  useEffect(() => { load() }, [page, office, year, status]) // eslint-disable-line react-hooks/exhaustive-deps
  const years = useMemo(() => { const y = new Date().getFullYear(); return [String(y), String(y - 1), `${y}-${String((y + 1) % 100).padStart(2, '0')}`, `${y - 1}-${String(y % 100).padStart(2, '0')}`] }, [])
  const secName = (id: string | null) => { const s = sections.find(x => x.id === id); return s ? (lang === 'te' && s.name_te ? s.name_te : s.name) : '—' }
  const offCode = (id: string) => offices.find(o => o.id === id)?.code || ''
  return <div>
    <PageHead title={t('inward')} sub={t('phase')} actions={<>{regOffices.length > 0 && <>
      <label className="btn-primary cursor-pointer">📄 {t('upLetter')}<input type="file" className="hidden" accept="application/pdf,image/*" onChange={e => { const fl = e.target.files?.[0]; e.target.value = ''; if (fl) { setInitFile(fl); setShow(true) } }} /></label>
      <label className="btn-primary cursor-pointer">📷 {t('upCam')}<input type="file" className="hidden" accept="image/*" capture="environment" onChange={e => { const fl = e.target.files?.[0]; e.target.value = ''; if (fl) { setInitFile(fl); setShow(true) } }} /></label>
      <button className="btn-ghost border border-slate-300 dark:border-navy-700" onClick={() => { setInitFile(null); setShow(true) }}>+ {t('manualEntry')}</button></>}<button className="btn-ghost" onClick={() => window.print()}>{t('print')}</button></>} />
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
        <td className="td max-w-md">{l.confidential && <span className="badge bg-red-100 text-red-800 mr-1">🔒</span>}{l.subject}<div className="text-[11px] text-slate-400 font-mono">{l.tracking_id}</div>{docs[l.id] && <button className="text-xs text-navy-700 dark:text-sky-300 underline print:hidden" onClick={async () => { const w = window.open('', '_blank'); const r = await supabase.storage.from('documents').createSignedUrl(docs[l.id], 300); if (r.data?.signedUrl && w) w.location.href = r.data.signedUrl; else { w?.close(); setErr(r.error ? errText(r.error) : 'Could not open the file') } }}>📎 {t('viewLetter')}</button>}</td>
        <td className="td">{secName(l.current_section_id)}</td><td className="td"><Pri p={l.priority} /></td><td className="td"><Stat s={l.status} /></td></tr>)}</tbody></table></div>}
      <Pager page={page} pages={Math.ceil(total / PER)} setPage={setPage} /></div>
    {show && <RegisterForm initial={initFile} offices={regOffices} sections={sections} onClose={() => { setShow(false); setInitFile(null) }} onDone={(m) => { setShow(false); setInitFile(null); setOk(m); setPage(1); load() }} />}
  </div>
}
function RegisterForm({ offices, sections, onClose, onDone, initial }: { offices: { id: string; code: string; name: string }[]; sections: Section[]; onClose: () => void; onDone: (m: string) => void; initial?: File | null }) {
  const { t } = useI18n(); const { session } = useAuth(); const user = session?.user
  const [f, setF] = useState<Record<string, string | boolean>>({ office_id: offices[0]?.id || '', priority: 'normal', confidential: false, received_at: new Date().toISOString() })
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  const [file, setFile] = useState<File | null>(null); const [ext, setExt] = useState<Extracted | null>(null)
  const [prog, setProg] = useState<string | null>(null); const [filled, setFilled] = useState<string[]>([]); const [showText, setShowText] = useState(false)
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const v = (k: string) => String(f[k] ?? '')
  async function pick(fl: File | undefined) {
    if (!fl) return
    setErr(null); setExt(null); setFilled([])
    try {
      setProg(t('x_reading')); const { extractFile, normaliseImage, suggestFields } = await import('../lib/extract')
      const isPdf = fl.type === 'application/pdf' || /\.pdf$/i.test(fl.name)
      if (!isPdf && !fl.type.startsWith('image/')) throw new Error(t('badType'))
      const use = isPdf ? fl : await normaliseImage(fl)
      if (use.size > 25 * 1024 * 1024) throw new Error(t('tooBig'))
      setFile(use)
      const x = await extractFile(use, (m, pct, pg, of) => setProg(t('x_' + m).replace('{p}', String(pg ?? '')).replace('{n}', String(of ?? '')) + (pct !== undefined ? ` ${pct}%` : '')))
      setExt(x); setProg(null)
      const sg = suggestFields(x.text) as Record<string, string | boolean | undefined>
      const nf: Record<string, string | boolean> = { office_id: f.office_id, priority: 'normal', confidential: false, received_at: f.received_at || new Date().toISOString() }; const got: string[] = []
      for (const [k, val] of Object.entries(sg)) { if (val === undefined || val === '' || k === 'section_hint') continue; nf[k] = val; if (k !== 'recipient') got.push(k) }
      const hint = String(sg.section_hint || '')
      if (hint) { const sec = sections.filter(s => s.office_id === nf.office_id).find(s => s.code.toUpperCase() === hint || s.name.toUpperCase().startsWith(({ ACC: 'ACCOUNT', EST: 'ESTABLISH', STR: 'STORE', TECH: 'TECHNICAL', ADM: 'ADMIN' } as Record<string, string>)[hint] || '#')); if (sec) { nf.receiving_section_id = sec.id; got.push('receiving_section_id') } }
      setF(nf); setFilled(got)
    } catch (e) { setProg(null); setErr(e instanceof Error ? e.message : String(e)) }
  }
  useEffect(() => { if (initial) pick(initial) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(null)
    if (!v('sender').trim() || !v('subject').trim()) { setErr(t('required')); return }
    setBusy(true)
    const { data, error } = await supabase.rpc('register_inward', { p: f })
    if (error) { setBusy(false); setErr(errText(error)); return }
    const r = data as { id: string; office_id: string; d_no: number; year_label: string; tracking_id: string }
    let note = ''
    if (file) {
      try {
        const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'letter'
        const path = `${r.office_id}/inward/${r.id}/${Date.now()}_${safe}`
        const up = await supabase.storage.from('documents').upload(path, file, { contentType: file.type, upsert: false })
        if (up.error) throw up.error
        const ins = await supabase.from('documents').insert({ office_id: r.office_id, inward_id: r.id, storage_path: path, file_name: file.name, mime_type: file.type, size_bytes: file.size, sha256: await (await import('../lib/extract')).sha256(file), pages: ext?.pages ?? null, extracted_text: ext?.text?.slice(0, 200000) ?? null, ocr_status: ext ? (ext.ocr ? 'ocr' : 'text') : 'pending', uploaded_by: user?.id })
        if (ins.error) throw ins.error
        note = ' · ' + t('fileSaved')
      } catch (x) { note = ' · ' + t('fileFail') + ': ' + errText(x as { message: string }) }
    }
    setBusy(false)
    onDone(`${t('registered')}: D.No.${r.d_no}/${r.year_label} — ${r.tracking_id}${note}`)
  }
  const hl = (k: string) => filled.includes(k) ? ' ring-2 ring-emerald-400' : ''
  return <Modal title={t('newInward')} onClose={onClose}><ErrorBox msg={err} />
    <div className="rounded-xl border-2 border-dashed border-navy-300 dark:border-navy-700 p-4 mb-4 bg-slate-50 dark:bg-navy-900">
      <div className="font-semibold mb-1">{t('upTitle')}</div>
      <div className="text-xs text-slate-500 mb-3">{t('upHint')}</div>
      <div className="flex flex-wrap gap-2">
        <label className="btn-primary cursor-pointer">📄 {t('upFile')}<input type="file" className="hidden" accept="application/pdf,image/*" onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} /></label>
        <label className="btn-ghost cursor-pointer border border-slate-300 dark:border-navy-700">📷 {t('upCam')}<input type="file" className="hidden" accept="image/*" capture="environment" onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} /></label>
      </div>
      {file && <div className="text-sm mt-3">📎 {file.name} <span className="text-slate-500">({Math.round(file.size / 1024)} KB)</span> <button type="button" className="text-red-600 ml-2 text-xs underline" onClick={() => { setFile(null); setExt(null); setFilled([]) }}>{t('remove')}</button></div>}
      {prog && <div className="text-sm mt-2 text-navy-700 dark:text-slate-300 animate-pulse">⏳ {prog}</div>}
      {ext && <div className="text-sm mt-2">{filled.length ? <span className="text-emerald-700 dark:text-emerald-400">✓ {t('filledN').replace('{n}', String(filled.length))}</span> : <span className="text-amber-700">{t('filledNone')}</span>}
        {' '}<button type="button" className="text-xs underline ml-1" onClick={() => setShowText(!showText)}>{t('seeText')}</button></div>}
      {ext && showText && <pre className="mt-2 max-h-48 overflow-auto text-xs whitespace-pre-wrap bg-white dark:bg-navy-950 p-2 rounded border border-slate-200 dark:border-navy-800">{ext.text.trim() || '—'}</pre>}
    </div>
    <form onSubmit={submit} className="grid sm:grid-cols-2 gap-3">
      <Field label={t('office')}><select className="input" value={v('office_id')} onChange={set('office_id')}>{offices.map(o => <option key={o.id} value={o.id}>{o.code} — {o.name}</option>)}</select></Field>
      <Field label={t('received')}><input className="input" type="datetime-local" value={f.received_at ? localDT(String(f.received_at)) : ''} onChange={e => setF({ ...f, received_at: e.target.value ? new Date(e.target.value).toISOString() : '' })} /></Field>
      <Field label={t('letterNo')}><input className={'input' + hl('letter_no')} value={v('letter_no')} onChange={set('letter_no')} /></Field>
      <Field label={t('letterDate')}><input className={'input' + hl('letter_date')} type="date" value={v('letter_date')} onChange={set('letter_date')} /></Field>
      <Field label={t('sender') + ' *'}><input className={'input' + hl('sender')} required value={v('sender')} onChange={set('sender')} /></Field>
      <Field label={t('senderOffice')}><input className={'input' + hl('sender_office')} value={v('sender_office')} onChange={set('sender_office')} /></Field>
      <Field label={t('subject') + ' *'} wide><textarea className={'input h-20 py-2' + hl('subject')} required value={v('subject')} onChange={set('subject')} /></Field>
      <Field label={t('refs')}><input className={'input' + hl('reference_nos')} value={v('reference_nos')} onChange={set('reference_nos')} /></Field>
      <Field label={t('section')}><select className={'input' + hl('receiving_section_id')} value={v('receiving_section_id')} onChange={set('receiving_section_id')}><option value="">—</option>{sections.filter(s => s.office_id === f.office_id).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
      <Field label={t('priority')}><select className={'input' + hl('priority')} value={v('priority')} onChange={set('priority')}>{['normal', 'urgent', 'most_urgent'].map(p => <option key={p} value={p}>{t('p_' + p)}</option>)}</select></Field>
      <Field label={t('dueDate')}><input className={'input' + hl('due_date')} type="date" value={v('due_date')} onChange={set('due_date')} /></Field>
      <Field label={t('remarks')} wide><input className="input" value={v('remarks')} onChange={set('remarks')} /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={!!f.confidential} onChange={e => setF({ ...f, confidential: e.target.checked })} />{t('confidential')}</label>
      <div className="sm:col-span-2 flex justify-end gap-2 mt-2"><button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn-primary" disabled={busy || !!prog}>{busy ? t('loading') : t('save')}</button></div>
    </form></Modal>
}

function localDT(iso: string) { const d = new Date(iso); if (isNaN(+d)) return ''; const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }
