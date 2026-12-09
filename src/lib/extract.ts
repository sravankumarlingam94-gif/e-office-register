// Reads an uploaded letter (PDF or photo) entirely in the browser and suggests register fields.
// Nothing is sent to any external service: PDF text is read with PDF.js and scanned pages / photos
// are recognised with Tesseract running locally (English + Telugu).
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export type Progress = (msg: string, pct?: number, page?: number, of?: number) => void
export type Extracted = { text: string; pages: number; ocr: boolean }

const MAX_PAGES = 4

// The OCR engine and language data are served from this site (public/ocr), so no letter
// content and no request leaves for any third-party server.
const ocrBase = () => new URL('ocr/', location.href).href
async function makeWorker(langs: string[], progress: Progress) {
  const { createWorker } = await import('tesseract.js')
  return createWorker(langs, 1, {
    workerPath: ocrBase() + 'worker.min.js', corePath: ocrBase(), langPath: ocrBase(), gzip: true,
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') progress('ocrRun', Math.round(m.progress * 100)) },
  })
}
const latinWords = (t: string) => (t.match(/[A-Za-z]{3,}/g) || []).length
const teluguChars = (t: string) => (t.match(/[\u0C00-\u0C7F]/g) || []).length

async function ocrCanvases(canvases: HTMLCanvasElement[], progress: Progress): Promise<string> {
  progress('ocrLoad', 0)
  // English first (most office letters); switch to Telugu + English when the page is mainly Telugu.
  let worker = await makeWorker(['eng'], progress)
  const texts: string[] = []
  try {
    for (let i = 0; i < canvases.length; i++) {
      progress('ocrPage', undefined, i + 1, canvases.length)
      let { data } = await worker.recognize(canvases[i])
      if (i === 0 && latinWords(data.text) < 25) {
        await worker.terminate(); progress('ocrLoad', 0)
        worker = await makeWorker(['tel', 'eng'], progress)
        const r = await worker.recognize(canvases[i])
        if (teluguChars(r.data.text) > 20 || latinWords(r.data.text) > latinWords(data.text)) data = r.data
      }
      texts.push(data.text)
    }
  } finally { await worker.terminate() }
  return texts.join('\n\f\n')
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
      // Rebuild lines from positioned text pieces: group by baseline, order left to right, keep word gaps.
      const items = (tc.items as { str: string; transform: number[]; width: number }[]).filter(it => it.str !== undefined)
      const rows: { y: number; parts: { x: number; w: number; s: string }[] }[] = []
      for (const it of items) {
        const y = it.transform[5], x = it.transform[4]
        let r = rows.find(r => Math.abs(r.y - y) < 3)
        if (!r) { r = { y, parts: [] }; rows.push(r) }
        r.parts.push({ x, w: it.width || 0, s: it.str })
      }
      rows.sort((a, b) => b.y - a.y)
      for (const r of rows) {
        r.parts.sort((a, b) => a.x - b.x); let line = '', end = -1e9
        for (const p of r.parts) { if (line && p.x - end > 1.5 && !line.endsWith(' ') && !p.s.startsWith(' ')) line += ' '; line += p.s; end = p.x + p.w }
        if (line.trim()) text += line.trimEnd() + '\n'
      }
      text += '\f\n'
    }
    if ((text.match(/[A-Za-z]{3,}/g) || []).length >= 40 || (text.match(/[\u0C00-\u0C7F]/g) || []).length > 80) return { text, pages: doc.numPages, ocr: false }
    // Scanned PDF: render pages and recognise them.
    const canvases: HTMLCanvasElement[] = []
    for (let i = 1; i <= n; i++) {
      const pg = await doc.getPage(i); const vp = pg.getViewport({ scale: 3 })
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height
      await pg.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise; canvases.push(c)
    }
    return { text: await ocrCanvases(canvases, progress), pages: doc.numPages, ocr: true }
  }
  progress('reading')
  const c = await imageToCanvas(file)
  return { text: await ocrCanvases([c], progress), pages: 1, ocr: true }
}

export { findDate, suggestFields } from './parse'
export type { Suggest } from './parse'

export async function sha256(file: Blob): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join('')
}
