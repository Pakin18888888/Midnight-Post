import { gate, feedback, ticket, validateSettings } from './season.js'
import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import {
  randomBytes,
  randomUUID,
  createHash,
  createCipheriv,
  createDecipheriv,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import sharp from 'sharp'
import { normalize } from './lookup.js'
const hash = (s) => createHash('sha256').update(s).digest('hex')
const random = () => randomBytes(32).toString('base64url')
function check(ok, code = 400) {
  if (!ok) throw Object.assign(Error(), { code })
}
export function service(q, transaction, local) {
  const sessions = new Set()
  const db = local
    ? null
    : createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { persistSession: false, autoRefreshToken: false } },
      )
  const key = Buffer.from(
    hash(local?.password || process.env.LINK_SECRET || ''),
    'hex',
  )
  function seal(value, open = false) {
    check(local || process.env.LINK_SECRET?.length >= 32)
    const input = Buffer.from(value, open ? 'base64url' : 'utf8'),
      iv = open ? input.subarray(0, 12) : randomBytes(12)
    const c = (open ? createDecipheriv : createCipheriv)('aes-256-gcm', key, iv)
    if (open) c.setAuthTag(input.subarray(12, 28))
    const out = Buffer.concat([
      c.update(open ? input.subarray(28) : input),
      c.final(),
    ])
    return open
      ? out.toString()
      : Buffer.concat([iv, c.getAuthTag(), out]).toString('base64url')
  }
  let adapter
 async function connectOffice(){
 const rows=await q(`select l.id,l.draft,l.active,l.updated,l.pin as "pinHash",r.relation,s.*,(select messages from responses where owner=l.id) as messages from letters l join recipients r on r.id=l.recipient left join share_links s on s.owner=l.id order by updated desc`)
 for(const r of rows){
 if(r.secret)r.token=seal(r.secret,true)
 if(local.testLinks && r.draft.access==='public'){
   r.draft.access='name'
   r.enabled=true
   r.token=local.testLinks.get(r.draft.displayName)
 }
 delete r.secret;delete r.digest;r.rev=1
 }
 const state={rows,assets:await q('select id,owner from media_assets'),settings:{scheduled:false,...(await q("select value from site_settings where id='site'"))[0]?.value}}
 const {simulation}=await import('./simulation.mjs')
 return simulation(rows,{state,db:globalThis.__midnightPG,key:key.toString('hex'),dir:local.dir})
 }
  async function media(owner, id) {
    if (!id) return ''
    const [asset] = await q(
      'select path from media_assets where owner=$1 and id=$2',
      [owner, id],
    )
    if (!asset) return ''
    if (local)
      return (
        'data:image/webp;base64,' +
        fs.readFileSync(local.dir + '/' + asset.path, 'base64')
      )
    const { data, error } = await db.storage
      .from('letters')
      .createSignedUrl(asset.path, 600)
    check(!error)
    return data.signedUrl
  }
  async function link(t, id, b) {
    const token = random()
    await t('delete from share_links where owner=$1', [id])
    await t(
      'insert into share_links(owner,digest,secret,expires,cap) values($1,$2,$3,$4,$5)',
      [id, hash(token), seal(token), b.expires || null, b.cap || null],
    )
    return token
  }
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private,no-store')
    res.setHeader('Content-Type', 'application/json')
    const send = (x) => res.end(JSON.stringify(x))
    try {
      check(
        req.method === 'POST' &&
          req.headers['content-type']?.startsWith('application/json'),
      )
      const b = req.body,
        { op, id } = b,
        auth = req.headers.authorization?.slice(7)
      const ip =
        req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress
      if(local&&!['login','logout','config'].includes(op)){
 if(!['gate','shared','open','status','reply','finish'].includes(op))check(sessions.has(auth),401)
 adapter??=connectOffice()
 try{return send(await (await adapter).run(b))}catch(e){res.statusCode=e.statusCode||500;return send({})}
 }
      if (['open', 'login', 'status', 'reply'].includes(op)) {
        const [limit] = await q(
          "insert into attempts values($1,1,now()+interval '1 minute') on conflict(id) do update set n=case when attempts.until_time<now() then 1 else attempts.n+1 end,until_time=case when attempts.until_time<now() then excluded.until_time else attempts.until_time end returning n",
          [hash(ip + op)],
        )
        check(
          limit.n <= (op === 'status' ? 60 : op === 'open' && local ? 100 : 20),
          429,
        )
      }
      if (['gate', 'open', 'status', 'reply'].includes(op)) {
        const clock = gate(
          (await q("select value from site_settings where id='site'"))[0]
            ?.value,
        )
        if (op === 'gate') return send(clock)
        if (clock.opensAt) return send({ waiting: true })
      }
      if (op === 'reply') {
        await transaction(async (t) => {
          const uid = String(b.ticket).split('.')[0]
          check(/^[a-f0-9-]{36}$/.test(uid), 403)
          const [r] = await t(
            'select l.*,s.enabled,s.digest,s.expires from letters l left join share_links s on s.owner=l.id where l.id=$1 for update of l',
            [uid],
          )
          check(
            r?.active &&
              (!r.expires || new Date(r.expires) > new Date()) &&
              (r.access_mode === 'public' || r.enabled),
            403,
          )
          const old = (
            await t('select messages from responses where owner=$1', [uid])
          )[0]?.messages
          const messages = feedback(
            b,
            r.id,
            +new Date(r.updated),
            r.access_mode === 'public' ? '' : r.digest,
            old,
          )
          check(messages, 403)
          await t(
            'insert into responses values($1,$2) on conflict(owner) do update set messages=excluded.messages',
            [uid, JSON.stringify(messages)],
          )
        })
        return send({ ok: true })
      }
      if (op === 'config')
        return send(
          local
            ? { local: true }
            : {
                url: process.env.SUPABASE_URL,
                key: process.env.SUPABASE_PUBLISHABLE_KEY,
              },
        )
      if (local && op === 'login') {
        check(
          b.email === 'admin@localhost.test' && b.password === local.password,
          401,
        )
        const token = random()
        sessions.add(token)
        setTimeout(() => sessions.delete(token), 3600000).unref()
        return send({ token })
      }
      if (op === 'status' || op === 'open') {
        check(typeof b.token === 'string' || b.token === undefined)
        check(typeof b.name === 'string' || b.name === undefined)
        check((b.name || '').length <= 120)

        const token = b.token || '',
          name = normalize(b.name || '')
        check(!token || /^[-_a-zA-Z0-9]{43}$/.test(token))
        const result = await transaction(async (t) => {
          const [r] = token
            ? await t(
                'select l.*,s.* from letters l join share_links s on s.owner=l.id where s.digest=$1 for update',
                [hash(token)],
              )
            : await t(
                "select l.* from letters l join recipient_aliases a on a.recipient=l.id where a.alias=$1 and access_mode='public' for update",
                [name],
              )
          if (
            !r?.active ||
            (token &&
              (!r.enabled ||
                (r.cap && r.reads >= r.cap) ||
                (r.expires && new Date(r.expires) <= new Date())))
          )
            return { closed: true }
          if (r.starts && new Date(r.starts) > new Date())
            return { starts: r.starts }
          if (op === 'status') return { access: r.access_mode }
          if (
            r.access_mode !== 'pin' &&
            !r.aliases.map(normalize).includes(name)
          )
            return {}
          if (['both', 'pin'].includes(r.access_mode)) {
            const [salt, digest] = r.pin.split('.')
            if (
              !timingSafeEqual(
                scryptSync(String(b.pin || '').slice(0, 20), salt, 32),
                Buffer.from(digest, 'hex'),
              )
            )
              return {}
          }
          if (token)
            await t(
              'update share_links set reads=reads+1,first_read=coalesce(first_read,now()),last_read=now() where owner=$1',
              [r.id],
            )
          return { row: r }
        })
        if (!result.row) return send(result)
        const { payload: d, id: owner } = result.row
        const scenes = await Promise.all(
          d.scenes.map(async (s, i) => ({
            ...s,
            text: s.text ?? d.letter[s.index ?? i],
            src: await media(owner, s.asset),
          })),
        )
        return send({
          letter: {
            replyTicket: ticket(
              owner,
              +new Date(result.row.updated),
              result.row.access_mode === 'public' ? '' : result.row.digest,
            ),
            displayName: d.displayName,
            theme: d.theme,
            storyMode: d.storyMode,
            preset: d.preset,
            animationPreset: d.animationPreset,
            endingMessage: d.endingMessage,
            endingHighlights: d.endingHighlights,
            sender: d.sender,
            scenes,
            cover: await media(owner, d.cover),
          },
        })
      }
      if (local) check(sessions.has(auth), 401)
      else {
        check(auth, 401)
        const { data } = await db.auth.getUser(auth)
        check(
          data.user &&
            (
              await q(
                "select 1 from admin_profiles where id=$1 and role='admin'",
                [data.user.id],
              )
            ).length,
          403,
        )
      }
      if (op === 'logout') {
        sessions.delete(auth)
        return send({})
      }
      if (op === 'list') {
        const rows = await q(
          'select l.id,l.draft,l.active,l.updated,r.relation,s.*,(select messages from responses where owner=l.id) as messages from letters l join recipients r on r.id=l.recipient left join share_links s on s.owner=l.id order by updated desc',
        )
        for (const r of rows) {
          if (r.secret) r.token = seal(r.secret, true)
          delete r.secret
          delete r.digest
        }
        return send({
          rows,
          assets: await q('select id,owner from media_assets order by created'),
          settings:
            (await q("select value from site_settings where id='site'"))[0]
              ?.value || {},
        })
      }
      if (op === 'settings') {
        check(validateSettings(b.settings))
        await q(
          "insert into site_settings values('site',$1) on conflict(id) do update set value=excluded.value",
          [JSON.stringify(b.settings)],
        )
        return send({})
      }
      if (op === 'save') {
        const d = b.data,
          uid = id || randomUUID()
        const aliases = d.aliases.map(normalize).filter(Boolean)
        check(
          aliases.length &&
            aliases.length <= 3 &&
            aliases.length === new Set(aliases).size &&
            d.displayName &&
            d.scenes.length &&
            ['public', 'name', 'both', 'pin'].includes(d.access),
        )
        await transaction(async (t) => {
          const [old] = await t(
            'select * from letters where id=$1 for update',
            [uid],
          )
          check(!id || old)
          check(!d.cap || (Number.isInteger(+d.cap) && +d.cap > 0))
          for (const asset of [d.cover, ...d.scenes.map((s) => s.asset)].filter(
            Boolean,
          ))
            check(
              (
                await t(
                  'select id from media_assets where owner=$1 and id=$2',
                  [uid, asset],
                )
              ).length,
            )
          if (!old) {
            await t('insert into recipients values($1,$2,$3)', [
              uid,
              d.displayName,
              d.relation,
            ])
            await t(
              "insert into letters(id,recipient,token_hash,aliases,payload) values($1,$1,$2,$3,'{}')",
              [uid, hash(random()), aliases],
            )
          }
          await t('update recipients set name=$2,relation=$3 where id=$1', [
            uid,
            d.displayName,
            d.relation,
          ])
          await t('delete from recipient_aliases where recipient=$1', [uid])
          for (const a of aliases)
            await t('insert into recipient_aliases values($1,$2)', [a, uid])
          const active = d.status === 'published'
          let pin = old?.pin || null
          if (b.pin) {
            check(/^[0-9]{4,12}$/.test(b.pin))
            const salt = random()
            pin = salt + '.' + scryptSync(b.pin, salt, 32).toString('hex')
          }
          check(!active || !['both', 'pin'].includes(d.access) || pin)
          await t(
            'update letters set aliases=$2,draft=$3,payload=$3,access_mode=$4,active=$5,starts=$6,pin=$7,updated=now() where id=$1',
            [
              uid,
              aliases,
              JSON.stringify(d),
              d.access,
              active,
              d.starts || null,
              pin,
            ],
          )
          await t('update share_links set expires=$2,cap=$3 where owner=$1', [
            uid,
            d.expires || null,
            d.cap || null,
          ])
          await t('delete from letter_scenes where owner=$1', [uid])
          for (const [i, s] of d.scenes.entries()) {
            const [scene] = await t(
              'insert into letter_scenes(owner,position,data) values($1,$2,$3) returning id',
              [uid, i, JSON.stringify(s)],
            )
            if (s.asset)
              await t('insert into scene_media values($1,$2)', [
                scene.id,
                s.asset,
              ])
          }
          if (
            active &&
            d.access !== 'public' &&
            !(await t('select 1 from share_links where owner=$1', [uid])).length
          )
            await link(t, uid, d)
        })
        return send({ id: uid })
      }
      if (op === 'createLink')
        return send({
          token: await transaction(async (t) => {
            check(
              (await t('select id from letters where id=$1 for update', [id]))
                .length,
            )
            return link(t, id, b)
          }),
        })
      if (op === 'toggle')
        await q('update share_links set enabled=$2 where owner=$1', [
          id,
          !!b.enabled,
        ])
      else if (op === 'removeLink')
        await q('delete from share_links where owner=$1', [id])
      else if (op === 'delete')
        await q('delete from recipients where id=$1', [id])
      else if (op === 'media') return send({ url: await media(id, b.asset) })
      else if (op === 'upload') {
        check((await q('select id from letters where id=$1', [id])).length)
        const input = Buffer.from(b.bytes, 'base64')
        check(input.length <= 3000000)
        const image = sharp(input, { limitInputPixels: 20000000 })
        check(['jpeg', 'png', 'webp'].includes((await image.metadata()).format))
        const bytes = await image
          .rotate()
          .resize({ width: 1600, withoutEnlargement: true })
          .webp()
          .toBuffer()
        const asset = randomUUID(),
          path = asset + '.webp'
        if (local) fs.writeFileSync(local.dir + '/' + path, bytes)
        else
          check(
            !(
              await db.storage
                .from('letters')
                .upload(path, bytes, { contentType: 'image/webp' })
            ).error,
          )
        await q('insert into media_assets(id,owner,path) values($1,$2,$3)', [
          asset,
          id,
          path,
        ])
        return send({ asset })
      } else if (op === 'removeMedia') {
        check(
          !(
            await q(
              "select 1 from letters where id=$1 and draft->>'cover'=$2",
              [id, b.asset],
            )
          ).length,
        )
        const [r] = await q(
          'delete from media_assets where id=$1 and owner=$2 returning path',
          [b.asset, id],
        )
        check(r)
        if (local) fs.unlinkSync(local.dir + '/' + r.path)
        else await db.storage.from('letters').remove([r.path])
      } else check(false)
      send({})
    } catch (e) {
      res.statusCode =
        e.code === '23505' ? 409 : typeof e.code === 'number' ? e.code : 400
      send({ error: true })
    }
  }
}
