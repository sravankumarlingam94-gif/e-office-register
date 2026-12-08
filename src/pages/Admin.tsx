import { useEffect, useState, type FormEvent } from 'react'
import { supabase, errText, ROLES, type Office, type Section, type Designation, type Profile, type UserRole, type Role } from '../lib/supabase'
import { useI18n } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { PageHead, Loading, Empty, ErrorBox, OkBox, Modal, Field, fmtDate } from '../components/ui'

export function Offices() {
  const { t } = useI18n(); const { refresh } = useAuth()
  const [rows, setRows] = useState<Office[] | null>(null); const [ed, setEd] = useState<Partial<Office> | null>(null); const [err, setErr] = useState<string | null>(null)
  const load = () => supabase.from('offices').select('*').order('code').then(r => { if (r.error) setErr(errText(r.error)); setRows((r.data as Office[]) || []) })
  useEffect(() => { load() }, [])
  async function save(e: FormEvent) {
    e.preventDefault(); setErr(null); if (!ed) return
    const p = { code: String(ed.code || '').toUpperCase().trim(), name: ed.name, name_te: ed.name_te || null, address: ed.address || null, year_type: ed.year_type || 'calendar', active: ed.active ?? true }
    const r = ed.id ? await supabase.from('offices').update(p).eq('id', ed.id) : await supabase.from('offices').insert(p)
    if (r.error) { setErr(errText(r.error)); return } setEd(null); load(); refresh()
  }
  return <div><PageHead title={t('offices')} actions={<button className="btn-primary" onClick={() => setEd({ year_type: 'calendar', active: true })}>+ {t('add')}</button>} /><ErrorBox msg={err} />
    <div className="card overflow-x-auto">{!rows ? <Loading /> : !rows.length ? <Empty /> : <table className="w-full"><thead><tr><th className="th">{t('code')}</th><th className="th">{t('name')}</th><th className="th">{t('nameTe')}</th><th className="th">{t('yearType')}</th><th className="th">{t('active')}</th><th className="th"></th></tr></thead>
      <tbody>{rows.map(o => <tr key={o.id}><td className="td font-mono font-semibold">{o.code}</td><td className="td">{o.name}</td><td className="td">{o.name_te || '—'}</td><td className="td">{t(o.year_type)}</td><td className="td">{o.active ? '✓' : '—'}</td><td className="td text-right"><button className="btn-ghost h-8" onClick={() => setEd(o)}>{t('edit')}</button></td></tr>)}</tbody></table>}</div>
    {ed && <Modal title={t('offices')} onClose={() => setEd(null)}><ErrorBox msg={err} /><form onSubmit={save} className="grid sm:grid-cols-2 gap-3">
      <Field label={t('code') + ' *'}><input className="input font-mono uppercase" required pattern="[A-Za-z0-9_\-]{2,20}" value={ed.code || ''} onChange={e => setEd({ ...ed, code: e.target.value })} /></Field>
      <Field label={t('yearType')}><select className="input" value={ed.year_type} onChange={e => setEd({ ...ed, year_type: e.target.value as Office['year_type'] })}><option value="calendar">{t('calendar')}</option><option value="financial">{t('financial')}</option></select></Field>
      <Field label={t('name') + ' *'}><input className="input" required value={ed.name || ''} onChange={e => setEd({ ...ed, name: e.target.value })} /></Field>
      <Field label={t('nameTe')}><input className="input" value={ed.name_te || ''} onChange={e => setEd({ ...ed, name_te: e.target.value })} /></Field>
      <Field label={t('address')} wide><input className="input" value={ed.address || ''} onChange={e => setEd({ ...ed, address: e.target.value })} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ed.active ?? true} onChange={e => setEd({ ...ed, active: e.target.checked })} />{t('active')}</label>
      <div className="sm:col-span-2 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEd(null)}>{t('cancel')}</button><button className="btn-primary">{t('save')}</button></div></form></Modal>}</div>
}

