import { createHash } from 'node:crypto'
import { seal, unseal } from './office-box.js'
import { year } from '../config.js'
import { normalize } from './lookup.js'
import { office, check } from './office.js'
import { gate, feedback } from './season.js'

const digest = (x) => createHash('sha256').update(x).digest('hex')
export const counter = (r) =>
  r.id +
  ':' +
  digest(r.draft.access === 'public' ? 'public' : r.token || 'disabled').slice(
    0,
    24,
  )
async function result(q) {
  const { data, error } = await q
  check(!error, 503)
  return data
}
async function all(db, name) {
  const out = []
  for (let i = 0; ; i += 500) {
    const rows = await result(
      db
        .from(name)
        .select('*')
        .order('k')
        .range(i, i + 499),
    )
    out.push(...rows)
    if (rows.length < 500) return out
  }
}
function split(s) {
  const { rows, ...base } = s
  base.ids = rows.map((r) => r.id)
  base.routes = rows.map((r) => ({
    id: r.id,
    token: r.token,
    aliases:
      r.draft.access === 'public'
        ? r.draft.aliases.map(normalize).filter(Boolean)
        : [],
  }))
  return new Map([
    ['root', base],
    ['clock', s.settings],
    ...rows.map((r) => [r.id, r]),
  ])
}
function pack(k, data, v = 0) {
  return { k, v, body: seal(data) }
}
async function commit(db, batch) {
  return result(db.rpc('mp_commit', { batch }))
}
async function one(db, k) {
  return result(db.from('mp_docs').select('*').eq('k', k).maybeSingle())
}
async function backupMedia(db, prefix='backup-60fba6b') {
  const source = db.storage.from('midnight-images')
  const list = await result(source.list('', { limit: 1000 }))
  check(list.length < 1000, 503)
  await Promise.all(
    list.map(async (f) => {
      check(f.id && f.name, 503)
      const bytes = Buffer.from(
        await (await result(source.download(f.name))).arrayBuffer(),
      )
      const path = prefix + '/' + f.name
      await db.storage
        .from('midnight-backups')
        .upload(path, bytes, {
          upsert: false,
          contentType: f.metadata?.mimetype || 'application/octet-stream',
        })
      const copy = await result(
        db.storage.from('midnight-backups').download(path),
      )
      check(
        digest(Buffer.from(await copy.arrayBuffer())) === digest(bytes),
        503,
      )
    }),
  )
  return list.length
}
async function migrate(db) {
  const old = await result(
    db.from('midnight_office').select('box,revision').eq('id', 1).single(),
  )
  const s = unseal(old.box)
  const bucket = 'midnight-backups'
  if (!(await db.storage.getBucket(bucket)).data)
    await db.storage.createBucket(bucket, { public: false })
  check((await result(db.storage.getBucket(bucket))).public === false, 503)
  const files = await backupMedia(db)
  s.settings = {
    scheduled: true,
    opensAt: new Date(year + '-01-01T00:00:00+07:00').toISOString(),
    ...s.settings,
  }
  s.migration = { revision: old.revision, files, rows: s.rows.length }
  const batch = Array.from(split(s), ([k, data]) => pack(k, data))
  batch.push({ k: 'original', body: old.box, v: 0 })
  await commit(db, batch)
}
let boot
async function required(db, k) {
  let doc = await one(db, k)
  if (!doc) {
    boot ??= migrate(db).finally(() => {
      boot = null
    })
    await boot
    doc = await one(db, k)
  }
  check(doc, 503)
  return doc
}
export async function clock(db) {
  return gate(unseal((await required(db, 'clock')).body))
}
export async function load(db, body) {
  const root = await required(db, 'root')
  const { ids, routes, ...s } = unseal(root.body)
  const { op, token, ticket } = body
  const client = ['open', 'status', 'reply', 'finish'].includes(op)
  const id = ['reply', 'finish'].includes(op)
    ? String(ticket).split('.')[0]
    : client && typeof token === 'string' && token.length > 0
      ? routes.find(r=>r.token===token)?.id
      : null
  const docs = new Map([['root', root]])
  s.rows = []
  if (client) {
    if (id && ids.includes(id)) {
      const d = await one(db, id)
      check(d, 503)
      docs.set(id, d)
      s.rows.push(unseal(d.body))
    }
  } else if (
    !['config', 'login', 'recover', 'logout', 'password'].includes(op)
  ) {
    for (let i = 0; i < ids.length; i += 75) {
      const entries = await result(
        db
          .from('mp_docs')
          .select('*')
          .in('k', ids.slice(i, i + 75)),
      )
      for (const d of entries) docs.set(d.k, d)
    }
    s.rows = ids.map((id) => unseal(docs.get(id).body))
  }
  const original = split(s)
  const before = new Map(
    Array.from(original, ([k, val]) => [k, JSON.stringify(val)]),
  )
  async function save() {
    const after = split(s)
    if (
      !s.rows.length &&
      ids.length &&
      ['login', 'recover', 'logout', 'password'].includes(op)
    )
      Object.assign(after.get('root'), { ids, routes })
    const batch = []
    for (const id of ids)
      if (docs.has(id) && !after.has(id))
        batch.push(pack(id, { removed: true }, docs.get(id).v))
    for (const [k, value] of after) {
      if (JSON.stringify(value) === before.get(k) && k !== 'root') continue
      if (k === 'clock') {
        batch.push(pack(k, value, (await one(db, k)).v))
        continue
      }
      const v =
        docs.get(k)?.v ?? (k === 'root' ? 0 : (await one(db, k))?.v || 0)
      batch.push(pack(k, value, v))
    }
    return commit(db, batch)
  }
  return { s, docs, save }
}
async function inbox(db, s) {
  const [reads, events, replies, hearts] = await Promise.all(
    ['mp_reads', 'mp_events', 'mp_replies', 'mp_hearts'].map((t) => all(db, t)),
  )
  const sharedMessages = []
  const stats = new Map(reads.map((r) => [r.k, r]))
  const liked = new Set(hearts.map((r) => r.k))
  const finished = new Set(
    events.filter((e) => e.finished).map((e) => e.owner.split(':')[0]),
  )
  const byId = new Map(s.rows.map((r) => [r.id, r]))
  for (const r of s.rows) {
    const n = stats.get(counter(r))
    if (n) {
      r.reads = Number(n.n)
      r.first_read ||= n.first_at
      r.last_read = n.last_at
    }
    r.finished = finished.has(r.id)
    r.messages ??= []
  }
  for (const d of replies) {
    if (d.owner.startsWith('guest:')) {
      const m = unseal(d.body)
      sharedMessages.push({...m, ...s.flags?.[m.nonce]})
      continue
    }
    const r = byId.get(d.owner)
    if (!r) continue
    const message = unseal(d.body)
    const i = r.messages.findIndex((m) => m.nonce === message.nonce)
    if (i >= 0) r.messages.splice(i, 1)
    r.messages.push({ ...message, heart: liked.has(d.k) || message.heart })
  }
  for (const r of s.rows)
    for (const m of r.messages) Object.assign(m, s.flags?.[m.nonce] || {})
  const since = Date.parse(year + '-01-01T00:00:00+07:00')
  const first = new Map()
  for (const event of events) {
    const at = Date.parse(event.created)
    if (!(at >= since)) continue
    const id = event.owner.startsWith('guest:') ? event.owner : event.owner.split(':')[0]
    if (!first.has(id) || first.get(id)>at) first.set(id,at)
  }
  const timeline=[]
  const guests=[...first.keys()].filter(id=>id.startsWith('guest:'))
  const names=new Map()
  for(let i=0;i<guests.length;i+=75) {
    const group=await result(db.from('mp_docs').select('k,body').in('k',guests.slice(i,i+75)))
    for(const row of group) names.set(row.k,unseal(row.body).name)
  }
  for(const [id,at] of first){
    const name=names.get(id) || byId.get(id)?.draft.displayName
    if(name) timeline.push({name,at,shared:names.has(id)})
  }
  return {sharedMessages,timeline:timeline.sort((a,b)=>a.at-b.at)}
}
async function record(db, r, m) {
  const k = m.nonce
  for (let i = 0; i < 4; i++) {
    const old = await result(
      db.from('mp_replies').select('*').eq('k', k).maybeSingle(),
    )
    const prior = old && unseal(old.body)
    if (old)
      check(
        r.id === old.owner && (!prior.text || !m.text || prior.text === m.text),
        409,
      )
    const next = {
      ...m,
      text: m.text || prior?.text || '',
      heart: m.heart || prior?.heart || false,
    }
    const body = seal(next)
    if (old) {
      const data = await result(
        db
          .from('mp_replies')
          .update({ v: old.v + 1, body })
          .eq('v', old.v)
          .eq('k', k)
          .select('v'),
      )
      if (!data.length) continue
    } else {
      const { error } = await db
        .from('mp_replies')
        .insert({ k, owner: r.id, body })
      if (error?.code === '23505') continue
      check(!error, 503)
    }
    if (next.heart)
      await result(
        db.from('mp_hearts').upsert({ k, owner: r.id }, { onConflict: 'k' }),
      )
    return
  }
  check(false, 503)
}
export async function dispatch(db, ctx, b) {
  const { s, docs, save } = ctx
  const r = s.rows[0]
  if (['list', 'summary'].includes(b.op)) {
    const {sharedMessages,timeline} = await inbox(db, s)
    if (b.op === 'summary')
      return {
        sharedMessages,timeline,
        rows: s.rows.map(({ messages, reads, finished, draft }) => ({
          messages,
          reads,
          finished,
          draft: { displayName: draft.displayName, status: draft.status },
        })),
      }
    const [view] = await office(s, b, db)
    view.timeline = timeline
    view.sharedMessages = sharedMessages
    view.trash = (s.trash || []).map(({ row, at }) => ({
      id: row.id,
      name: row.draft.displayName,
      at,
    }))
    view.recovery = s.recovery || {}
    view.assets = view.assets.filter((a) => !a.hidden)
    return view
  }
  if (b.op === 'flag') {
    check(
      /^[a-zA-Z0-9_-]{24}$/.test(b.key) &&
        ['read', 'pinned', 'favorite'].includes(b.field),
    )
    s.flags ??= {}
    s.flags[b.key] ??= {}
    s.flags[b.key][b.field] = !!b.value
    check(await save(), 412)
    return {}
  }
  if (b.op === 'recovery') {
    check(typeof b.id === 'string' && s.rows.some((r) => r.id === b.id))
    s.recovery ??= {}
    if (b.draft)
      s.recovery[b.id] = { draft: b.draft, at: new Date().toISOString() }
    else delete s.recovery[b.id]
    check(await save(), 412)
    return {}
  }
  if (b.op === 'snapshots') {
    const files = await result(
      db.storage
        .from('midnight-backups')
        .list('snapshots', {
          limit: 100,
          sortBy: { column: 'name', order: 'desc' },
        }),
    )
    return {
      files: files.map((x) => x.name).filter((x) => /^\d{13}\.json$/.test(x)),
    }
  }
  if (b.op === 'snapshotDraft') {
    check(/^\d{13}\.json$/.test(b.file) && idsafe(b.id))
    const raw = await result(
      db.storage.from('midnight-backups').download('snapshots/' + b.file),
    )
    const { mp_docs } = JSON.parse(await raw.text())
    const root = unseal(mp_docs.find((x) => x.k === 'root').body)
    check(root.ids.includes(b.id))
    const { draft } = unseal(mp_docs.find((x) => x.k === b.id).body)
    return { draft }
    function idsafe(id) {
      return s.rows.some((x) => x.id === id)
    }
  }
  if (b.op === 'backup') return snapshot(db)
  if (['reply','finish'].includes(b.op) && String(b.ticket).startsWith('guest:')) {
    const id = String(b.ticket).split('.')[0]
    if (!/^guest:[a-f0-9]{64}$/.test(id) || gate(s.settings).opensAt) return {}
    if (b.op === 'finish') return {ok:true}
    const doc = await one(db,id)
    if (!doc) return {}
    const guest = unseal(doc.body)
    const messages = feedback(b,id,year,guest.owner)
    if (!guest.name || !messages) return {}
    await record(db,{id},{...messages[0],name:guest.name})
    return {ok:true}
  }
  if (['reply', 'finish'].includes(b.op) && r) r.messages = []
  if (b.op === 'status' && r?.cap && !gate(s.settings).opensAt) {
    const n = await result(
      db.from('mp_reads').select('n').eq('k', counter(r)).maybeSingle(),
    )
    if (n && n.n >= +r.cap) return { closed: true }
  }
  const initial = r?.reads || 0
  const [out, dirty] = await office(s, b, db)
  if (!dirty) return out
  if (b.op === 'open') {
    const nonce = out.letter.replyTicket.split('.')[2]
    const ok = await result(
      db.rpc('mp_open', {
        doc: r.id,
        version_id: docs.get(r.id).v,
        counter: counter(r),
        request_id: nonce,
        initial_count: initial,
        capacity: Number(r.cap || 0),
      }),
    )
    return ok ? out : { closed: true }
  }
  if (b.op === 'finish') {
    await result(
      db
        .from('mp_events')
        .update({ finished: true })
        .eq('k', b.ticket.split('.')[2])
        .eq('owner', counter(r)),
    )
    return out
  }
  if (b.op === 'reply') {
    await record(db, r, r.messages[0])
    return out
  }
  if (b.op === 'save' && s.recovery) delete s.recovery[out.id]
  check(await save(), 412)
  return out
}

