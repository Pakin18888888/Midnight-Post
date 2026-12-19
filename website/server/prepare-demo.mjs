import {randomBytes,createHash} from 'node:crypto'
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import rows from './demo.js'
import {indexOfLetters,present} from './lookup.js'
indexOfLetters(rows)
const folder=new URL('../../.midnight-local/',import.meta.url)
mkdirSync(folder,{recursive:true})
const links=[],sql=['begin;',readFileSync(new URL('../schema.sql',import.meta.url),'utf8')]
const quote=s=>"'"+s.replaceAll("'","''")+"'"
for(const row of rows.filter(r=>r.isActive)){
 const token=randomBytes(32).toString('base64url')
 const hash=createHash('sha256').update(token).digest('hex')
 links.push(row.id+' /#'+token)
 sql.push('insert into public.letters(token_hash,aliases,payload,active) values ('+quote(hash)+',ARRAY['+row.aliases.map(quote).join(',')+'],'+quote(JSON.stringify(present(row)))+'::jsonb,true);')
}
sql.push('commit;')
writeFileSync(new URL('setup.sql',folder),sql.join('\n'),{flag:'wx'})
writeFileSync(new URL('links.txt',folder),links.join('\n'),{flag:'wx'})

