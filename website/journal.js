import { esc } from './post.js'
import { normalize } from './server/lookup.js'
export function dashboard(panel, rows, call, say, date, sharedMessages = [], timeline = []) {
  const originals = rows
  const host = document.createElement('div')
  panel.prepend(host)
  host.innerHTML =
    '<details class="inbox"><summary></summary><div class="mailSources" role="group" aria-label="ประเภทจดหมาย"><button type="button" data-source="private"></button><button type="button" data-source="shared"></button></div><div class="tools"><select aria-label="กรอง"><option value="">ทั้งหมด</option><option value="fresh">ยังไม่อ่าน</option><option value="favorite">รายการโปรด</option><option value="pinned">ปักหมุด</option></select><select aria-label="ขนาด"><option>ต้นฉบับ</option><option>Story 1080 × 1920</option></select><select aria-label="โทนภาพ"><option>กลางคืน</option><option>ป่าสน</option><option>รุ่งเช้า</option><option>เลือกสีเอง</option></select><input type="color" aria-label="สีท้องฟ้า" value="#614989"><button value="book">สมุด PDF ทั้งสองกล่อง</button><button value="zip">โหลด ZIP</button><button value="grid">รวมภาพ</button></div><div class="feed"></div></details><div class="tools"><button value="test">ซ้อมเปิดจดหมาย</button><button value="clock">ซ้อม 23:59:50</button></div><details><summary>ใครเปิดก่อนหลังเที่ยงคืน · เวลาไทย</summary><ol class="firstReads"></ol></details><details><summary>เส้นทางจดหมาย</summary><div class="tracking"></div></details>'
  const q = (s) => host.querySelector(s),
    [filter, size, tint] = host.querySelectorAll('select')
  let shared = false, items = [],
    busy = false
  let book=[], previous
  const alert=document.createElement('div')
  alert.setAttribute('role','status')
  alert.className='mailNotice'
  host.prepend(alert)
  function draw() {
    q('.firstReads').innerHTML=timeline.map(x=>'<li><b>'+esc(x.name)+'</b> · '+(x.shared?'กลาง':'ส่วนตัว')+' · '+date(x.at)+'</li>').join('') || '<li>ยังไม่มีผู้เปิดหลังเที่ยงคืน</li>'
    const live = rows.filter((r) => r.draft.status === 'published')
    const privateMessages = rows
      .flatMap((r) =>
        (r.messages || []).map((m) => ({ ...m, name: r.draft.displayName })),
      )
    const all = [...(shared ? sharedMessages : privateMessages)]
      .sort(
        (a, b) =>
          Number(!!b.pinned) - Number(!!a.pinned) ||
          Date.parse(b.at) - Date.parse(a.at),
      )
    items = all.filter((m) =>
      filter.value === 'fresh' ? !m.read : !filter.value || m[filter.value],
    )
    for (const button of host.querySelectorAll('[data-source]')) {
      const guest = button.dataset.source === 'shared'
      button.setAttribute('aria-pressed', String(shared === guest))
      button.textContent = (guest ? 'จดหมายกลาง · ' : 'ส่วนตัว · ') + (guest ? sharedMessages : privateMessages).length
    }
    const combined = [...privateMessages,...sharedMessages]
    book=[...combined].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))
    const fresh=combined.filter(m=>previous && previous.get(m.nonce)!==m.at)
    if(fresh.length) alert.textContent='มีหัวใจหรือคำตอบใหม่ '+fresh.length+' รายการ · '+new Date().toLocaleTimeString('th-TH')
    previous=new Map(combined.map(m=>[m.nonce,m.at]))
    q('summary').textContent =
      'ข้อความตอบกลับและหัวใจ · ' +
      combined.length +
      '  /  ยังไม่อ่าน ' +
      combined.filter((m) => !m.read).length
    q('.feed').innerHTML =
      items
        .map(
          (m, i) =>
            '<article data-j="' +
            i +
            '"><b>' +
            esc(m.name) +
            (m.heart ? ' ♥' : '') +
            '</b> <time>' +
            date(m.at) +
            '</time><p>' +
            esc(m.text) +
            '</p><div class="tools"><button data-photo="' +
            i +
            '">บันทึกเป็นรูป</button>' +
            ['read', 'favorite', 'pinned']
              .map(
                (f, k) =>
                  '<button value="' +
                  f +
                  '" aria-pressed="' +
                  !!m[f] +
                  '">' +
                  [m.read ? 'อ่านแล้ว' : 'ยังไม่อ่าน', '★ โปรด', 'ปักหมุด'][k] +
                  '</button>',
              )
              .join('') +
            '</div></article>',
        )
        .join('') || 'ยังไม่มีคำตอบ'
    const counts = live.map((r) => [
      r.reads > 0,
      r.finished,
      r.messages?.some((m) => m.heart),
      r.messages?.some((m) => m.text),
    ])
    q('.tracking').innerHTML =
      '<p>เผยแพร่ ' +
      live.length +
      ' · ยังไม่เปิด ' +
      live.filter((r) => !r.reads).length +
      ' · ' +
      ['เปิด', 'ถึงตอนจบ', 'หัวใจ', 'ตอบกลับ']
        .map((t, i) => t + ' ' + counts.filter((x) => x[i]).length)
        .join(' · ') +
      '</p>' +
      live
        .map(
          (r, i) =>
            '<p>' +
            esc(r.draft.displayName) +
            '　' +
            (r.reads || 0) +
            ' ครั้ง　' +
            counts[i]
              .map((x, j) => (x ? ['เปิด', 'ถึงตอนจบ', '♥', 'ตอบแล้ว'][j] : ''))
              .join(' ') +
            '</p>',
        )
        .join('')
  }
  draw()
  filter.onchange = draw
  const timer = setInterval(async () => {
    if (document.hidden || busy || document.querySelector('dialog[open]'))
      return
    try {
      const {rows:next, sharedMessages:guests=[],timeline:history=[]} = await call('summary')
      if (!busy && JSON.stringify([rows,sharedMessages,timeline]) !== JSON.stringify([next,guests,history])) {
        timeline = history
        sharedMessages = guests
        rows = next
        draw()
      }
    } catch {
      clearInterval(timer)
      say('หยุดอัปเดตชั่วคราว ลองเปิดภาพรวมใหม่')
    }
  }, 20000)
  host.onclick = async (e) => {
    const b = e.target.closest('button')
    if (!b || busy) return
    if (b.dataset.source) {
      shared = b.dataset.source === 'shared'
      filter.value = ''
      draw()
      return
    }
    const op = b.value,
      m = items[+b.closest('article')?.dataset.j]
    busy = b.disabled = true
    try {
      if(op==='book'){
        if(!book.length) return say('ยังไม่มีคำตอบสำหรับทำสมุด')
        const {saveBook}=await import('./keepsake.js')
        await saveBook(book,(i,n)=>say('กำลังทำสมุด '+i+' / '+n))
        say('สร้างสมุดคำตอบเรียบร้อย')
        return
      }
      if (op === 'clock' || op === 'test')
        return await rehearse(originals, call, op)
      if (['pinned', 'read', 'favorite'].includes(op)) {
        await call('flag', { key: m.nonce, field: op, value: !m[op] })
        for (const r of shared ? [{messages: sharedMessages}] : rows)
          for (const item of r.messages || [])
            if (item.nonce === m.nonce) item[op] = !m[op]
        draw()
        return
      }
      const colors = [
        null,
        ['#031e27', '#0c3842', '#256255', '#a6a762', '#ffd28d'],
        ['#361939', '#6e2b53', '#ab5770', '#ffab84', '#ffeac1'],
        ['#10112c', '#282343', q('input').value, '#d38586', '#ffdebf'],
      ][tint.selectedIndex]
      const style = (x) => ({
        ...x,
        story: size.selectedIndex,
        colors,
        art: tint.selectedIndex,
      })
      const { previewReply, drawReply } = await import('./reply-image.js')
      if (m) return await previewReply(style(m))
      if (!items.length) return
      const files = {},
        c = document.createElement('canvas'),
        n = Math.ceil(Math.sqrt(items.length)),
        w = Math.min(540, Math.floor(3600 / n)),
        h = Math.round((w * 16) / 9)
      c.width = w * n
      c.height = h * Math.ceil(items.length / n)
      let i = 0
      for (const x of [...items]) {
        const blob = await drawReply({
          ...style(x),
          story: op === 'grid' || size.selectedIndex,
        })
        if (op === 'zip')
          files[++i + '.png'] = new Uint8Array(await blob.arrayBuffer())
        else {
          const img = new Image()
          img.src = URL.createObjectURL(blob)
          await img.decode()
          c.getContext('2d').drawImage(
            img,
            (i % n) * w,
            Math.floor(i / n) * h,
            w,
            h,
          )
          URL.revokeObjectURL(img.src)
          i++
        }
      }
      const a = document.createElement('a')
      a.download = 'Midnight-Post.' + (op === 'zip' ? 'zip' : 'png')
      a.href = URL.createObjectURL(
        op === 'zip'
          ? new Blob([(await import('fflate')).zipSync(files, { level: 0 })])
          : await new Promise((r) => c.toBlob(r)),
      )
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    } catch (err) {
      say(err.message)
    } finally {
      busy = b.disabled = false
    }
  }
  return () => clearInterval(timer)
}
async function rehearse(rows, call, op) {
  const d = document.createElement('dialog')
  d.className = 'rehearse'
  d.innerHTML = '<button>ปิดการซ้อม</button> ไม่มีผลต่อยอดจริง<div></div>'
  document.body.append(d)
  d.showModal()
  d.onclose = () => d.remove()
  d.querySelector('button').onclick = () => d.close()
  const area = d.querySelector('div')
  if (op === 'clock') {
    const { celebrate, countdown } = await import('./midnight.js')
    area.innerHTML =
      '<div class="solstice"><div class="waitBody"><svg viewBox="0 0 200 160"><circle cx="100" cy="80" r="55" fill="#ffd598"/></svg><div class="digits"></div></div></div>'
    for (let t = 10; t > 0 && d.open; t--) {
      countdown(area.firstChild, t)
      await new Promise((r) => setTimeout(r, 1000))
    }
    if (d.open) {
      area.replaceChildren()
      await celebrate(d)
      d.close()
    }
    return
  }
  area.innerHTML =
    '<form><input required placeholder="ชื่อค้นหา"><button>เปิดตัวอย่าง</button><p></p></form>'
  area.firstChild.onsubmit = async (e) => {
    e.preventDefault()
    const key = normalize(area.querySelector('input').value),
      r = rows.find((x) => key && x.draft.aliases.map(normalize).includes(key))
    const p = area.querySelector('p')
    if (!r) {
      p.textContent = 'ไม่พบชื่อ'
      return
    }
    try {
      const letter = structuredClone(r.draft)
      letter.sandbox = true
      const src = async (asset) =>
        asset ? (await call('media', { id: r.id, asset })).url : null
      letter.cover = await src(letter.cover)
      for (const s of letter.scenes) s.src = await src(s.asset)
      const frame = document.createElement('iframe')
      const sendPreview = () =>
        frame.contentWindow.postMessage({ letter }, location.origin)
      const ready = (e) => {
        if (
          e.source === frame.contentWindow &&
          e.origin === location.origin &&
          e.data?.previewReady
        )
          sendPreview()
      }
      window.addEventListener('message', ready)
      d.addEventListener('close', () =>
        window.removeEventListener('message', ready),
      )
      frame.src = '/?preview'
      area.replaceChildren(frame)
    } catch {
      p.textContent = 'เปิดตัวอย่างไม่ได้'
    }
  }
}
