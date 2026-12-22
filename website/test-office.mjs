import assert from 'node:assert/strict'
import { office } from './server/office.js'
const db={storage:{from:()=>({})}},s={rows:[],assets:[],settings:{}}
const run=async b=>(await office(s,b,db))[0]
const data={displayName:'Test',aliases:['ABC','a b','ทดสอบ'],scenes:[{text:'v1'}],access:'both',status:'draft'}
const {id}=await run({op:'save',data,pin:'123456'})
assert.equal(s.rows[0].active,false)
await run({op:'save',id,data:{...data,status:'published'}})
const {token}=s.rows[0]
const open={op:'open',token,name:' A   b ',pin:'123456'}
assert.equal((await run(open)).letter.scenes[0].text,'v1')
for(const changes of [{token:''},{token:'invalid'},{name:'AB'},{pin:'wrong'}])assert.ok(!(await run({...open,...changes})).letter)
await assert.rejects(run({op:'save',data}))
await run({op:'save',id,data:{...data,status:'published',scenes:[{text:'v2'}]}})
assert.equal((await run(open)).letter.scenes[0].text,'v2')
assert.ok(!('pinHash' in (await run({op:'list'})).rows[0]))
const link=await run({op:'createLink',id,cap:1})
assert.ok(!(await run(open)).letter)
assert.ok((await run({...open,...link})).letter)
assert.ok(!(await run({...open,...link})).letter)
await run({op:'save',id,data})
assert.ok(!(await run({...open,...link})).letter)
console.log('Office tests OK')
