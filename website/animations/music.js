// Original short motifs. Each step is an eighth note, null is a breath.
const scores = [
  [
    116,
    'square',
    [48, 45, 41, 43],
    [12, 19, 24, null, 21, 19, 16, 19, 12, null, 16, 19, 26, 24, null, 19],
  ],
  [
    88,
    'triangle',
    [50, 45, 47, 43],
    [
      16,
      null,
      19,
      21,
      19,
      null,
      14,
      null,
      12,
      16,
      null,
      19,
      21,
      null,
      16,
      null,
    ],
  ],
  [
    126,
    'triangle',
    [43, 46, 48, 41],
    [12, null, 15, 17, null, 19, 17, 15, 12, 19, null, 22, 19, null, 17, null],
  ],
  [
    71,
    'sine',
    [48, 43, 45, 41],
    [19, null, 16, 14, 12, null, null, 7, 12, null, 16, 19, 21, null, 19, null],
  ],
  [
    64,
    'triangle',
    [45, 41, 48, 43],
    [
      12,
      null,
      null,
      19,
      22,
      null,
      19,
      null,
      15,
      null,
      14,
      null,
      7,
      null,
      null,
      null,
    ],
  ],
  [
    82,
    'sine',
    [50, 47, 43, 45],
    [12, 16, 19, 21, null, 19, 16, null, 14, 19, 21, 26, null, 21, 19, null],
  ],
  [
    66,
    'sine',
    [46, 43, 39, 41],
    [
      19,
      null,
      21,
      24,
      null,
      null,
      21,
      19,
      16,
      null,
      14,
      null,
      12,
      null,
      null,
      null,
    ],
  ],
  [
    76,
    'triangle',
    [48, 44, 41, 43],
    [12, null, 15, 19, 22, null, null, 19, 17, 15, null, 14, 12, null, 7, null],
  ],
  [
    62,
    'sine',
    [50, 45, 47, 43],
    [
      16,
      null,
      19,
      null,
      21,
      23,
      21,
      null,
      19,
      null,
      16,
      14,
      12,
      null,
      null,
      null,
    ],
  ],
  [
    70,
    'sine',
    [45, 41, 48, 43],
    [
      19,
      null,
      null,
      null,
      15,
      null,
      14,
      null,
      12,
      null,
      null,
      7,
      14,
      null,
      null,
      null,
    ],
  ],
]
let ctx,
  bus,
  interval,
  kind = 9,
  ending = false
function stop() {
  clearInterval(interval)
  if (!bus) return
  const old = bus,
    t = ctx.currentTime
  old.gain.cancelScheduledValues(t)
  old.gain.setTargetAtTime(0, t, 0.055)
  setTimeout(() => old.disconnect(), 400)
  bus = null
}
function play() {
  stop()
  if (!ctx || document.hidden) return
  const [tempo, wave, roots, notes] = scores[kind]
  const beat = 30 / tempo
  bus = ctx.createGain()
  bus.gain.value = 0.27
  bus.connect(ctx.destination)
  let n = 0,
    time = ctx.currentTime + 0.05
  function voice(note, when, length, level, type = 'sine') {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.type = type
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12)
    amp.gain.setValueAtTime(0, when)
    amp.gain.linearRampToValueAtTime(
      level,
      when + Math.min(0.08, length * 0.12),
    )
    amp.gain.exponentialRampToValueAtTime(0.0001, when + length)
    osc.connect(amp).connect(bus)
    osc.start(when)
    osc.stop(when + length + 0.01)
  }
  function queue() {
    time = Math.max(time, ctx.currentTime)
    while (time < ctx.currentTime + 0.2) {
      const root = roots[Math.floor(n / 8) % 4],
        note = notes[n % 16]
      if (n % 8 === 0) voice(root - 12, time, beat * 10, 0.21)
      if (n % 2 === 0)
        voice(root + [0, 7, 12, 7][(n % 8) / 2], time, beat * 4, 0.12)
      if (note != null)
        voice(
          roots[0] + note,
          time,
          beat * (kind < 3 ? 1.1 : 4),
          wave === 'square' ? 0.054 : 0.14,
          wave,
        )
      if (ending && n % 4 === 0) voice(root + 24, time, beat * 7, 0.08)
      n++
      time += beat
    }
  }
  queue()
  interval = setInterval(queue, 90)
}
export function musicContext(value) {
  stop()
  ctx = value
  play()
}
export function soundtrack(k, final = false) {
  if (k === kind && ending === final) return
  kind = k
  ending = final
  play()
}
document.addEventListener('visibilitychange', play)
window.addEventListener('pagehide', stop)