export function Sections() {
  const { t } = useI18n(); const { offices, isAdminOf } = useAuth()
  const mine = offices.filter(o => isAdminOf(o.id))
  const [rows, setRows] = useState<Section[] | null>(null); const [ed, setEd] = useState<Partial<Section> | null>(null); const [err, setErr] = useState<string | null>(null)
  const load = () => supabase.from('sections').select('*').order('code').then(r => setRows(((r.data as Section[]) || []).filter(s => isAdminOf(s.office_id))))
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  async function save(e: FormEvent) {
    e.preventDefault(); setErr(null); if (!ed) return
    const p = { office_id: ed.office_id, code: String(ed.code || '').toUpperCase().trim(), name: ed.name, name_te: ed.name_te || null, active: ed.active ?? true }
    const r = ed.id ? await supabase.from('sections').update(p).eq('id', ed.id) : await supabase.from('sections').insert(p)
    if (r.error) { setErr(errText(r.error)); return } setEd(null); load()
  }
  const oc = (id: string) => offices.find(o => o.id === id)?.code
  return <div><PageHead title={t('sections')} actions={mine.length ? <button className="btn-primary" onClick={() => setEd({ office_id: mine[0].id, active: true })}>+ {t('add')}</button> : null} /><ErrorBox msg={err} />
    <div className="card overflow-x-auto">{!rows ? <Loading /> : !rows.length ? <Empty /> : <table className="w-full"><thead><tr><th className="th">{t('office')}</th><th className="th">{t('code')}</th><th className="th">{t('name')}</th><th className="th">{t('nameTe')}</th><th className="th">{t('active')}</th><th className="th"></th></tr></thead>
      <tbody>{rows.map(s => <tr key={s.id}><td className="td font-mono">{oc(s.office_id)}</td><td className="td font-mono">{s.code}</td><td className="td">{s.name}</td><td className="td">{s.name_te || '—'}</td><td className="td">{s.active ? '✓' : '—'}</td><td className="td text-right"><button className="btn-ghost h-8" onClick={() => setEd(s)}>{t('edit')}</button></td></tr>)}</tbody></table>}</div>
    {ed && <Modal title={t('sections')} onClose={() => setEd(null)}><ErrorBox msg={err} /><form onSubmit={save} className="grid sm:grid-cols-2 gap-3">
      <Field label={t('office')}><select className="input" value={ed.office_id} onChange={e => setEd({ ...ed, office_id: e.target.value })}>{mine.map(o => <option key={o.id} value={o.id}>{o.code} — {o.name}</option>)}</select></Field>
      <Field label={t('code') + ' *'}><input className="input font-mono uppercase" required value={ed.code || ''} onChange={e => setEd({ ...ed, code: e.target.value })} /></Field>
      <Field label={t('name') + ' *'}><input className="input" required value={ed.name || ''} onChange={e => setEd({ ...ed, name: e.target.value })} /></Field>
      <Field label={t('nameTe')}><input className="input" value={ed.name_te || ''} onChange={e => setEd({ ...ed, name_te: e.target.value })} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ed.active ?? true} onChange={e => setEd({ ...ed, active: e.target.checked })} />{t('active')}</label>
      <div className="sm:col-span-2 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEd(null)}>{t('cancel')}</button><button className="btn-primary">{t('save')}</button></div></form></Modal>}</div>
}

