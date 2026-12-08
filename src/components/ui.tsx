import type { ReactNode } from 'react'
import { useI18n } from '../lib/i18n'
export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-3 mb-5"><div><h1 className="text-2xl font-bold text-navy-900 dark:text-white">{title}</h1>{sub && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{sub}</p>}</div><div className="flex flex-wrap gap-2">{actions}</div></div>
}
export function Loading() { const { t } = useI18n(); return <div className="p-8 text-center text-slate-500"><span className="inline-block w-5 h-5 mr-2 align-middle rounded-full border-2 border-navy-300 border-t-navy-700 animate-spin" />{t('loading')}</div> }
export function Empty({ text }: { text?: string }) { const { t } = useI18n(); return <div className="p-10 text-center text-slate-500 dark:text-slate-400">{text || t('empty')}</div> }
export function ErrorBox({ msg }: { msg: string | null }) { return msg ? <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 text-red-800 dark:bg-red-950 dark:border-red-900 dark:text-red-200 px-4 py-3 text-sm">{msg}</div> : null }
export function OkBox({ msg }: { msg: string | null }) { return msg ? <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-900 dark:text-emerald-200 px-4 py-3 text-sm">{msg}</div> : null }
export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) { return <label className={wide ? 'sm:col-span-2' : ''}><span className="label">{label}</span>{children}</label> }
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 overflow-y-auto" onClick={onClose}>
    <div className="card w-full max-w-2xl mt-10 p-6" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
      <div className="flex justify-between items-center mb-4"><h2 className="text-lg font-bold">{title}</h2><button className="btn-ghost h-8 px-3" onClick={onClose} aria-label="Close">✕</button></div>{children}</div></div>
}
const PCOL: Record<string, string> = { normal: 'bg-slate-100 text-slate-700 dark:bg-navy-800 dark:text-slate-200', urgent: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100', most_urgent: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100' }
export function Pri({ p }: { p: string }) { const { t } = useI18n(); return <span className={'badge ' + (PCOL[p] || PCOL.normal)}>{t('p_' + p)}</span> }
export function Stat({ s }: { s: string }) { const { t } = useI18n(); const c = s === 'closed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100' : 'bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-100'; return <span className={'badge ' + c}>{t('s_' + s)}</span> }
export function Pager({ page, pages, setPage }: { page: number; pages: number; setPage: (n: number) => void }) {
  const { t } = useI18n(); if (pages <= 1) return null
  return <div className="flex items-center justify-end gap-2 p-3 text-sm"><button className="btn-ghost h-8" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('prev')}</button><span>{page} {t('of')} {pages}</span><button className="btn-ghost h-8" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('next')}</button></div>
}
export const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'
