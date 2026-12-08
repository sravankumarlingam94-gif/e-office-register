// Reads an uploaded letter (PDF or photo) entirely in the browser and suggests register fields.
// Nothing is sent to any external service: PDF text is read with PDF.js and scanned pages / photos
// are recognised with Tesseract running locally (English + Telugu).
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export type Progress = (msg: string, pct?: number) => void
export type Extracted = { text: string; pages: number; ocr: boolean }
export type Suggest = { letter_no?: string; letter_date?: string; sender?: string; sender_office?: string; subject?: string; reference_nos?: string; recipient?: string }

const MAX_PAGES = 4

async function ocrCanvases(canvases: HTMLCanvasElement[], progress: Progress): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  progress('ocrLoad', 0)
  const worker = await createWorker(['eng', 'tel'], 1, {
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') progress('ocrRun', Math.round(m.progress * 100)) },
  })
  let out = ''
  try {
    for (let i = 0; i < canvases.length; i++) {
      progress('ocrRun', 0)
      const { data } = await worker.recognize(canvases[i])
      out += (i ? '\n\f\n' : '') + data.text
    }
  } finally { await worker.terminate() }
  return out
}

function imageToCanvas(file: Blob, maxSide = 2400): Promise<HTMLCanvasElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image()
    img.onload = () => {
      const s = Math.min(1, maxSide / Math.max(img.width, img.height))
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
      const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url); res(c)
    }
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('This image format cannot be read. Please use JPG, PNG or PDF.')) }
    img.src = url
  })
}

/** Photos are stored as JPEG (smaller, and accepted by the document store). */
export async function normaliseImage(file: File): Promise<File> {
  const c = await imageToCanvas(file)
  const blob: Blob = await new Promise((r, j) => c.toBlob(b => (b ? r(b) : j(new Error('Image conversion failed'))), 'image/jpeg', 0.85))
  const base = (file.name || 'letter').replace(/\.[^.]+$/, '')
  return new File([blob], base + '.jpg', { type: 'image/jpeg' })
}

export async function extractFile(file: File, progress: Progress): Promise<Extracted> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    progress('reading')
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
    const n = Math.min(doc.numPages, MAX_PAGES); let text = ''
    for (let i = 1; i <= n; i++) {
      const pg = await doc.getPage(i); const tc = await pg.getTextContent()
      let line = '', lastY: number | null = null
      for (const it of tc.items as { str: string; transform: number[]; hasEOL?: boolean }[]) {
        const y = it.transform[5]
        if (lastY !== null && Math.abs(y - lastY) > 3) { text += line.trimEnd() + '\n'; line = '' }
        line += it.str + (it.hasEOL ? '' : ''); lastY = y
      }
      text += line.trimEnd() + '\n\f\n'
    }
    if (text.replace(/\s/g, '').length > 80) return { text, pages: doc.numPages, ocr: false }
    // Scanned PDF: render pages and recognise them.
    const canvases: HTMLCanvasElement[] = []
    for (let i = 1; i <= n; i++) {
      const pg = await doc.getPage(i); const vp = pg.getViewport({ scale: 2 })
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height
      await pg.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise; canvases.push(c)
    }
    return { text: await ocrCanvases(canvases, progress), pages: doc.numPages, ocr: true }
  }
  progress('reading')
  const c = await imageToCanvas(file)
  return { text: await ocrCanvases([c], progress), pages: 1, ocr: true }
}

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }
function isoDate(d: number, m: number, y: number): string | undefined {
  if (y < 100) y += 2000
  if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1990 && y <= 2100)) return undefined
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
export function findDate(s: string): string | undefined {
  let m = s.match(/(\d{1,2})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{4}|\d{2})(?!\d)/)
  if (m) { const r = isoDate(+m[1], +m[2], +m[3]); if (r) return r }
  m = s.match(/(\d{1,2})(?:st|nd|rd|th)?\s*[.\-,]?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*[,.\-]?\s*(\d{4})/i)
  if (m) return isoDate(+m[1], MONTHS[m[2].toLowerCase()], +m[3])
  m = s.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})/i)
  if (m) return isoDate(+m[2], MONTHS[m[1].toLowerCase()], +m[3])
  return undefined
}

const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s:.\-–,]+|[\s:.\-–,]+$/g, '').trim()
const STOP = /^\s*(sir|madam|sir\/madam|respected|ref|reference|read|sub|subject|\*{2,}|-{3,}|_{3,}|with reference|copy to|encl|వి(ష|శ)యం|సూచిక)/i

