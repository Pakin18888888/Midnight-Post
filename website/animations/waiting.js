// คืนส่งดาว — a slow 6/8 music-box tune over broken piano chords.
const bars = [
  [50, 57, 61, 66, [73, 76, 78, 81]],
  [45, 52, 61, 64, [80, 76, 73]],
  [47, 54, 57, 62, [74, 78, 76, 73]],
  [43, 50, 59, 62, [71, 69]],
  [42, 49, 57, 64, [69, 73, 76, 78]],
  [43, 50, 59, 62, [79, 78, 74]],
  [40, 47, 55, 62, [71, 74, 76, 79]],
  [45, 52, 59, 61, [76, 73]],
  [50, 57, 61, 66, [78, 81, 85, 88]],
  [49, 52, 57, 64, [85, 83, 81]],
  [47, 54, 57, 62, [78, 74, 76, 78]],
  [43, 50, 59, 62, [79, 74]],
  [40, 47, 55, 62, [76, 79, 83, 81]],
  [45, 52, 59, 61, [76, 73, 69]],
  [50, 57, 62, 66, [74, 78, 76]],
  [50, 57, 61, 64, [74]],
]
export function waitingMusic() {
  let ctx,
    bus,
    interval,
    next,
    step = 0,
    stopped = false
  const events = ['pointerdown', 'touchend', 'keydown', 'click']
  function note(midi, time, level, length, bell = false) {
    const hz = 440 * 2 ** ((midi - 69) / 12)
    for (const [partial, weight] of bell
      ? [
          [1, 1],
          [2.002, 0.23],
          [4.01, 0.065],
        ]
      : [
          [1, 1],
          [2, 0.14],
        ]) {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain()
      osc.frequency.value = hz * partial
      const end = time + length / Math.sqrt(partial)
      amp.gain.setValueAtTime(0, time)
      amp.gain.linearRampToValueAtTime(
        level * weight,
        time + (bell ? 0.012 : 0.05),
      )
      amp.gain.exponentialRampToValueAtTime(0.00001, end)
      osc.connect(amp).connect(bus)
      osc.start(time)
      osc.stop(end + 0.02)
    }
  }
  function queue() {
    if (stopped || ctx.state !== 'running' || document.hidden) return
    next = Math.max(next, ctx.currentTime + 0.015)
    while (next < ctx.currentTime + 0.32) {
      const bar = bars[Math.floor(step / 6) % bars.length],
        beat = step % 6
      note(
        bar[[0, 1, 2, 3, 2, 1][beat]],
        next,
        beat === 0 ? 0.12 : 0.057,
        beat === 0 ? 3.6 : 2.1,
      )
      const m = bar[4][[0, 2, 3, 5].indexOf(beat)]
      if (m) note(m, next + 0.03, 0.062, 2.65, true)
      step++
      next += 0.38
    }
  }
  function play() {
    if (stopped || document.hidden || ctx?.state === 'running') return
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)()
        bus = ctx.createGain()
        bus.gain.setValueAtTime(0.01, ctx.currentTime)
        bus.gain.linearRampToValueAtTime(0.63, ctx.currentTime + 1.4)
        bus.connect(ctx.destination)
        next = ctx.currentTime + 0.03
        interval = setInterval(queue, 120)
        queue()
      }
      if (ctx.state !== 'running')
        ctx
          .resume()
          .then(queue)
          .catch(() => {})
    } catch {
      /* The countdown also works without Web Audio. */
    }
  }
  function pause() {
    ctx?.suspend().catch(() => {})
  }
  function visibility() {
    document.hidden ? pause() : play()
  }
  events.forEach((e) => window.addEventListener(e, play, true))
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', play)
  play()
  return () => {
    stopped = true
    clearInterval(interval)
    events.forEach((e) => window.removeEventListener(e, play, true))
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', pause)
    window.removeEventListener('pageshow', play)
    if (!ctx) return
    bus?.gain.cancelScheduledValues(ctx.currentTime)
    bus?.gain.setTargetAtTime(0, ctx.currentTime, 0.055)
    setTimeout(() => ctx.close().catch(() => {}), 300)
  }
}
