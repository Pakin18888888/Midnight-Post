import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
process.env.MIDNIGHT_TEST='1'
const server=await createServer({server:{port:5277,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try {
const base=server.resolvedUrls.local[0]
for(const [width,height] of [[430,932],[390,844],[320,568],[360,740],[844,390],[667,375],[1280,800]]){
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:width===430?'no-preference':'reduce'})
 page.setDefaultTimeout(5000)
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.route(base+'mock-story',r=>r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:100%;border:0;position:fixed}</style><script>window.onmessage=e=>window.ready=e.data.previewReady</script><iframe src="/?preview"></iframe>'}))
 await page.goto(base+'mock-story')
 await page.waitForFunction(()=>window.ready)
 const f=page.frames()[1]
 const text='ขอบคุณที่นั่งคุยกันจนดึกในคืนนั้น มีเรื่องให้เล่าให้ฟังทุกวันเลยนะ '.repeat(16)
 const scene={title:'คืนที่นั่งคุยกัน',text,src:'/cover09.jpg',next:'นั่งคุยกันอีกนิด',caption:'ความทรงจำของเรา'}
 const letter={theme:'universe',preset:6,storyMode:'cinematic',displayName:'ทดสอบ',scenes:[scene,scene,scene],endingMessage:text,sandbox:true}
 await page.evaluate(letter=>frames[0].postMessage({letter,index:1},location.origin),letter)
 await f.waitForSelector('.scene-photo')
 await f.evaluate(()=>document.fonts.ready)
 if(width===430)await page.waitForTimeout(1550)
 const cdp=await page.context().newCDPSession(page)
 async function swipe(dx,dy){
  for(let i=0;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:width*.65+dx*i/8,y:height*.8+dy*i/8}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await page.waitForTimeout(350)
 }
 await swipe(-94,-height*.58)
 assert.equal(await f.getAttribute('.story','data-index'),'1')
 assert(await f.evaluate(()=>scrollY>0))
 await f.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
 await page.waitForTimeout(150)
 const info=await f.evaluate(()=>{
 const rect=s=>document.querySelector(s).getBoundingClientRect()
 return [document.documentElement.scrollWidth-innerWidth,rect('nav').top-rect('.scene-photo').bottom,innerHeight-rect('#close').bottom,scrollY,Math.min(rect('figure').bottom-rect('.story').top,rect('figure').right-rect('.story').left)]
 })
 console.log(width,info)
 assert(info[0]<=1&&info[1]>=18&&info[2]>=0&&info[4]<0)
 await f.tap('.scene-photo')
 await f.waitForSelector('dialog[open] img')
 assert(await f.evaluate(()=>document.querySelector('dialog img').getBoundingClientRect().top<innerHeight))
 await f.tap('dialog button')
 await f.waitForSelector('dialog',{state:'detached'})
 assert(Math.abs(await f.evaluate(()=>scrollY)-info[3])<4)
 await f.tap('#next')
 await f.waitForSelector('.story[data-index="2"]')
 assert(await f.evaluate(()=>scrollY<2))
 await f.tap('#back')
 await f.waitForSelector('.story[data-index="1"]')
 await f.tap('#next')
 await f.tap('#next')
 await f.waitForSelector('.finale')
 await f.evaluate(()=>document.querySelector('.skip')?.click())
 await f.waitForSelector('.responses')
 await f.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
 await page.waitForTimeout(150)
 assert(await f.evaluate(()=>{
  const bottom=document.querySelector('#close').getBoundingClientRect().bottom
  return bottom>0 && bottom<=innerHeight+1 && document.documentElement.scrollWidth<=innerWidth+1
 }))
 await f.tap('.responses button:last-of-type')
 await f.waitForSelector('.replyBox[open]')
 await f.tap('.replyBox button:last-child')
 assert.deepEqual(errors,[])
 await page.close()
}
}finally{await browser.close();await server.close()}
