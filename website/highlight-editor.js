import {
  effects,
  span,
  ranges,
  replaceSpan,
  rebase,
  emphasis,
} from './highlights.js'
export function attachHighlights(field, owner, key, commit) {
  const box = document.createElement('div')
  box.className = 'palette'
  field.after(box)
  box.innerHTML =
    '<div class="fxHead"><b>ไฮไลต์ข้อความ</b><button type="button" data-auto>ใช้อัตโนมัติ</button></div>' +
    '<small class="fxStatus" aria-live="polite"></small><div class="fxButtons">' +
    effects
      .map(
        (e) =>
          '<button type="button" data-effect="' + e + '">' + e + '</button>',
      )
      .join('') +
    '<button type="button" data-effect="Reset">Reset</button></div>' +
    '<div class="fxTools"><label>สี<input type="color" value="#ffc789"></label><label>ขนาด <output></output><input type="range" min="80" max="180" step="5" value="115"></label><label>ความเร็ว <output></output><input type="range" min="0.25" max="3" step="0.25" value="1"></label></div>' +
    '<div class="fxChips"></div><div class="fxExample"></div>'
  const find = (s) => box.querySelector(s)
  const [color, size, speed] = box.querySelectorAll('input')
  let text = field.value,
    selection = { start: 0, end: 0 },
    hint
  const marks = () => ranges(text, owner[key])
  const active = () =>
    marks().find((m) => m.start === selection.start && m.end === selection.end)
  function refresh() {
    const m = active(),
      empty = selection.start === selection.end
    if (m) {
      color.value = m.color
      size.value = m.size
      speed.value = m.speed
    }
    const sample = find('.fxExample')
    sample.innerHTML = emphasis(text, owner[key])
    sample.hidden = !text
    find('[data-auto]').setAttribute('aria-pressed', !Array.isArray(owner[key]))
    find('.fxStatus').textContent = empty
      ? 'ลากเลือกข้อความด้านบน หรือแตะคำที่เคยไฮไลต์'
      : 'เลือก “' + text.slice(selection.start, selection.end) + '”'
    for (const b of box.querySelectorAll('[data-effect]')) {
      b.disabled = empty
      b.setAttribute('aria-pressed', m?.effect === b.dataset.effect)
    }
    speed.disabled = m?.effect === 'Bold'
    size.previousElementSibling.value = size.value + '%'
    speed.previousElementSibling.value = speed.value + '×'
    const chips = find('.fxChips')
    chips.replaceChildren()
    for (const mark of marks()) {
      const chip = document.createElement('button')
      chip.type = 'button'
      chip.textContent = text.slice(mark.start, mark.end) + ' · ' + mark.effect
      chip.style.setProperty('--chip', mark.color)
      chip.setAttribute('aria-pressed', mark.start === m?.start)
      chip.onclick = () => {
        selection = { start: mark.start, end: mark.end }
        field.setSelectionRange(mark.start, mark.end)
        refresh()
      }
      chips.append(chip)
    }
  }
  function select() {
    if (field.value !== text) return
    const next = span(text, field.selectionStart, field.selectionEnd)
    if (next.start === selection.start && next.end === selection.end) return
    selection = next
    refresh()
  }
  for (const event of ['select', 'pointerup', 'keyup', 'selectionchange'])
    field.addEventListener(event, select)
  field.onbeforeinput = () => {
    hint = { start: field.selectionStart }
  }
  field.oninput = () => {
    if (Array.isArray(owner[key]))
      owner[key] = rebase(text, field.value, marks(), hint)
    text = field.value
    hint = null
    selection = { start: 0, end: 0 }
    refresh()
  }
  function apply(effect) {
    if (selection.start === selection.end) return
    owner[key] = replaceSpan(
      marks(),
      selection,
      effect === 'Reset'
        ? null
        : {
            effect,
            color: color.value,
            size: +size.value,
            speed: +speed.value,
          },
    )
    refresh()
    commit()
  }
  for (const b of box.querySelectorAll('[data-effect]'))
    b.onclick = () => apply(b.dataset.effect)
  for (const input of [size, speed, color])
    input.oninput = () => {
      const m = active()
      if (m) apply(m.effect)
      else refresh()
    }
  find('[data-auto]').onclick = () => {
    if (
      Array.isArray(owner[key]) &&
      owner[key].length &&
      !confirm('ล้างไฮไลต์ที่เลือกเองในช่องนี้ แล้วกลับไปใช้แบบอัตโนมัติ?')
    )
      return
    if (Array.isArray(owner[key])) delete owner[key]
    else owner[key] = []
    refresh()
    commit()
  }
  refresh()
}
