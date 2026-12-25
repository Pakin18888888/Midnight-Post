import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
const localSecret = randomBytes(32)
export function gate(settings, now = Date.now()) {
  const start = Date.parse(settings?.opensAt)
  return {
    now,
    ...(settings?.scheduled && start <= now && now - start < 86400000
      ? { celebrate: true }
      : {}),
    opensAt: settings?.scheduled === true && start > now ? start : null,
  }
}
export function validateSettings(s) {
  return (
    typeof s?.sender === 'string' &&
    (!s.scheduled || Number.isFinite(Date.parse(s.opensAt)))
  )
}
function sign(data) {
  return createHmac('sha256', process.env.MIDNIGHT_ADMIN_KEY || localSecret)
    .update('response/v1/' + data)
    .digest('base64url')
}
export function bookmark(id, version, token) {
  return sign('bookmark/' + id + '/' + version + '/' + token)
}
export function ticket(id, version, token, requestId) {
  const data = [
    id,
    Date.now() + 7200000,
    /^[a-f0-9]{32}$/.test(requestId)
      ? sign(id + '|' + version + '|' + token + '|' + requestId).slice(0, 24)
      : randomBytes(12).toString('hex'),
    sign(version + '|' + token),
  ].join('.')
  return data + '.' + sign(data)
}
export function feedback(b, id, version, token, previous = []) {
  const [owner, expires, nonce, tag, mac, ...extra] = String(b.ticket).split(
    '.',
  )
  const expected = sign([owner, expires, nonce, tag].join('.'))
  if (
    !id ||
    owner !== id ||
    extra.length ||
    !(+expires > Date.now()) ||
    tag !== sign(version + '|' + token) ||
    Buffer.byteLength(mac || '') !== expected.length ||
    !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))
  )
    return
  const text = typeof b.message === 'string' ? b.message.trim() : ''
  if (text.length > 1200 || (!text && b.heart !== true)) return
  const old = previous.find((x) => x.nonce === nonce)
  if (!old && previous.length >= 100) return
  if (old?.text && text && text !== old.text) return
  return [
    {
      nonce,
      text: text || old?.text || '',
      heart: !!old?.heart || b.heart === true,
      at: new Date().toISOString(),
    },
    ...previous.filter((x) => x.nonce !== nonce),
  ]
}
