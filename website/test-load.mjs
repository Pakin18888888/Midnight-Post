import { simulation } from './server/simulation.mjs'
import { randomUUID, randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'
const sample = Array.from({ length: 101 }, (_, i) => ({
  id: randomUUID(),
  active: true,
  enabled: true,
  rev: 1,
  cap: i === 100 ? 1 : null,
  token: randomBytes(32).toString('base64url'),
  draft: {
    displayName: 'Test ' + i,
    aliases: ['test' + i],
    access: i % 2 ? 'name' : 'public',
    status: 'published',
    scenes: [{ text: 'Test ' + i }],
  },
}))
const { pg, run, query } = await simulation(sample)
const server = http.createServer(async (req, res) => {
  try {
    let json = ''
    for await (const chunk of req) json += chunk
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify(await run(JSON.parse(json))))
  } catch (e) {
    console.log(e.stack)
    res.writeHead(e.statusCode || 500)
    res.end('{}')
  }
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port
const send = async (b) => {
  const r = await fetch(url, { method: 'POST', body: JSON.stringify(b) })
  assert.equal(r.status, 200)
  return r.json()
}
const req = (i) => ({
  op: 'open',
  token: i % 2 ? sample[i].token : '',
  name: 'test' + i,
  requestId: randomBytes(16).toString('hex'),
})
const batch = async (jobs) => {
  const t = performance.now(),
    times = []
  const results = await Promise.all(
    jobs.map(async (b) => {
      const x = await send(b)
      times.push(Math.round(performance.now() - t))
      return x
    }),
  )
  console.log(
    jobs[0].op,
    jobs.length,
    'p95',
    times[Math.ceil(times.length * 0.95) - 1],
    'ms total',
    times.at(-1),
  )
  return results
}
try {
  await run({ op: 'gate' })
  const requests = Array.from({ length: 100 }, (_, i) => req(i))
  const opened = await batch(requests)
  opened.forEach(({ letter }, i) =>
    assert.equal(letter.displayName, 'Test ' + i),
  )
  await send(requests[0])
  const old = opened[0].letter.replyTicket
  await run({
    op: 'save',
    id: sample[0].id,
    data: { ...sample[0].draft, title: 'updated' },
  })
  const actions = opened.map((x) => ({
    op: 'reply',
    ticket: x.letter.replyTicket,
    heart: true,
    message: 'thanks',
  }))
  await batch(actions)
  await batch(actions.map((x) => ({ ...x, op: 'finish' })))
  await send(actions[0])
  const list = await run({ op: 'list' })
  assert.equal(
    list.rows.filter(
      (r) =>
        r.finished &&
        r.reads === 1 &&
        r.messages.length === 1 &&
        r.messages[0].heart,
    ).length,
    100,
  )
  const id = sample[0].id
  const key = list.rows[0].messages[0].nonce
  for (const field of ['favorite', 'read', 'pinned'])
    await run({ op: 'flag', field, key, value: true })
  assert.equal((await run({ op: 'list' })).rows[0].messages[0].favorite, true)
  await run({ op: 'recovery', id, draft: sample[0].draft })
  assert((await run({ op: 'list' })).recovery[id])
  await run({ op: 'backup' })
  const file = (await run({ op: 'snapshots' })).files[0]
  assert.equal(
    (await run({ op: 'snapshotDraft', file, id })).draft.title,
    'updated',
  )
  const mp3 = Buffer.alloc(417 * 80)
  for (let i = 0; i < 80; i++) mp3.writeUInt32BE(0xfffb9000, i * 417)
  await assert.rejects(run({ op: 'music', id, bytes: 'bad' }))
  const { asset } = await run({
    op: 'music',
    id,
    bytes: mp3.toString('base64'),
  })
  assert(
    (await run({ op: 'media', id, asset })).url.startsWith('data:audio/mpeg'),
  )
  const capped = await batch(Array.from({ length: 100 }, () => req(100)))
  assert.equal(capped.filter((x) => x.letter).length, 1)
  const same = await batch(Array.from({ length: 100 }, () => req(0)))
  assert.equal(same.filter((x) => x.letter).length, 100)
  assert.equal((await run({ op: 'list' })).rows[0].reads, 101)
  await run({
    op: 'save',
    id: sample[0].id,
    data: { ...sample[0].draft, status: 'draft' },
  })
  await assert.rejects(run({ op: 'reply', ticket: old, heart: true }))
  await run({ op: 'delete', id: sample[0].id })
  await run({ op: 'restoreDeleted', id: sample[0].id })
  assert.equal((await run({ op: 'list' })).rows[0].active, false)
  console.log(
    'PASS 100 distinct, 100 replies + hearts, 100 finishes, cap=1, 100 same, dedup, restore',
  )
} finally {
  server.close()
  await pg.close()
}
