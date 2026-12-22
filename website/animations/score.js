let audio
export function connect(ctx) {
  audio = ctx
}
export function cue(kind, preset = 0) {
  const c = audio
  if (!c || c.state !== 'running' || document.hidden) return
  const [freq, end, time, volume, noise] = {
    flip: [4800, 480, 0.37, 0.083, 1],
    projector: [1600, 300, 0.085, 0.08, 1],
    clock: [1850, 430, 0.065, 0.043],
    train: [260, 85, 2.6, 0.11, 1],
    stamp: [123, 36, 0.19, 0.13],
    whoosh: [320, 3220, 0.62, 0.064, 1],
    click: [990, 210, 0.098, 0.061],
    light: [890, 1780, 0.72, 0.02],
    year: [523, 524, 1.6, 0.05],
  }[kind]
  const melody = [
    [523, 659, 784, 1046, 1318],
    [440, 554, 659, 880],
    [392, 587, 784, 988],
    [440, 659, 740, 880, 1108],
    [349, 523, 659, 698],
    [392, 494, 587, 880],
    [330, 494, 659, 740, 988],
    [294, 440, 554, 659],
    [262, 392, 494, 587, 784, 988],
  ][preset] || [523, 659, 784, 1046]
  const count =
    kind === 'projector'
      ? 7
      : kind === 'year'
        ? melody.length
        : kind === 'clock'
          ? 3
          : 1
  for (let i = 0; i < count; i++) {
    const t =
        c.currentTime +
        i *
          (kind === 'clock'
            ? 0.7
            : kind === 'year'
              ? [0.135, 0.23, 0.33][Math.floor(preset / 3)] || 0.24
              : 0.115),
      gain = c.createGain()
    let src, filter
    if (noise) {
      src = c.createBufferSource()
      const buf = c.createBuffer(
          1,
          Math.ceil(c.sampleRate * time),
          c.sampleRate,
        ),
        a = buf.getChannelData(0)
      for (let j = 0; j < a.length; j++) a[j] = Math.random() * 2 - 1
      src.buffer = buf
      filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      src.connect(filter)
    } else filter = src = c.createOscillator()
    const f = kind === 'year' ? melody[i] : freq
    filter.frequency.setValueAtTime(f, t)
    filter.frequency.exponentialRampToValueAtTime(
      kind === 'year' ? f : end,
      t + time,
    )
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(volume, t + (noise ? time * 0.23 : 0.008))
    gain.gain.exponentialRampToValueAtTime(0.0001, t + time)
    filter.connect(gain).connect(c.destination)
    src.start(t)
    src.stop(t + time)
  }
}
