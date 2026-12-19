export function effects(reduced) {
  const c = document.querySelector('#fx'),
    g = c.getContext('2d')
  let w,
    h,
    theme = 'home',
    touch,
    end,
    begin = 0,
    last = 0
  const layer = document.createElement('canvas')
  document.querySelector('#stage').append(layer)
  layer.style.cssText =
    'position:absolute;inset:0;pointer-events:none;z-index:1'
  const pen = layer.getContext('2d')
  const resize = () => {
    w = c.width = innerWidth
    h = c.height = innerHeight
    layer.width = w
    layer.height = document.querySelector('#stage').clientHeight
  }
  new ResizeObserver(resize).observe(document.querySelector('#stage'))
  resize()
  addEventListener('resize', resize)
  const dots = Array.from({ length: 135 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ])
  function paint(time) {
    if (!reduced) requestAnimationFrame(paint)
    if (time - last < 32 && !reduced) return
    last = time
    const t = time * 0.001,
      age = reduced ? 2 : t - begin
    g.clearRect(0, 0, w, h)
    const counting = document.body.dataset.phase === 'countdown'
    c.style.zIndex = counting ? '4' : ''
    dots.forEach(([u, v, r], i) => {
      if (document.body.dataset.quality === 'low' && i > 78) return
      if (counting) {
        const r = (((u - t * 0.7) % 1) + 1) % 1
        g.globalAlpha = 1 - r
        g.fillStyle = '#ffdc9e'
        g.fillRect(
          w * 0.5 + r * w * 0.52 * Math.cos(i),
          h * 0.47 + r * h * 0.53 * Math.sin(i),
          2,
          2,
        )
        return
      }
      const f = theme === 'universe' || theme === 'memory',
        x = (u * w + Math.sin(t * 0.42 + i) * 12 + w) % w,
        y = ((v + t * 0.012 * r) % 1) * h * 0.52
      g.shadowBlur = i % 9 === 0 ? 8 : 0
      g.shadowColor = '#ffcb77'
      g.fillStyle = f ? '#ffaccd' : '#ffdf97'
      g.globalAlpha = 0.52 + 0.46 * Math.sin(t * 2 + i)
      if (i % 13 === 0 && theme === 'home') {
        g.font = '18px serif'
        g.fillText('✦', x, y)
      } else {
        g.beginPath()
        g.ellipse(x, y, 1.6 * r + 0.3, f ? 5 * r + 0.4 : r + 0.3, t + i, 0, 7)
        g.fill()
      }
      if (end && age < 4) {
        const a = age % 1.3,
          d = Math.min(w, h) * 0.2 * a * r
        g.globalAlpha = 1 - a * 0.7
        g.fillStyle = ['#ff866b', '#fff1a2', '#70eaff'][i % 3]
        g.fillRect(
          w * (i % 2 ? 0.19 : 0.81) + d * Math.cos(i),
          h * 0.24 + d * Math.sin(i) + 22 * a * a,
          4,
          theme === 'arcade' ? 8 : 4,
        )
      }
    })
    pen.clearRect(0, 0, w, h)
    if (theme === 'universe') {
      const H = layer.height,
        r = H * (end ? 0.102 : touch ? 0.142 : 0.078)
      const cx = w / 2 + (end ? -0.046 : touch ? 0.027 : 0.065) * H,
        cy = H * (touch && !end ? 0.21 : 0.238)
      pen.strokeStyle = '#ffdaa4'
      pen.fillStyle = '#fff1b9'
      pen.shadowColor = '#ffb044'
      pen.shadowBlur = 9
      pen.lineWidth = 1.5
      const count = end ? 16 : touch ? Math.min(14, Math.floor(age * 12)) : 0
      for (let i = 0; i <= count; i++) {
        const t = (i * Math.PI) / 8
        const x = cx + r * Math.sin(t) ** 3,
          y =
            cy -
            (r *
              (13 * Math.cos(t) -
                5 * Math.cos(2 * t) -
                2 * Math.cos(3 * t) -
                Math.cos(4 * t))) /
              16
        if (!i) pen.beginPath()
        pen.lineTo(x, y)
        pen.font = (i ? 12 : 22) + 'px serif'
        pen.textAlign = 'center'
        pen.textBaseline = 'middle'
        pen.fillText('✦', x, y)
      }
      pen.stroke()
    }
    if (theme === 'home' && !reduced) {
      const x = w * (0.93 - (t % 7) * 0.55),
        y = h * (0.06 + (t % 7) * 0.32)
      const trail = g.createLinearGradient(x, y, x + 100, y - 46)
      trail.addColorStop(0, '#fff4c3')
      trail.addColorStop(1, 'transparent')
      g.strokeStyle = trail
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + 100, y - 46)
      g.stroke()
    }
  }
  paint(0)
  return (kind, on = false, done = false) => {
    theme = kind
    touch = on
    end = done
    begin = performance.now() / 1000
    if (reduced) requestAnimationFrame(() => paint(0))
  }
}
