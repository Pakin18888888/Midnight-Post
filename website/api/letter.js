import { createClient } from '@supabase/supabase-js'
import { createHash, createDecipheriv, hkdfSync } from 'node:crypto'
import { normalize, present, indexOfLetters } from '../server/lookup.js'
import demo from '../server/demo.js'

// Only the fictional examples are available from the homepage.
const demoIndex = indexOfLetters(demo)
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const { token, name } = req.body || {}
  if (
    req.method === 'POST' &&
    token === '' &&
    typeof name === 'string' &&
    name.length <= 120 &&
    normalize(name)
  ) {
    return res.json(present(demoIndex.get(normalize(name))))
  }
  if (
    req.method !== 'POST' ||
    typeof name !== 'string' ||
    name.length > 120 ||
    !normalize(name) ||
    typeof token !== 'string' ||
    !/^[-_a-zA-Z0-9]{43}$/.test(token)
  )
    return res.json(null)
  try {
    const db = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } },
    )
    const { data, error } = await db
      .from('letters')
      .select('aliases,payload')
      .eq('active', true)
      .eq('token_hash', createHash('sha256').update(token).digest('hex'))
      .maybeSingle()
    if (error) throw error
    if (!data) return res.json(null)
    // The high-entropy private link is the envelope key. Only its digest is stored.
    let payload = data.payload,
      aliases = data.aliases
    if (payload?.format === 'sealed-v1') {
      const bytes = Buffer.from(payload.box, 'base64url')
      const key = hkdfSync(
        'sha256',
        Buffer.from(token, 'base64url'),
        bytes.subarray(0, 16),
        'Midnight Post v1',
        32,
      )
      const decipher = createDecipheriv(
        'aes-256-gcm',
        key,
        bytes.subarray(16, 28),
      )
      decipher.setAuthTag(bytes.subarray(28, 44))
      payload = JSON.parse(
        Buffer.concat([
          decipher.update(bytes.subarray(44)),
          decipher.final(),
        ]).toString('utf8'),
      )
      if (payload.status !== 'published' || payload.access !== 'name')
        return res.json(null)
      aliases = payload.aliases
    }
    if (!aliases.map(normalize).includes(normalize(name))) return res.json(null)
    const row = present({ ...payload, isActive: true })
    row.preset = payload.preset
    row.sender = payload.sender
    row.endingHighlights = payload.endingHighlights
    async function sign(path) {
      const result = await db.storage
        .from('letters')
        .createSignedUrl(path, 1800)
      if (result.error) throw result.error
      return result.data.signedUrl
    }
    row.images = await Promise.all((row.images || []).map(sign))
    if (row.music) row.music = await sign(row.music)
    return res.json(row)
  } catch {
    return res.status(503).json(null)
  }
}
