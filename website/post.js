import './post.css'
export const $ = (s) => document.querySelector(s),
  main = $('main'),
  esc = (x) =>
    String(x ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;')
export async function api(op, data = {}, token = '') {
  const r = await fetch('/api/post', {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
    },
    body: JSON.stringify({ ...data, op }),
  })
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
