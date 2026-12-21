import { esc } from './post.js'
export const effects = [
  'Glow',
  'Wiggle',
  'Pulse',
  'Gradient',
  'Sparkle',
  'Bold',
]
const segmenter = globalThis.Intl?.Segmenter
  ? new Intl.Segmenter('th', { granularity: 'grapheme' })
  : null
export function span(text, start, end) {
  if (!segmenter || start === end) return { start, end }
  const segments = segmenter.segment(text),
    last = segments.containing(end - 1)
  return {
    start: segments.containing(start)?.index ?? start,
    end: last ? last.index + last.segment.length : end,
  }
}
export function ranges(text, list) {
  const valid = []
  if (!Array.isArray(list)) return valid
  let cursor = 0
  for (const m of list) {
    if (
      !m ||
      !effects.includes(m.effect) ||
      !Number.isInteger(m.start) ||
      !Number.isInteger(m.end) ||
      m.start < cursor ||
      m.end > text.length ||
      m.end <= m.start
    )
      continue
    const { start, end } = span(text, m.start, m.end)
    if (start < cursor) continue
    valid.push({
      start,
      end,
      effect: m.effect,
      color:
        typeof m.color === 'string' && /^#[0-9a-f]{6}$/i.test(m.color)
          ? m.color
          : '#ffc789',
      size: Math.max(80, Math.min(180, Number(m.size) || 115)),
      speed: Math.max(0.25, Math.min(3, Number(m.speed) || 1)),
    })
    cursor = end
  }
  return valid
}
export function emphasis(value, list) {
  const text = String(value ?? '')
  if (!Array.isArray(list))
    return esc(text).replace(
      /เล่นเกม|เล่นปะ|ตาสุดท้าย|ตีสอง|ได้ทำเกม|ขอบคุณ|ปีใหม่นี้|คิดถึง|อยากฟัง|ทุกวัน|ด้วยกัน|สบายใจ|ได้ยินเสียง|ชอบคนเล่า|เสียงที่เราคิดถึง|ไปด้วยกัน/u,
      (word) =>
        '<strong class="' +
        (/เกม|เล่น|ตาสุดท้าย/.test(word) ? 'swing' : 'aura') +
        '">' +
        word +
        '</strong>',
    )
  let html = '',
    i = 0
  for (const m of ranges(text, list)) {
    html +=
      esc(text.slice(i, m.start)) +
      '<strong class="highlight fx-' +
      m.effect +
      '" style="--ink:' +
      m.color +
      ';--tempo:' +
      3 / m.speed +
      's;font-size:' +
      m.size +
      '%">' +
      esc(text.slice(m.start, m.end)) +
      '</strong>'
    i = m.end
  }
  return html + esc(text.slice(i))
}
// Keep formatting anchored when editing before, inside or across a selection.
export function rebase(before, after, list, hint) {
  let left = 0,
    right = 0
  while (
    left < Math.min(before.length, after.length, hint?.start ?? Infinity) &&
    before[left] === after[left]
  )
    left++
  while (
    right < Math.min(before.length - left, after.length - left) &&
    before.at(-1 - right) === after.at(-1 - right)
  )
    right++
  const oldEnd = before.length - right,
    delta = after.length - before.length
  return ranges(
    after,
    list.map((m) => {
      if (m.end <= left) return m
      if (m.start >= oldEnd)
        return { ...m, start: m.start + delta, end: m.end + delta }
      if (m.start <= left && m.end >= oldEnd)
        return { ...m, end: m.end + delta }
      return m.start < left
        ? { ...m, end: left }
        : { ...m, start: oldEnd + delta, end: m.end + delta }
    }),
  )
}
export function replaceSpan(list, { start, end }, style) {
  const result = []
  for (const m of list) {
    if (m.end <= start || m.start >= end) result.push(m)
    else {
      if (m.start < start) result.push({ ...m, end: start })
      if (m.end > end) result.push({ ...m, start: end })
    }
  }
  if (style) result.push({ ...style, start, end })
  return result.sort((a, b) => a.start - b.start)
}
