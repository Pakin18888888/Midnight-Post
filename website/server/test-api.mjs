import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import api from '../api/letter.js'
import demo from './demo.js'
const token='X'.repeat(43)
const hash=createHash('sha256').update(token).digest('hex')
let queries=0
const server=createServer((req,res)=>{
 queries++
 const url=new URL(req.url,'http://localhost')
 res.setHeader('content-type','application/json')
 const valid=url.searchParams.get('token_hash')==='eq.'+hash && url.searchParams.get('active')==='eq.true'
 const row={aliases:demo[0].aliases,payload:demo[0]}
 res.end(JSON.stringify(valid?[row]:[]))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
process.env.SUPABASE_URL='http://127.0.0.1:'+server.address().port
process.env.SUPABASE_SERVICE_ROLE_KEY='local-only-test'
async function run(token,name){
 return api({method:'POST',body:{token,name}},{setHeader(){},json(data){return data},status(n){throw Error(String(n))}})
}
try{
 assert.equal((await run('','  nUt  ')).displayName,'นัท')
 assert.equal(await run('','unknown'),null)
 assert.equal(await run(token,'  '),null)
 assert.equal(await run('Y'.repeat(43),'Nut'),null)
 assert.equal(await run(token,'ฝน'),null)
 const row=await run(token,' nUt ')
 assert.equal(row.displayName,'นัท')
 assert.equal(row.aliases,undefined)
 assert.equal(queries,3)
 console.log('Local mock API passed')
}finally{server.close()}
