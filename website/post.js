import './post.css'
export const $ = (s) => document.querySelector(s),
  main = $('main'),
  esc = (x) =>
    String(x ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;')
export async function api(op, { token = '', name = '' }) {
  if (op === 'status') return { closed: !/^[-_a-zA-Z0-9]{43}$/.test(token) }
  if (op !== 'open') throw new Error('ไม่รองรับคำขอนี้')
  const res = await fetch('/api/letter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ name, token }),
  })
  if (!res.ok) throw new Error('เปิดจดหมายไม่ได้ในตอนนี้ ลองใหม่อีกครั้งนะ')
  const row = await res.json()
  if (!row) return { letter: null }
  const text = Array.isArray(row.letter) ? row.letter : [row.letter]
  const scenes = (row.scenes?.length ? row.scenes : text.map(() => ({}))).map(
    (s, i) => ({
      ...s,
      text: s.text ?? text[s.index ?? i] ?? '',
      src: row.images?.[i],
      caption: row.imageCaptions?.[i],
    }),
  )
  return { letter: { ...row, scenes } }
}
import('./read.js')