export function suggestFields(raw: string): Suggest {
  const text = raw.replace(/\r/g, '').replace(/[|]/g, ' ')
  const lines = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l && l !== '\f')
  const out: Suggest = {}

  // Subject (may run over several lines)
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(?:sub(?:ject)?|విషయం|విశయం)\s*[:;.\-–]+\s*(.*)$/i)
    if (m) {
      let s = m[1]
      for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) { if (STOP.test(lines[j]) || /^[*\-_=~.\s]{3,}$/.test(lines[j]) || /^(ref|read|reference)\b/i.test(lines[j])) break; s += ' ' + lines[j] }
      out.subject = clean(s).slice(0, 500); break
    }
  }
  // References
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(?:ref(?:erence)?s?|read|సూచిక)\s*[:;.\-–]+\s*(.*)$/i)
    if (m) {
      let s = m[1]
      for (let j = i + 1; j < Math.min(lines.length, i + 5); j++) { if (/^(sir|madam|respected|order|with reference)/i.test(lines[j]) || /^[*\-_=~.\s]{3,}$/.test(lines[j])) break; s += ' ' + lines[j] }
      out.reference_nos = clean(s).slice(0, 300); break
    }
  }
  // Letter number + date (search the top part of the letter first)
  const head = lines.slice(0, 25)
  const NO = /\b(?:lr\.?|letter|memo|rc\.?|roc\.?|proc(?:eedings)?\.?|u\.?o\.?(?:\s*note)?|g\.?\s*o\.?\s*(?:ms|rt|p)?\.?|circular|ref\.?|file|e-?office\s*file)?\s*no\.?\s*[:.]?\s*([A-Z0-9][A-Za-z0-9/\-.()&,# ]{2,90})/i
  for (const l of head) {
    const m = l.match(NO)
    if (m && /\d/.test(m[1])) {
      const v = m[1].split(/\b(?:dt|dated|date)\b\.?/i)[0]
      out.letter_no = clean(v).slice(0, 120)
      const d = findDate(l.slice(l.search(/\b(?:dt|dated|date)\b/i) >= 0 ? l.search(/\b(?:dt|dated|date)\b/i) : 0)); if (d) out.letter_date = d
      break
    }
  }
  if (!out.letter_date) {
    for (const l of head) { if (/\b(dt|dated|date)\b/i.test(l)) { const d = findDate(l); if (d) { out.letter_date = d; break } } }
    if (!out.letter_date) for (const l of head) { const d = findDate(l); if (d) { out.letter_date = d; break } }
  }
  // Sender: "From" block, else the signature block, else the letterhead
  const fi = lines.findIndex(l => /^from\s*[:.\-]?\s*$/i.test(l) || /^from\s*[:.\-]\s*\S/i.test(l) || /^(?:పంపినవారు|నుండి)\s*[:.\-]?/.test(l))
  if (fi >= 0) {
    const first = lines[fi].replace(/^(from|పంపినవారు|నుండి)\s*[:.\-]?\s*/i, '')
    const block: string[] = []; if (first) block.push(first)
    for (let j = fi + 1; j < Math.min(lines.length, fi + 6) && block.length < 4; j++) { if (/^to\b|^(?:స్వీకర్త|కు)\s*[:.]/i.test(lines[j])) break; block.push(lines[j]) }
    if (block.length) { out.sender = clean(block[0]); if (block.length > 1) out.sender_office = clean(block.slice(1).join(', ')).slice(0, 200) }
    const ti = lines.findIndex((l, k) => k > fi && /^to\s*[:.\-]?/i.test(l))
    if (ti >= 0) { const r = lines[ti].replace(/^to\s*[:.\-]?\s*/i, '') || lines[ti + 1] || ''; if (r) out.recipient = clean(r).slice(0, 200) }
  }
  if (!out.sender) {
    const DESIG = /(chief engineer|superintending engineer|executive engineer|deputy executive engineer|assistant executive engineer|assistant engineer|chief general manager|general manager|joint managing director|managing director|director|secretary|financial adviser|controller|chief controller|divisional engineer|commissioner|collector|officer|manager|accounts officer|principal|registrar|section officer|యాజమాన్యం|ఇంజనీర్|డైరెక్టర్|కార్యదర్శి)/i
    const yi = lines.findIndex(l => /^yours\s+(faithfully|sincerely|truly)/i.test(l))
    const tail = yi >= 0 ? lines.slice(yi + 1, yi + 7) : lines.slice(-12)
    const d = tail.find(l => DESIG.test(l) && l.length < 90)
    if (d) { out.sender = clean(d); const k = tail.indexOf(d); const o = tail.slice(k + 1, k + 3).filter(x => !/^(copy|to|encl)/i.test(x)).join(', '); if (o) out.sender_office = clean(o).slice(0, 200) }
  }
  if (!out.sender_office) {
    const lh = lines.slice(0, 5).find(l => /(corporation|limited|ltd|government|department|office|company|board|council|నిగమ|ప్రభుత్వ|కార్యాలయం)/i.test(l))
    if (lh) out.sender_office = clean(lh).slice(0, 200)
  }
  return out
}

export async function sha256(file: Blob): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join('')
}
