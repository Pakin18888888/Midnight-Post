import './post.css'
export const $ = (s) => document.querySelector(s),
  main = $('main'),
  esc = (x) =>
    String(x ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;')
export async function api(op, data = {}, token = '') {
  if (op === 'open')
    data = {
      ...data,
      requestId: Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join(''),
    }
  let r
  for (let i = 0; i < 2; i++) {
    const ctrl = new AbortController(),
      timeout = setTimeout(() => ctrl.abort(), 25000)
    try {
      r = await fetch('/api/post', {
        signal: ctrl.signal,
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({ ...data, op }),
      })
      if (r.status < 500) break
    } catch {
      r = null
    } finally {
      clearTimeout(timeout)
    }
    if (
      i ||
      !['gate', 'status', 'open', 'shared', 'list', 'reply', 'finish', 'config'].includes(
        op,
      )
    )
      break
    await new Promise((done) => setTimeout(done, 350 + Math.random() * 500))
  }
  if (!r || r.status >= 500) throw Error('ติดต่อระบบไม่ได้ ลองอีกครั้งนะ')
  if (token && r.status === 401) window.dispatchEvent(new Event('expired'))
  if (!r.ok)
    throw Error(
      {
        401: 'กรุณาเข้าสู่ระบบอีกครั้ง',
        403: 'ไม่มีสิทธิ์ผู้ดูแล',
        409: 'ชื่อค้นหาซ้ำ',
        412: 'ข้อมูลเปลี่ยนไป กรุณาโหลดใหม่ก่อนบันทึก',
        429: 'ลองใหม่ในอีกสักครู่',
      }[r.status] || 'ตรวจสอบข้อมูลและการเชื่อมต่ออีกครั้ง',
    )
  return r.json()
}
if (location.pathname.startsWith('/admin')) import('./desk.js')
else import('./season.js').then((m) => m.start())
