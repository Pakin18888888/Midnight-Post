import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import demo from './server/demo.js'
import {present,indexOfLetters,normalize} from './server/lookup.js'
import {resolve,presets} from './animations/presets.js'
const data=indexOfLetters(demo)
for (const row of demo) {
 for(const alias of row.aliases) assert.equal(data.get(normalize('  '+alias.toUpperCase()+' ')).id,row.id)
 for(const name of presets[row.theme])assert.equal(resolve(present({...row,animationPreset:name})).name,name)
}
for(const s of ['','นั','Nu','foo'])assert(!data.has(normalize(s)))
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
const page=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
page.setDefaultTimeout(8000)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.route('**/api/letter',async route=>{
const response=await route.fetch()
const row=await response.json()
if(row)Object.assign(row,{animationPreset:'Window Memories',images:['/film/sky.webp','/film/cafe.webp'],imageCaptions:['หนึ่ง','สอง'],scenes:[{text:'ถึงเธอที่คิดถึง',camera:'slow-dolly',emotion:'romantic'},{text:'ขอบคุณนะ',transition:'light-sweep',emotion:'grateful'}]})
await route.fulfill({json:row})
})
await page.goto('http://127.0.0.1:5180/')
const tap=id=>page.tap('#'+id)
await tap('bypass')
await page.waitForSelector('[data-phase=home]')
for(const w of [360,390,430,768,1024,1280,1440,1920]){
 await page.setViewportSize({width:w,height:w<768?820:920})
 await page.waitForTimeout(180)
 const box=await page.locator('form button').boundingBox()
 assert(box.x>=0&&box.x+box.width<=w+1&&box.y>=0&&box.y+box.height<920)
}
await page.setViewportSize({width:390,height:844})
await page.fill('input','Dao')
await page.press('input','Enter')
await tap('open');await page.waitForTimeout(875);await tap('undo')
await tap('open');await tap('skip')
assert.equal(await page.getAttribute('#story','aria-label'),'ถึงเธอที่คิดถึง')
for(let i=0;i<3;i++){
 await tap('film')
 await page.waitForTimeout(940)
 await page.mouse.move(260,370);await page.mouse.down();await page.mouse.move(98,370,{steps:10});await page.mouse.up()
 assert.match(await page.textContent('dialog p'),/สอง/)
 await tap('filmZoom');assert(await page.isVisible('dialog img'))
 await page.keyboard.press('Escape')
 await page.waitForSelector('dialog',{state:'detached'})
}
await tap('next');assert.equal(await page.getAttribute('#story','aria-label'),'ขอบคุณนะ')
await tap('end');await tap('jump');await tap('again')
assert.equal(await page.inputValue('input'),'')
assert.deepEqual(errors,[])
console.log('Motion QA OK — 9 aliases, 9 preset names, 8 form widths, undo, scenes, film drag / zoom / Esc x3, replay')
}finally{await b.close()}

