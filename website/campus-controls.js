export function controls({ canvas, scene, target, s, last, next, reduced }) {
  const action = (canvas.action = { title: s.heroTitle || '', still: reduced })
  const group = document.createElement('div'),
    status = document.createElement('output')
  group.className = 'campus-controls'
  status.setAttribute('aria-live', 'polite')
  const begin = () => {
    action.at = performance.now()
    group.getAnimations({ subtree: true }).forEach((a) => a.cancel())
  }
  function add(text, run) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = text
    b.onclick = (e) => {
      e.stopPropagation()
      begin()
      run()
    }
    group.append(b)
  }
  function steps(items) {
    status.replaceChildren()
    items.forEach((v, i) => {
      const row = document.createElement('div')
      row.textContent = v
      status.append(row)
      if (!reduced)
        row.animate(
          [
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 260, delay: i * 270, fill: 'backwards' },
        )
    })
  }
  s.choices?.forEach((item, i) =>
    add(item.label, () => {
      action.choice = i
      action.message = item.response || ''
      status.textContent = item.response || 'ทักกลับแล้ว!'
    }),
  )
  for(const extra of [s.cut,s.rewind]) if(extra)add(extra.button,()=>steps(extra.message.split('\n')))
  if(s.gacha)add('หมุนตู้คำอวยพร',()=>steps(s.gacha))
  if(s.boss)s.boss.choices.forEach((text,i)=>add(text,()=>{
    action.choice=i
    steps([s.boss.title+' · '+s.boss.time,['P1 + P2 · ทำงานคู่','HP −10 · SPEED ×2','ENTER ×2'][i],s.boss.result])
  }))
  if (s.evolution) {
    const slider = document.createElement('input')
    slider.type = 'range'
    slider.min = 0
    slider.max = 100
    slider.value = 50
    slider.setAttribute('aria-label', 'เลื่อนจากปีหนึ่งถึงปีสาม')
    slider.oninput = () => {
      action.level = +slider.value / 100
      status.textContent = s.evolution.stats
        .map(
          ([key, a, b]) =>
            key +
            ' ' +
            (b === '∞' && action.level === 1
              ? '∞'
              : Math.round(a + ((b === '∞' ? 100 : b) - a) * action.level) +
                '%'),
        )
        .join(' · ')
    }
    group.append('ปี 1', slider, 'ปี 3')
    slider.oninput()
  }
  if (s.scan)
    add(s.scan.button, () =>
      steps([
        ...s.scan.stats.map(([k, v]) => k + '   ' + v + '%'),
        s.scan.warning,
      ]),
    )
  if (s.mvp) add('ใครแบกโปรเจกต์ VR?', () => steps(s.mvp))
  if (s.secret) {
    const copy = target.querySelector('p')
    const lines = s.text.split('\n\n')
    copy.textContent = lines.shift()
    add('เปิดเผยภารกิจลับ', () => steps(lines))
  }
  if (group.childNodes.length) {
    group.append(status)
    group.onkeydown = (e) => e.stopPropagation()
    group.ontouchstart = group.ontouchend = (e) => e.stopPropagation()
    target.append(group)
  }
  if (last && ['hoops', 'palms'].includes(s.motif)) {
    const hit = document.createElement('button')
    hit.type = 'button'
    hit.className = 'campus-hit'
    hit.setAttribute('aria-label', s.motif === 'palms' ? 'แตะมือ' : 'ปัดลูกบาสขึ้น')
    const mobile = innerWidth <= 740 && innerHeight >= innerWidth
    hit.style.left = mobile
      ? '50%'
      : canvas.take.frame >= 0
        ? ['73%', '27%', '50%'][+target.dataset.index % 3]
        : '50%'
    hit.style.top = mobile
      ? '29%'
      : ['42.5%', '46%', '26.5%'][+target.dataset.index % 3]
    let y
    hit.onpointerdown = (e) => {
      y = e.clientY
      hit.setPointerCapture(e.pointerId)
    }
    hit.onpointerup = (e) => {
      if (s.motif === 'hoops' && y - e.clientY > 18 && hit.isConnected) next()
    }
    hit.onclick = () => {
      if (hit.isConnected) next()
    }
    hit.ontouchstart = hit.ontouchend = (e) => e.stopPropagation()
    scene.append(hit)
  }
}
