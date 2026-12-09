// Suggests register fields from the text of an official letter, memo, G.O. or proceedings.
// Works on PDF text and on OCR output (tolerates common OCR slips such as 0/O in "G.O.O.No").

export type Suggest = { letter_no?: string; letter_date?: string; sender?: string; sender_office?: string; subject?: string; reference_nos?: string; recipient?: string }

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }
function isoDate(d: number, m: number, y: number): string | undefined {
  if (y < 100) y += 2000
  if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1990 && y <= 2100)) return undefined
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
export function findDate(s: string): string | undefined {
  const t = s.replace(/[Oo](?=\d)|(?<=\d)[Oo]/g, '0')
  let m = t.match(/(\d{1,2})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{4}|\d{2})(?!\d)/)
  if (m) { const r = isoDate(+m[1], +m[2], +m[3]); if (r) return r }
  m = t.match(/(\d{1,2})(?:st|nd|rd|th)?\s*[.\-,]?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*[,.\-]?\s*(\d{4})/i)
  if (m) return isoDate(+m[1], MONTHS[m[2].toLowerCase()], +m[3])
  m = t.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})/i)
  if (m) return isoDate(+m[2], MONTHS[m[1].toLowerCase()], +m[3])
  return undefined
}

const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s:;.\-–~,]+|[\s:;\-–~,]+$/g, '').trim()
// ***** / ----- lines, and how OCR often reads them ("RERRK", "KKK")
const isRule = (l: string) => { const c = l.replace(/\s/g, ''); return /^[*\-_=~.•]{3,}$/.test(c) || /^[*KkXxRrEeOo#+]{3,12}$/.test(c) || (/^[A-Z*]{3,8}$/.test(c) && !/[AIOU]/.test(c)) }
const SALUTE = /^(sir|madam|sir\s*\/\s*madam|respected|dear|order\s*:?|orders?\s*:|proceedings\s*:?|memo\s*:?|with reference|in the reference|in continuation|the attention|ఆర్డరు|ఉత్తర్వు)/i
const SUBJ = /^(?:sub(?:ject)?|విషయం|విశయం)\s*[:;.\-–]+\s*(.*)$/i
const REFL = /^(?:ref(?:erence)?s?|read(?:\s+the\s+following)?|read\s*:|సూచిక|చదువబడినవి)\s*[:;.\-–]*\s*(.*)$/i
const TOL = /^(?:to|copy\s*to(?:\s*the)?|కు|ప్రతి)\s*[:;.\-]?\s*(.*)$/i
const DESIG = /(chief engineer|superintending engineer|executive engineer|deputy executive engineer|assistant executive engineer|assistant engineer|chief general manager|general manager|joint managing director|managing director|chairman|director|joint secretary|deputy secretary|assistant secretary|secretary|financial advis[eo]r|chief controller|controller|divisional engineer|commissioner|collector|chief personnel officer|personnel officer|accounts officer|senior accounts officer|officer|manager|principal|registrar|section officer|station head|ఇంజనీర్|డైరెక్టర్|కార్యదర్శి|అధికారి)/i

/** Normalises the common OCR slips in reference numbers: G.0.0.No0.228 -> G.O.O.No.228 */
function fixNo(s: string) {
  return s
    .replace(/\bG\s*\.?\s*[O0]\s*\.?\s*([O0]|Ms|MS|Rt|RT|P)?\s*\.?\s*N[o0]+\s*\.?/g, (_m, k) => 'G.O.' + (k ? (k === '0' ? 'O' : k) + '.' : '') + 'No.')
    .replace(/\bN[o0]{2,}\./g, 'No.')
    .replace(/\s+/g, ' ')
}

const NUMRE = /((?:G\.O\.(?:O|Ms|MS|Rt|RT|P)?\.?\s*|Lr\.?\s*|Letter\s*|Memo\.?\s*|Rc\.?\s*|Roc\.?\s*|Proc(?:eedings)?\.?\s*|U\.?O\.?\s*(?:Note\s*)?|Circular\s*|Ref\.?\s*|File\s*|D\.?\s*)No\.?\s*[:.]?\s*[A-Z0-9][^\s,;]*(?:[ ,][^\s,;]+)*?)(?=\s*,?\s*(?:Dt|Dated|Date|Read)\b|\s{2,}|$)/i

export function suggestFields(raw: string): Suggest {
  const text = raw.replace(/\r/g, '').replace(/[|]/g, ' ').replace(/[“”"]/g, '')
  const pages = text.split('\f')
  const lines = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l && l !== '\f' && !/^[^\wఀ-౿]{1,3}$/.test(l))
  const out: Suggest = {}

  // 1) Subject: "Sub:" line, or the ABSTRACT paragraph of a G.O. / proceedings
  for (let i = 0; i < lines.length && !out.subject; i++) {
    const m = lines[i].match(SUBJ)
    if (m) {
      let s = m[1]
      for (let j = i + 1; j < Math.min(lines.length, i + 5); j++) { if (isRule(lines[j]) || SALUTE.test(lines[j]) || REFL.test(lines[j]) || NUMRE.test(fixNo(lines[j]))) break; s += ' ' + lines[j] }
      out.subject = clean(s)
    }
  }
  if (!out.subject) {
    const ai = lines.findIndex((l, k) => k < 12 && /^abstract\b|^సంక్షిప్తం/i.test(l))
    if (ai >= 0) {
      let s = lines[ai].replace(/^abstract\s*[:.\-]?\s*/i, '')
      for (let j = ai + 1; j < Math.min(lines.length, ai + 8); j++) { const l = lines[j]; if (isRule(l) || NUMRE.test(fixNo(l)) || REFL.test(l) || SALUTE.test(l)) break; s += ' ' + l }
      out.subject = clean(s)
    }
  }
  if (out.subject) out.subject = out.subject.slice(0, 500)

  // 2) Letter / G.O. number and its date (top of the letter)
  const head = lines.slice(0, 30)
  for (const l0 of head) {
    const l = fixNo(l0)
    if (/^(ref|read|\d+\))/i.test(l)) continue
    const m = l.match(NUMRE)
    if (m && /\d/.test(m[1])) {
      out.letter_no = clean(m[1]).replace(/\s*\/\s*/g, '/').slice(0, 120)
      const at = l.search(/\b(dt|dated|date)\b/i)
      const d = findDate(at >= 0 ? l.slice(at) : l.slice((m.index || 0) + m[1].length)); if (d) out.letter_date = d
      break
    }
  }
  if (!out.letter_date) {
    for (const l of head) { if (/\b(dt|dated|date)\b/i.test(l) && !/^(\d+\)|ref|read)/i.test(l)) { const d = findDate(l.slice(l.search(/\b(dt|dated|date)\b/i))); if (d) { out.letter_date = d; break } } }
  }

  // 3) References: "Ref:" / "Read:" / "Read the following:" (may be on the number line) and numbered items
  let ri = lines.findIndex(l => REFL.test(l))
  let first = ri >= 0 ? (lines[ri].match(REFL)?.[1] || '') : ''
  if (ri < 0) { ri = lines.findIndex((l, k) => k < 30 && /\bread\s*(the\s+following)?\s*:/i.test(l)); if (ri >= 0) first = lines[ri].split(/\bread\s*(?:the\s+following)?\s*:/i)[1] || '' }
  if (ri >= 0) {
    const parts: string[] = []; if (clean(first)) parts.push(clean(first))
    for (let j = ri + 1; j < Math.min(lines.length, ri + 10); j++) { const l = lines[j]; if (isRule(l) || SALUTE.test(l) || SUBJ.test(l)) break; parts.push(l) }
    const refs = clean(parts.join(' ').replace(/\s+(?=\d{1,2}\s*[).]\s+\D)/g, '; ').replace(/^;\s*/, ''))
    const refs2 = refs.replace(/\s+[*KkXxRrEeOo#+ ]{3,}$/, '')
    if (refs2) out.reference_nos = fixNo(refs2).slice(0, 400)
  }

  // 4) Sender: "From" block, else the signature block (designation just above "To"/"Copy to"), else the letterhead
  const fi = lines.findIndex(l => /^from\s*[:.\-]?\s*$/i.test(l) || /^from\s*[:.\-]\s*\S/i.test(l) || /^(?:పంపినవారు|నుండి)\s*[:.\-]/.test(l))
  if (fi >= 0) {
    const block: string[] = []; const f0 = lines[fi].replace(/^(from|పంపినవారు|నుండి)\s*[:.\-]?\s*/i, ''); if (f0) block.push(f0)
    for (let j = fi + 1; j < Math.min(lines.length, fi + 6) && block.length < 4; j++) { if (TOL.test(lines[j])) break; block.push(lines[j]) }
    if (block.length) { out.sender = clean(block[0]); if (block.length > 1) out.sender_office = clean(block.slice(1).join(', ')).slice(0, 200) }
  }
  if (!out.sender) {
    const body = Math.max(0, lines.findIndex(l => SALUTE.test(l)))
    // signature sits just before the first "To" / "Copy to" that follows the body
    let ti = lines.findIndex((l, k) => k > body + 1 && /^(to|copy\s*to(\s*the)?)\s*[:.]?\s*$|^copy\s*to\b/i.test(l))
    if (ti < 0) ti = lines.findIndex((l, k) => k > body + 1 && /^yours\s+(faithfully|sincerely|truly)/i.test(l)) + 6
    if (ti > 0) {
      const win = lines.slice(Math.max(body, ti - 7), ti)
      const di = win.map(l => DESIG.test(l) && l.length < 80 && !/^(encl|by order|to\b|\(by order)/i.test(l)).lastIndexOf(true)
      if (di >= 0) {
        const des = clean(win[di]); const nm = di > 0 ? win[di - 1] : ''
        const isName = nm && nm.length < 60 && /^[A-Z.\s,]+$/.test(nm.replace(/[0-9]/g, '')) && !DESIG.test(nm) && !/(order|corporation|limited|encl)/i.test(nm)
        out.sender = isName ? `${clean(nm.replace(/\b1\.A\.S\b/g, 'I.A.S').replace(/L\.(?=\s*S\.)/, 'I.'))}, ${titleCase(des)}` : titleCase(des)
        const after = win.slice(di + 1).filter(x => !/^(to|copy|encl)/i.test(x)).join(', ')
        if (after) out.sender_office = clean(after).slice(0, 200)
      }
    }
  }
  if (!out.sender_office) {
    const by = text.replace(/\s+/g, ' ').match(/by order and in the name of (?:the )?(.+?)\)/i)
    if (by) out.sender_office = titleCase(clean(by[1]))
  }
  if (!out.sender_office) {
    const lh = lines.slice(0, 5).find(l => /(corporation|limited|ltd|government|department|office|company|board|council|నిగమ|ప్రభుత్వ|కార్యాలయం)/i.test(l))
    if (lh) out.sender_office = /^[A-Z\s.,&()-]+$/.test(lh) ? titleCase(clean(lh)) : clean(lh)
  }
  void pages
  return out
}

function titleCase(s: string) {
  if (s !== s.toUpperCase()) return s
  const keep = /^(APGENCO|APTRANSCO|APSPDCL|APEPDCL|APCPDCL|SCCL|NTTPS|RTPP|KTPS|VTPS|O&M|HR|IR|ERP|IT|IS|II|III|IV|I\.A\.S\.?|IAS|CMD|MD|JMD|CE|SE|EE|DE|AE|GM|CGM|FA|CCA|JS|DS|AS|PO|AO|SAO|VS|VJA|AP|TS|GO|U\.O\.?)$/
  return s.split(/(\s+)/).map(w => keep.test(w.replace(/[,()]/g, '')) ? w : w.charAt(0) + w.slice(1).toLowerCase()).join('').replace(/\b(Of|And|The|In|To|For|On)\b/g, x => x.toLowerCase()).replace(/^./, c => c.toUpperCase())
}
