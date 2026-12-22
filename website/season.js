import { api, main } from './post.js'
import { cue } from './animations/score.js'
export async function start() {
  if (parent !== window && location.search === '?preview')
    return import('./read.js')
  let timer,
    clock,
    offset,
    waiting = false,
    serial = 0
  async function sync() {
    const id = ++serial
    clearTimeout(timer)
    try {
      const g = await api('gate')
      if (id !== serial) return
      if (!g.opensAt) {
        clearInterval(clock)
        document.removeEventListener('visibilitychange', visible)
        main.replaceChildren()
        return import('./read.js')
      }
      offset = g.now - performance.now()
      if (!waiting) {
        waiting = true
        main.innerHTML = `<div class="solstice"><div class="mapSky" aria-hidden="true"><i></i><i></i><i></i></div>
 <div class="waitBody"><small>คืนส่งดาว　 /　 MIDNIGHT POST</small>
 <svg viewBox="0 0 320 145" aria-hidden="true"><defs><linearGradient id="moon" x2="0" y2="1"><stop stop-color="#fff9dc"/><stop offset="1" stop-color="#ff927e"/></linearGradient></defs>
 <path fill="url(#moon)" d="M186 16a60 60 0 1 0 30 78A56 56 0 0 1 186 16"/>
 <g fill="none" stroke="#ffe3c5" opacity=".7" transform="rotate(-15 160 80)"><ellipse cx="160" cy="80" rx="139" ry="24"/><path stroke-dasharray="2 6" d="M10 80Q160 6 310 80"/></g>
 <path fill="#fffbe6" d="M180 39q1 20 16 21-15 1-16 21-1-20-16-21 15-1 16-21"/></svg>
 <h1>อีกนิดเดียวก็ถึงปีใหม่</h1><p>จดหมายของคุณกำลังเดินทางผ่านดวงดาว</p>
 <div class="digits" role="timer">${['วัน', 'ชั่วโมง', 'นาที', 'วินาที'].map((t) => '<div><b>00</b>' + t + '</div>').join('')}</div>
 <footer></footer></div></div>`
      }
      const footer = main.querySelector('footer')
      footer.textContent =
        'เปิดพร้อมกัน ' +
        new Date(g.opensAt).toLocaleString('th-TH-u-ca-gregory', {
          dateStyle: 'long',
          timeStyle: 'short',
          timeZone: 'Asia/Bangkok',
        }) +
        ' น. เวลาไทย'
      clearInterval(clock)
      function tick() {
        const t = Math.max(
          0,
          Math.ceil((g.opensAt - offset - performance.now()) / 1000),
        )
        main.querySelectorAll('.digits b').forEach((node, i) => {
          const n = String(
            [
              Math.floor(t / 86400),
              Math.floor(t / 3600) % 24,
              Math.floor(t / 60) % 60,
              t % 60,
            ][i],
          ).padStart(2, '0')
          if (node.textContent !== n) {
            node.textContent = n
            if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
              node.animate(
                [
                  { transform: 'translateY(-8%)', color: '#ffb993' },
                  { transform: 'none' },
                ],
                350,
              )
          }
        })
        if (!t) footer.textContent = 'กำลังตรวจเวลาเปิดจดหมาย…'
      }
      tick()
      clock = setInterval(tick, 500)
      timer = setTimeout(
        sync,
        Math.min(30000, Math.max(500, g.opensAt - g.now + 100)),
      )
    } catch {
      if (id !== serial) return
      if (!waiting)
        main.innerHTML = '<div class="solstice">กำลังเชื่อมต่อกับไปรษณีย์…</div>'
      timer = setTimeout(sync, 5000)
    }
  }
  function visible() {
    if (!document.hidden && waiting) sync()
  }
  document.addEventListener('visibilitychange', visible)
  await sync()
}
export function responses(final, ticket) {
  if (!ticket) return
  const bar = document.createElement('div')
  bar.className = 'responses'
  bar.innerHTML =
    '<button type="button" aria-pressed="false">♡ ส่งหัวใจ</button><button type="button">เขียนตอบกลับ</button><small role="status"></small>'
  final.querySelector('nav').before(bar)
  const [heart, write] = bar.querySelectorAll('button'),
    status = bar.querySelector('small')
  const dialog = document.createElement('dialog')
  dialog.className = 'replyBox'
  dialog.innerHTML =
    '<form><label>ส่งข้อความกลับถึงผู้ส่ง<textarea required maxlength="1200" rows="5" placeholder="อยากบอกอะไรกลับไป…"></textarea></label><p role="status"></p><button>ส่งข้อความ</button><button type="button">ยกเลิก</button></form>'
  document.body.append(dialog)
  const form = dialog.querySelector('form'),
    area = form.querySelector('textarea')
  write.onclick = () => dialog.showModal()
  form.lastElementChild.onclick = () => dialog.close()
  async function submit(isHeart) {
    const message = isHeart ? '' : area.value.trim()
    if (!isHeart && !message) return
    const out = isHeart ? status : form.querySelector('p')
    const button = isHeart ? heart : form.querySelector('button')
    button.disabled = true
    out.textContent = 'กำลังส่ง…'
    try {
      await api('reply', { ticket, message, heart: isHeart })
      if (isHeart) {
        heart.textContent = '♥ ส่งแล้ว'
        heart.setAttribute('aria-pressed', 'true')
      } else {
        dialog.close()
        write.textContent = 'ส่งคำตอบแล้ว'
        write.disabled = true
        area.value = ''
      }
      status.textContent = isHeart ? 'ส่งหัวใจแล้ว' : 'ส่งข้อความเรียบร้อย'
      cue('light')
    } catch {
      button.disabled = false
      out.textContent = 'ส่งไม่สำเร็จ ลองอีกครั้งหรือเปิดจดหมายใหม่'
    }
  }
  heart.onclick = () => submit(true)
  form.onsubmit = (e) => {
    e.preventDefault()
    submit(false)
  }
}