export function Designations() {
  const { t } = useI18n()
  const [rows, setRows] = useState<Designation[] | null>(null); const [ed, setEd] = useState<Partial<Designation> | null>(null); const [err, setErr] = useState<string | null>(null)
  const load = () => supabase.from('designations').select('*').order('rank').then(r => setRows((r.data as Designation[]) || []))
  useEffect(() => { load() }, [])
  async function save(e: FormEvent) {
    e.preventDefault(); if (!ed) return; const p = { name: ed.name, name_te: ed.name_te || null, rank: Number(ed.rank || 100) }
    const r = ed.id ? await supabase.from('designations').update(p).eq('id', ed.id) : await supabase.from('designations').insert(p)
    if (r.error) { setErr(errText(r.error)); return } setEd(null); load()
  }
  return <div><PageHead title={t('designations')} actions={<button className="btn-primary" onClick={() => setEd({ rank: 100 })}>+ {t('add')}</button>} /><ErrorBox msg={err} />
    <div className="card overflow-x-auto">{!rows ? <Loading /> : !rows.length ? <Empty /> : <table className="w-full"><thead><tr><th className="th">{t('rank')}</th><th className="th">{t('name')}</th><th className="th">{t('nameTe')}</th><th className="th"></th></tr></thead>
      <tbody>{rows.map(d => <tr key={d.id}><td className="td">{d.rank}</td><td className="td">{d.name}</td><td className="td">{d.name_te || '—'}</td><td className="td text-right"><button className="btn-ghost h-8" onClick={() => setEd(d)}>{t('edit')}</button></td></tr>)}</tbody></table>}</div>
    {ed && <Modal title={t('designations')} onClose={() => setEd(null)}><ErrorBox msg={err} /><form onSubmit={save} className="grid sm:grid-cols-2 gap-3">
      <Field label={t('name') + ' *'}><input className="input" required value={ed.name || ''} onChange={e => setEd({ ...ed, name: e.target.value })} /></Field>
      <Field label={t('nameTe')}><input className="input" value={ed.name_te || ''} onChange={e => setEd({ ...ed, name_te: e.target.value })} /></Field>
      <Field label={t('rank')}><input className="input" type="number" value={ed.rank ?? 100} onChange={e => setEd({ ...ed, rank: +e.target.value })} /></Field>
      <div className="sm:col-span-2 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEd(null)}>{t('cancel')}</button><button className="btn-primary">{t('save')}</button></div></form></Modal>}</div>
}

export function Users() {
  const { t } = useI18n(); const { offices, isSuper, isAdminOf } = useAuth()
  const [people, setPeople] = useState<Profile[] | null>(null); const [roles, setRoles] = useState<UserRole[]>([]); const [sections, setSections] = useState<Section[]>([]); const [desig, setDesig] = useState<Designation[]>([])
  const [ed, setEd] = useState<Profile | null>(null); const [nr, setNr] = useState<{ office_id: string; role: Role; section_id: string }>({ office_id: '', role: 'section_employee', section_id: '' })
  const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState<string | null>(null); const [q, setQ] = useState('')
  async function load() {
    const [p, r, s, d] = await Promise.all([supabase.from('profiles').select('*').order('full_name'), supabase.from('user_roles').select('*'), supabase.from('sections').select('*').order('name'), supabase.from('designations').select('*').order('rank')])
    if (p.error) setErr(errText(p.error)); setPeople((p.data as Profile[]) || []); setRoles((r.data as UserRole[]) || []); setSections((s.data as Section[]) || []); setDesig((d.data as Designation[]) || [])
  }
  useEffect(() => { load() }, [])
  const adminOffices = offices.filter(o => isAdminOf(o.id))
  const grantable: Role[] = isSuper ? ROLES : ROLES.filter(r => r !== 'super_admin' && r !== 'office_admin')
  async function saveProfile(e: FormEvent) {
    e.preventDefault(); if (!ed) return; setErr(null)
    const { error } = await supabase.from('profiles').update({ full_name: ed.full_name, employee_code: ed.employee_code || null, phone: ed.phone || null, office_id: ed.office_id || null, section_id: ed.section_id || null, designation_id: ed.designation_id || null, active: ed.active }).eq('id', ed.id)
    if (error) { setErr(errText(error)); return } setOk(t('savedOk')); load()
  }
  async function grant() {
    if (!ed) return; setErr(null)
    const row = { user_id: ed.id, role: nr.role, office_id: nr.role === 'super_admin' ? null : nr.office_id || null, section_id: nr.role === 'section_employee' ? nr.section_id || null : null }
    if (row.role !== 'super_admin' && !row.office_id) { setErr(t('office') + '?'); return }
    const { error } = await supabase.from('user_roles').insert(row); if (error) { setErr(errText(error)); return } load()
  }
  async function revoke(id: string) { setErr(null); const { error } = await supabase.from('user_roles').delete().eq('id', id); if (error) setErr(errText(error)); load() }
  const oc = (id: string | null) => id ? offices.find(o => o.id === id)?.code : '—'
  const list = (people || []).filter(p => !q || (p.full_name + ' ' + p.email + ' ' + (p.employee_code || '')).toLowerCase().includes(q.toLowerCase()))
  return <div><PageHead title={t('users')} sub="New staff create their account from the sign-in page; assign their office, section and role here." /><ErrorBox msg={err} /><OkBox msg={ok} />
    <input className="input mb-3 max-w-sm" placeholder={t('search')} value={q} onChange={e => setQ(e.target.value)} />
    <div className="card overflow-x-auto">{!people ? <Loading /> : !list.length ? <Empty /> : <table className="w-full"><thead><tr><th className="th">{t('employee')}</th><th className="th">{t('office')}</th><th className="th">{t('roles')}</th><th className="th">{t('active')}</th><th className="th"></th></tr></thead>
      <tbody>{list.map(p => <tr key={p.id}><td className="td"><div className="font-medium">{p.full_name || '—'}</div><div className="text-xs text-slate-500">{p.email}{p.employee_code ? ' · ' + p.employee_code : ''}</div></td><td className="td font-mono">{oc(p.office_id)}</td>
        <td className="td">{roles.filter(r => r.user_id === p.id).map(r => <span key={r.id} className="badge bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-100 mr-1 mb-1">{t('r_' + r.role)}{r.office_id ? ' · ' + oc(r.office_id) : ''}</span>)}</td>
        <td className="td">{p.active ? '✓' : '—'}</td><td className="td text-right"><button className="btn-ghost h-8" onClick={() => { setEd(p); setOk(null); setNr({ office_id: adminOffices[0]?.id || '', role: 'section_employee', section_id: '' }) }}>{t('edit')}</button></td></tr>)}</tbody></table>}</div>
    {ed && <Modal title={ed.full_name || ed.email || ''} onClose={() => setEd(null)}><ErrorBox msg={err} /><OkBox msg={ok} />
      <form onSubmit={saveProfile} className="grid sm:grid-cols-2 gap-3">
        <Field label={t('fullName')}><input className="input" value={ed.full_name} onChange={e => setEd({ ...ed, full_name: e.target.value })} /></Field>
        <Field label={t('empCode')}><input className="input" value={ed.employee_code || ''} onChange={e => setEd({ ...ed, employee_code: e.target.value })} /></Field>
        <Field label={t('office')}><select className="input" value={ed.office_id || ''} onChange={e => setEd({ ...ed, office_id: e.target.value, section_id: null })}><option value="">—</option>{(isSuper ? offices : adminOffices).map(o => <option key={o.id} value={o.id}>{o.code} — {o.name}</option>)}</select></Field>
        <Field label={t('section')}><select className="input" value={ed.section_id || ''} onChange={e => setEd({ ...ed, section_id: e.target.value })}><option value="">—</option>{sections.filter(s => s.office_id === ed.office_id).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label={t('designation')}><select className="input" value={ed.designation_id || ''} onChange={e => setEd({ ...ed, designation_id: e.target.value })}><option value="">—</option>{desig.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label={t('phone')}><input className="input" value={ed.phone || ''} onChange={e => setEd({ ...ed, phone: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ed.active} onChange={e => setEd({ ...ed, active: e.target.checked })} />{t('active')}</label>
        <div className="sm:col-span-2 flex justify-end"><button className="btn-primary">{t('save')}</button></div></form>
      <div className="mt-6 border-t border-slate-200 dark:border-navy-800 pt-4"><h3 className="font-semibold mb-2">{t('roles')}</h3>
        <ul className="mb-3 space-y-1">{roles.filter(r => r.user_id === ed.id).map(r => <li key={r.id} className="flex items-center justify-between text-sm"><span>{t('r_' + r.role)}{r.office_id ? ' · ' + oc(r.office_id) : ''}</span><button className="btn-ghost h-7 px-2 text-xs" onClick={() => revoke(r.id)}>{t('remove')}</button></li>)}</ul>
        <div className="grid sm:grid-cols-4 gap-2 items-end">
          <Field label={t('role')}><select className="input" value={nr.role} onChange={e => setNr({ ...nr, role: e.target.value as Role })}>{grantable.map(r => <option key={r} value={r}>{t('r_' + r)}</option>)}</select></Field>
          {nr.role !== 'super_admin' && <Field label={t('office')}><select className="input" value={nr.office_id} onChange={e => setNr({ ...nr, office_id: e.target.value })}>{(isSuper ? offices : adminOffices).map(o => <option key={o.id} value={o.id}>{o.code}</option>)}</select></Field>}
          {nr.role === 'section_employee' && <Field label={t('section')}><select className="input" value={nr.section_id} onChange={e => setNr({ ...nr, section_id: e.target.value })}><option value="">—</option>{sections.filter(s => s.office_id === nr.office_id).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
          <button type="button" className="btn-primary" onClick={grant}>{t('grant')}</button></div></div>
    </Modal>}</div>
}

export function Audit() {
  const { t } = useI18n()
  const [rows, setRows] = useState<{ id: number; actor: string | null; action: string; table_name: string; record_id: string | null; created_at: string }[] | null>(null); const [names, setNames] = useState<Record<string, string>>({})
  useEffect(() => { (async () => {
    const r = await supabase.from('audit_log').select('id,actor,action,table_name,record_id,created_at').order('id', { ascending: false }).limit(200)
    setRows(r.data || []); const p = await supabase.from('profiles').select('id,full_name,email'); const m: Record<string, string> = {}; (p.data || []).forEach((x: { id: string; full_name: string; email: string | null }) => { m[x.id] = x.full_name || x.email || '' }); setNames(m)
  })() }, [])
  return <div><PageHead title={t('audit')} sub="Append-only: entries cannot be edited or deleted." />
    <div className="card overflow-x-auto">{!rows ? <Loading /> : !rows.length ? <Empty /> : <table className="w-full"><thead><tr><th className="th">{t('when')}</th><th className="th">{t('who')}</th><th className="th">{t('action')}</th><th className="th">{t('table')}</th></tr></thead>
      <tbody>{rows.map(a => <tr key={a.id}><td className="td whitespace-nowrap">{fmtDate(a.created_at)} {new Date(a.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td><td className="td">{a.actor ? names[a.actor] || a.actor.slice(0, 8) : 'system'}</td><td className="td"><span className="badge bg-slate-100 dark:bg-navy-800">{a.action}</span></td><td className="td font-mono text-xs">{a.table_name}</td></tr>)}</tbody></table>}</div></div>
}
