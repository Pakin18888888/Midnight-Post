import { openShared } from '../server/shared.js'
import { clock, load, dispatch } from '../server/store.js'

import { createClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'

import { check } from '../server/office.js'
const redirectTo = 'https://midnight-post-ebon.vercel.app/admin/login'
const hash = (s) => createHash('sha256').update(s).digest('hex')
const client = () =>
  createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  )
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const send = (value, status = 200) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(value))
  }
  try {
    check(
      req.method === 'POST' &&
        req.headers['content-type']?.startsWith('application/json'),
    )
    const b = req.body,
      { op } = b,
      auth = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
    const db = client()
    if (op === 'gate') return send(await clock(db))
    if (op === 'config') return send({ proxy: true, local: false })
    const pub = [
      'reply',
      'finish',
      'shared',
      'open',
      'status',
      'recover',
      'login',
    ].includes(op)
    if (pub) {
      const ip =
        req.headers['x-vercel-forwarded-for'] ||
        req.socket?.remoteAddress ||
        'unknown'
      const limit = async (key, n) => {
        const { data, error } = await db.rpc('midnight_hit', {
          ipkey: hash(key),
        })
        check(!error && data > 0, 503)
        check(data <= n, 429)
      }
      await limit(
        op + ':' + ip,
        {
          shared: 300,
          open: 180,
          status: 240,
          reply: 300,
          finish: 180,
          login: 10,
          recover: 4,
        }[op],
      )
      if (['open', 'status'].includes(op) && b.token)
        await limit(op + ':' + ip + ':' + b.token, op === 'open' ? 20 : 90)
      if (op === 'shared' && /^[a-f0-9]{64}$/.test(b.browser))
        await limit('guest:' + ip + ':' + b.browser, 20)
    } else check(auth, 401)
    if (op === 'shared') return send(await openShared(db,b,clock))
    let ctx = await load(db, b),
      { s, save } = ctx
    const owner = (u) =>
      u?.email_confirmed_at &&
      u.email.toLowerCase() === s.owner &&
      (!s.uid || s.uid === u.id)
    if (op === 'recover') {
      if (
        b.email?.trim().toLowerCase() === s.owner &&
        !(Date.now() - s.mailAt < 120000)
      ) {
        s.mailAt = Date.now()
        check(await save(), 409)
        const { data, error } = await db.auth.admin.listUsers({
          perPage: 1000,
        })
        check(!error, 503)
        const user = data.users.find((u) => u.email?.toLowerCase() === s.owner)
        const response = user
          ? await db.auth.resetPasswordForEmail(s.owner, { redirectTo })
          : await db.auth.admin.inviteUserByEmail(s.owner, { redirectTo })
        check(!response.error, 502)
      }
      return send({})
    }
    if (op === 'login') {
      check(
        b.email?.trim().toLowerCase() === s.owner &&
          typeof b.password === 'string',
        401,
      )
      const { data } = await client().auth.signInWithPassword({
        email: s.owner,
        password: b.password,
      })
      check(owner(data.user), 401)
      return send({ token: data.session.access_token })
    }
    if (!pub) {
      const { data } = await db.auth.getUser(auth)
      check(data.user, 401)
      check(owner(data.user), 403)
      const tag = hash(auth)
      check(!s.blocked?.[tag], 401)
      if (!s.uid) {
        s.uid = data.user.id
        check(await save(), 412)
        ctx = await load(db, b)
        ;({ s, save } = ctx)
      }
      if (op === 'logout') {
        s.blocked = Object.fromEntries(
          Object.entries(s.blocked || {}).filter(
            ([, until]) => until > Date.now(),
          ),
        )
        s.blocked[tag] = Date.now() + 86400000
        check(await save(), 412)
        await db.auth.admin.signOut(auth, 'local')
        return send({})
      }
      if (op === 'password') {
        check(typeof b.password === 'string' && b.password.length >= 10)
        const { error } = await db.auth.admin.updateUserById(data.user.id, {
          password: b.password,
        })
        check(!error)
        return send({})
      }
    }
    return send(await dispatch(db, ctx, b))
  } catch (e) {
    send({}, e.statusCode || 500)
  }
}
