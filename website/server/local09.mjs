import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
import { randomBytes, randomUUID } from 'node:crypto'
import demo from './demo.js'
import { service } from './post09.js'
export async function local() {
  const testing = process.env.MIDNIGHT_TEST === '1'
  const dir = testing
    ? '../.midnight-local/test-only'
    : '../.midnight-local/phase09'
  fs.mkdirSync(dir, { recursive: true })
  const db = (globalThis.__midnightPG ??= new PGlite(
    testing ? 'memory://' : dir + '/db-v2',
  ))
  const query =
    (client) =>
    async (sql, args = []) =>
      (await client.query(sql, args)).rows
  const q = query(db)
  if (!(await q("select to_regclass('public.letters') as t"))[0].t) {
    await db.exec(
      'create role anon;create role authenticated;create role service_role;' +
        fs.readFileSync('schema.sql', 'utf8').split('-- Create')[0] +
        fs.readFileSync('phase09.sql', 'utf8'),
    )
    for (const [i, d] of demo.entries()) {
      const id = randomUUID(),
        rel = ['close_friend', 'best_friend', 'partner'][i]
      const data = {
        ...d,
        id,
        relation: rel,
        access: 'public',
        status: 'published',
        preset: i * 3,
        scenes: d.letter.map((text) => ({ text })),
      }
      await q('insert into recipients values($1,$2,$3)', [
        id,
        d.displayName,
        rel,
      ])
      await q(
        "insert into letters(id,recipient,token_hash,aliases,payload,draft,active,access_mode) values($1,$1,$2,$3,$4,$4,true,'public')",
        [id, randomBytes(32).toString('hex'), d.aliases, JSON.stringify(data)],
      )
      for (const a of d.aliases)
        await q('insert into recipient_aliases values($1,$2)', [
          a.toLowerCase(),
          id,
        ])
    }
  }
  await q(
    'create table if not exists responses(owner uuid primary key references letters(id) on delete cascade, messages jsonb not null)',
  )
  const file = dir + '/login.txt'
  if (!fs.existsSync(file))
    fs.writeFileSync(file, randomBytes(24).toString('hex'))
  const password = fs.readFileSync(file, 'utf8')
  return service(q, (fn) => db.transaction((tx) => fn(query(tx))), {
    dir,
    password,
    testLinks: testing ? new Map(demo.map((d,i)=>[d.displayName,"demo-"+i])) : null,
  })
}
