function wrap(c, text, width) {
  const words = new Intl.Segmenter('th', { granularity: 'word' })
  const chars = new Intl.Segmenter('th', { granularity: 'grapheme' })
  const lines = []
  for (const para of text.split(/\r?\n/)) {
    const phrases = para.trim().split(/\s+/u)
    if (
      phrases.length === 2 &&
      c.measureText(para).width > width &&
      phrases.every((p) => c.measureText(p).width <= width) &&
      Math.min(...phrases.map((p) => c.measureText(p).width)) > width * 0.32
    ) {
      lines.push(...phrases)
      continue
    }
    let line = ''
    function add(part) {
      if (c.measureText(line + part).width > width && line) {
        lines.push(line.trimEnd())
        line = ''
      }
      if (line || part.trim()) line += part
    }
    for (const { segment } of words.segment(para)) {
      if (c.measureText(segment).width > width) {
        for (const glyph of chars.segment(segment)) add(glyph.segment)
      } else add(segment)
    }
    lines.push(line)
  }
  return lines
}
export async function drawReply(m) {
  await Promise.all([
    document.fonts.load('600 56px "Noto Serif Thai"', 'ข้อความ'),
    document.fonts.load('48px "Noto Sans Thai"', 'คำตอบ'),
    document.fonts.load('italic 62px "Instrument Serif"', 'Midnight'),
  ])
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d')
  const text = m.text || 'ส่งหัวใจให้คิน'
  const size = text.length > 300 ? 40 : text.length > 80 ? 48 : 60
  const font = '600 ' + size + 'px "Noto Serif Thai",serif'
  c.font = font
  let lines = wrap(c, text, 862)
  if (lines.length > 180) lines = wrap(c, text.replace(/\s*\n\s*/g, ' '), 862)
  const step = Math.round(size * 1.7)
  const h = Math.max(m.story ? 1920 : 1350, 920 + lines.length * step)
  if (h > 14500) throw Error('Image too tall')
  canvas.width = 1080
  canvas.height = h
  const grad = c.createLinearGradient(0, 0, 0, h)
  ;(
    m.colors || ['#0b0c29', '#272150', '#453577', '#c57da4', '#ffbd98']
  ).forEach((v, i) => grad.addColorStop([0, 0.28, 0.65, 0.9, 1][i], v))
  c.fillStyle = grad
  c.fillRect(0, 0, 1080, h)
  function light(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  light(540, 270, 325, '#ff9a8055')
  light(540, h - 130, 460, '#ffdeaa99')
  let seed = 343
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 310; i++) {
    const x = rand() * 1080,
      y = rand() * h
    if (x > 84 && x < 996 && y > 415 && y < h - 245) continue
    c.fillStyle = 'rgba(255,236,206,' + (0.22 + rand() * 0.72) + ')'
    c.beginPath()
    c.arc(x, y, rand() * 2.3 + 0.5, 0, 2 * Math.PI)
    c.fill()
  }
  c.save()
  c.translate(540, 280)
  c.strokeStyle = '#ffe4b4a8'
  c.lineWidth = 1.8
  c.beginPath()
  c.ellipse(0, 0, 248, 42, -0.24, 0, 2 * Math.PI)
  c.stroke()
  c.shadowColor = '#ffa07d'
  c.shadowBlur = 46
  const moon = c.createLinearGradient(0, -98, 0, 98)
  moon.addColorStop(0, '#fffbe0')
  moon.addColorStop(1, '#ff977f')
  c.fillStyle = moon
  if (m.art === 2) {
    c.beginPath()
    c.arc(0, 0, 85, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 20; i++) {
      c.rotate(Math.PI / 10)
      c.fillRect(-2, 97, 4, i % 2 ? 16 : 28)
    }
  } else if (m.art === 1) {
    for (let j = -1; j <= 1; j++)
      c.fill(
        new Path2D(
          'M' + j * 85 + ' ' + (-120 + Math.abs(j) * 45) + 'l-62 171h124Z',
        ),
      )
  } else {
    c.fill(new Path2D('M42 -94 A102 102 0 1 0 96 38 A97 97 0 0 1 42 -94'))
    c.fillStyle = '#fff4d3'
    c.fill(
      new Path2D(
        'M48 -65 Q50 -28 79 -25 Q50 -22 48 15 Q46 -22 17 -25 Q46 -28 48 -65',
      ),
    )
  }
  c.restore()
  for (const [fill, points] of [
    [
      '#725380',
      [
        [0, 267],
        [204, 115],
        [316, 171],
        [565, 19],
        [866, 188],
        [925, 140],
        [1080, 248],
      ],
    ],
    [
      '#3d315e',
      [
        [0, 192],
        [182, 95],
        [281, 111],
        [516, 19],
        [760, 72],
        [1080, 221],
      ],
    ],
    [
      '#171634',
      [
        [0, 139],
        [266, 39],
        [430, 62],
        [700, 15],
        [890, 96],
        [1080, 128],
      ],
    ],
  ]) {
    c.fillStyle = fill
    c.beginPath()
    c.moveTo(0, h)
    for (const [x, y] of points) c.lineTo(x, h - y)
    c.lineTo(1080, h)
    c.fill()
  }
  c.strokeStyle = '#ffe3b955'
  c.lineWidth = 2
  c.strokeRect(34, 34, 1012, h - 68)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#ffdfbb'
  c.font = 'italic 58px "Instrument Serif"'
  c.fillText('Midnight Post', 540, 103)
  const y = (h + 430 - 474 - lines.length * step) / 2
  c.font = 'italic 138px "Instrument Serif"'
  c.fillText('“', 540, y + 10)
  c.fillStyle = '#fffbf2'
  c.font = font
  lines.forEach((line, i) => c.fillText(line, 540, y + step * (i + 0.6), 885))
  const by = y + lines.length * step + 95
  c.fillStyle = '#ffdbb8'
  c.fillRect(430, by, 220, 2)
  c.font = '45px "Noto Sans Thai",sans-serif'
  c.fillText('จาก ' + m.name + (m.heart ? '  ♥' : ''), 540, by + 74, 860)
  c.fillStyle = '#fff4ed'
  c.font = '32px "Noto Sans Thai",sans-serif'
  c.fillText(
    new Date(m.at).toLocaleString('th-TH', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Asia/Bangkok',
    }),
    540,
    by + 143,
  )
  if (m.story && h > 1920) {
    const tmp = document.createElement('canvas')
    tmp.width = 1080
    tmp.height = h
    tmp.getContext('2d').drawImage(canvas, 0, 0)
    canvas.height = 1920
    c.fillStyle = m.colors?.[0] || '#0b0c29'
    c.fillRect(0, 0, 1080, 1920)
    const w = (1080 * 1920) / h
    c.drawImage(tmp, (1080 - w) / 2, 0, w, 1920)
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error())), 'image/png'),
  )
}
export async function previewReply(m) {
  const blob = await drawReply(m)
  if (!document.querySelector('.inbox')) return
  const url = URL.createObjectURL(blob)
  const file = new File([blob], 'midnight-post-' + Date.parse(m.at) + '.png', {
    type: 'image/png',
  })
  const dialog = document.createElement('dialog')
  dialog.className = 'replyArt'
  dialog.setAttribute('aria-label', 'ภาพข้อความตอบกลับ')
  dialog.innerHTML =
    '<img alt="ตัวอย่างภาพข้อความตอบกลับ"><div><a>ดาวน์โหลด PNG</a><button type="button">ปิด</button></div>'
  dialog.querySelector('img').src = url
  const link = dialog.querySelector('a')
  link.download = file.name
  link.href = url
  dialog.querySelector('button').onclick = () => dialog.close()
  if (navigator.canShare?.({ files: [file] })) {
    const share = document.createElement('button')
    share.textContent = 'แชร์ / บันทึกรูป'
    share.onclick = async () => {
      try {
        await navigator.share({ files: [file] })
      } catch (e) {
        if (e.name !== 'AbortError') share.textContent = 'ลองกดค้างที่ภาพ'
      }
    }
    link.after(share)
  }
  dialog.onclose = () => {
    dialog.remove()
    URL.revokeObjectURL(url)
  }
  document.body.append(dialog)
  dialog.showModal()
}
