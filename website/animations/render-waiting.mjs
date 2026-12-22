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
import { writeFileSync } from 'node:fs'
const rate = 24000
const song = new Float64Array(Math.round(rate * bars.length * 6 * 0.38))
function note(midi, start, level, length, bell = false) {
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
    const attack = bell ? 0.012 : 0.05,
      end = length / Math.sqrt(partial)
    for (let n = 0; n < end * rate; n++) {
      const t = n / rate
      const env =
        t < attack
          ? t / attack
          : Math.exp((-8.5 * (t - attack)) / (end - attack))
      song[(Math.round(start * rate) + n) % song.length] +=
        level * weight * env * Math.sin(2 * Math.PI * partial * hz * t)
    }
  }
}
bars.forEach((bar, i) => {
  for (let beat = 0; beat < 6; beat++) {
    const time = (i * 6 + beat) * 0.38
    note(
      bar[[0, 1, 2, 3, 2, 1][beat]],
      time,
      beat === 0 ? 0.12 : 0.057,
      beat === 0 ? 3.6 : 2.1,
    )
    const m = bar[4][[0, 2, 3, 5].indexOf(beat)]
    if (m) note(m, time + 0.03, 0.062, 2.65, true)
  }
})
const wav = Buffer.alloc(44 + song.length * 2)
wav.write('RIFF')
wav.writeUInt32LE(wav.length - 8, 4)
wav.write('WAVEfmt ', 8)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(1, 22)
wav.writeUInt32LE(rate, 24)
wav.writeUInt32LE(rate * 2, 28)
wav.writeUInt16LE(2, 32)
wav.writeUInt16LE(16, 34)
wav.write('data', 36)
wav.writeUInt32LE(song.length * 2, 40)
const peak = song.reduce((p, v) => Math.max(p, Math.abs(v)), 0)
song.forEach((v, i) =>
  wav.writeInt16LE(Math.round((15300 * v) / peak), 44 + i * 2),
)
writeFileSync(new URL('./moon.wav', import.meta.url), wav)