async function snapshot(db,stamp=Date.now()) {
    const bucket = db.storage.from('midnight-backups')
    check((await result(db.storage.getBucket('midnight-backups'))).public === false,503)
    const media = await backupMedia(db,'media-'+stamp)
    const entries = { media, created:new Date().toISOString() }
    for (const table of [
      'mp_docs',
      'mp_events',
      'mp_reads',
      'mp_hearts',
      'mp_replies',
    ])
      entries[table] = await all(db, table)
    const path = 'snapshots/' + stamp + '.json'
    const bytes = Buffer.from(JSON.stringify(entries))
    await result(
      bucket.upload(path, bytes, { contentType: 'application/json' }),
    )
    check(
      digest(
        Buffer.from(await (await result(bucket.download(path))).arrayBuffer()),
      ) === digest(bytes),
      503,
    )
    return {path,media}
}

// Only fixed server-selected slots. No caller-supplied bucket, path, time or data.
export async function scheduledBackup(db, now=Date.now()) {
  const start=Date.parse(year+'-01-01T00:00:00+07:00')
  const day=86400000
  const slot=Math.floor((now-start)/day)
  if(slot>6 || slot < -10) return 'inactive'
  const k='snapshot:'+year+':'+(slot<0?'before':slot)
  const prior=await one(db,k)
  if(prior){
    const status=unseal(prior.body)
    if(status.done) return 'verified'
    if(now-status.started<180000) return 'running'
    const locked=await result(db.from('mp_docs').update({body:seal({started:now}),v:prior.v+1}).eq('k',k).eq('v',prior.v).select('v'))
    if(!locked.length) return 'running'
  }else{
    const {error}=await db.from('mp_docs').insert({k,body:seal({started:now})})
    if(error?.code==='23505')return 'running'
    check(!error,503)
  }
  const copy=await snapshot(db,now)
  await result(db.from('mp_docs').update({body:seal({done:true,...copy})}).eq('k',k))
  return 'created'
}
