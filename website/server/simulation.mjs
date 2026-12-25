// Local-only PostgreSQL adapter. No Supabase credentials or network calls.
import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
import { randomBytes } from 'node:crypto'
import { seal } from './office-box.js'
import { openShared } from './shared.js'
import { load, dispatch, clock } from './store.js'
export async function simulation(rows, local) {
  if (local) process.env.MIDNIGHT_ADMIN_KEY = local.key
  else process.env.MIDNIGHT_ADMIN_KEY = randomBytes(32).toString('hex')
  const pg = local?.db || new PGlite('memory://')

  const query = async (sql, args) => (await pg.query(sql, args)).rows
  if (!(await query("select to_regclass('public.mp_docs') as t"))[0].t) {
    await pg.exec(
      (local
        ? ''
        : 'create role anon;create role authenticated;create role service_role;') +
        fs.readFileSync('office.sql', 'utf8') +
        fs.readFileSync('office13.sql', 'utf8'),
    )
    const state = local?.state || {
      rows,
      assets: [],
      settings: { scheduled: false },
      owner: 'admin@localhost.test',
    }
    await query('insert into midnight_office values(1,1,$1)', [seal(state)])
  }
  const files = local
    ? {
        set(key, value) {
          const f = local.dir + '/' + key.replaceAll('/', '-')
          fs.writeFileSync(f, value)
        },
        get(key) {
          return fs.readFileSync(local.dir + '/' + key.replaceAll('/', '-'))
        },
      }
    : new Map()
  const db = {
    storage: {
      getBucket: async () => ({ data: { public: false } }),
      from: (n) => ({
        list: async (folder) => ({
          data:
            !local && folder === 'snapshots'
              ? [...files.keys()].map((k) => ({ name: k.split('/').pop() }))
              : [],
        }),
        upload: async (k, b) => {
          files.set(n + k, b)
          return { data: {} }
        },
        download: async (k) => ({ data: new Blob([files.get(n + k)]) }),
        createSignedUrl: async (k) => ({
          data: {
            signedUrl:
              'data:' +
              (k.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp') +
              ';base64,' +
              (local && fs.existsSync(local.dir + '/' + k)
                ? fs.readFileSync(local.dir + '/' + k)
                : files.get(n + k)
              ).toString('base64'),
          },
        }),
      }),
    },
    async rpc(fn, b) {
      const args = Object.values(b).map((x) =>
        typeof x === 'object' ? JSON.stringify(x) : x,
      )
      return {
        data: (
          await query(
            'select ' +
              fn +
              '(' +
              args.map((_, i) => '$' + (i + 1)).join(',') +
              ') as answer',
            args,
          )
        )[0].answer,
      }
    },
    from(table) {
      let limit = '',
        filter = [],
        args = [],
        op = 'select * from ' + table,
        single = false
      const param = (x) => {
        args.push(x)
        return '$' + args.length
      }
      return {
        select() {
          return this
        },
        eq(k, x) {
          filter.push(k + '=' + param(x))
          return this
        },
        in(k, x) {
          filter.push(k + ' in (' + x.map(param).join(',') + ')')
          return this
        },
        order() {
          return this
        },
        range(a, b) {
          limit = ' order by k limit ' + (b - a + 1) + ' offset ' + a
          return this
        },
        maybeSingle() {
          single = true
          return this
        },
        single() {
          single = true
          return this
        },
        update(b) {
          op =
            'update ' +
            table +
            ' set ' +
            Object.entries(b)
              .map(([k, v]) => k + '=' + param(v))
              .join(',')
          return this
        },
        insert(b) {
          op =
            'insert into ' +
            table +
            '(' +
            Object.keys(b).join(',') +
            ') values(' +
            Object.values(b).map(param).join(',') +
            ')'
          return this
        },
        upsert(b) {
          this.insert(b)
          op += ' on conflict do nothing'
          return this
        },
        then(resolve, reject) {
          query(
            op +
              (filter.length ? ' where ' + filter.join(' and ') : '') +
              limit +
              (op.startsWith('select') ? '' : ' returning *'),
            args,
          ).then(
            (r) => resolve({ data: single ? r[0] : r }),
            (e) => (e.code === '23505' ? resolve({ error: e }) : reject(e)),
          )
        },
      }
    },
  }
  async function run(b) {
    if (b.op === 'shared') return openShared(db,b,clock)
    if (b.op === 'gate') return clock(db)
    const ctx = await load(db, b)
    return dispatch(db, ctx, b)
  }
  return { pg, run, db, query }
}
