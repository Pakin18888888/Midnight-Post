import assert from "node:assert/strict";
import { simulation } from "./server/simulation.mjs";
import fs from "node:fs";
import { openShared } from "./server/shared.js";
import { createServer } from "vite";
import { chromium } from "playwright";
const db = await simulation([]);
const req = {
  op: "shared",
  name: "Test",
  browser: "a".repeat(64),
};
assert.deepEqual(
  await openShared(db.db, req, async () => ({ opensAt: Date.now() + 1000 })),
  { waiting: true },
);
assert((await db.run({ ...req, token: "private" })).invalid);
assert((await db.run({ ...req, name: "   " })).invalid);


const results = await Promise.all(
  Array.from({ length: 100 }, (_, i) =>
    db.run({ ...req, browser: i.toString(16).padStart(64, "0") }),
  ),
);
assert.equal(results.filter((r) => r.taken).length, 99);
assert.equal(results.filter((r) => r.letter).length, 1);
assert((await db.run({ ...req, name: " tＥst " })).taken);
const ticket = results.find(x=>x.letter).letter.replyTicket
const send = {op:'reply',ticket, name:'fake'}
assert(!(await db.run({...send,ticket:ticket+'x',heart:true})).ok)
await Promise.all([db.run({...send,heart:true}),db.run({...send,message:'hello'})])
const inbox = await db.run({op:'summary'})
assert.equal(inbox.sharedMessages.length,1)
assert.equal(inbox.sharedMessages[0].name,'Test')
assert.equal(inbox.sharedMessages[0].text,'hello')
assert(inbox.sharedMessages[0].heart)
assert.equal(inbox.rows.length,0)
await assert.rejects(db.run({...send,message:'overwrite'}))
await db.pg.close();
console.log("100 concurrent requests, gate and invalid input OK");
process.env.MIDNIGHT_TEST = "1";
const server = await createServer({ server: { port: 5256, hmr: false } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  let errors = [];
  const base = "http://127.0.0.1:5256/";
  const admin = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  admin.setDefaultTimeout(12000);
  await admin.goto(base + "admin/login");
  await admin.fill("[name=email]", "admin@localhost.test");
  await admin.fill(
    "[name=password]",
    fs.readFileSync("../.midnight-local/test-only/login.txt", "utf8"),
  );
  await admin.click(".login button");
  await admin.click("[data-do=nav6]");
  await admin.getByText("คัดลอกลิงก์กลาง", { exact: true }).click();
  const link = await admin.evaluate(() => navigator.clipboard.readText());
  assert.equal(link,base)
  for(const name of ['Nut','Fon','Dao']){
    for(const token of ['', 'wrong']){
      const r=await admin.request.post(base+'api/post',{data:{op:'open',name,token}})
      assert.equal((await r.json()).letter,undefined)
    }
  }
  const normal = await browser.newPage();
  await normal.goto(base);
  await normal.locator("#find").waitFor({ state: "attached", timeout: 6000 });
  assert.equal(await normal.locator("#find").textContent(), "เปิดจดหมายจากคิน");
  assert.equal(await normal.locator("#shared").count(), 0);
  console.log("Admin copy + normal homepage OK");
  const visit = async (width, name) => {
    const p = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(link);
    await p.locator("#begin").click({ timeout: 12000 });
    await p.getByLabel("ชื่อเล่น").fill(name);
    await p.locator("#find").click();
    return p;
  };
  const a = await visit(390, "นัท");
  await a.locator('#open').waitFor({timeout:5000})
  assert.equal(await a.locator('h2').innerText(),'ถึงนัท')
  await a.locator("#open").click({ timeout: 5000 });
  assert.equal(await a.locator('.story em').innerText(),'ถึงคนที่แวะมาคืนนี้')
  await a.click('#next')
  await a.reload()
  await a.getByLabel('ชื่อเล่น').fill('นัท')
  await a.click('#find')
  await a.waitForSelector('#restart')
  await a.click('#open')
  assert.equal(await a.getAttribute('.story','data-index'),'1')
  for (let i = 1; i < 4; i++) await a.locator("#next").click({ timeout: 4000 });
  await a.locator("#again").waitFor({ timeout: 4000 });
  await a.click('.responses button:first-child')
  await a.waitForSelector('.responses [aria-pressed=true]')
  await a.click('.responses button:nth-child(2)')
  await a.fill('.replyBox textarea','สวัสดี <b>คิน</b>')
  await a.route('**/api/post',route=>route.abort())
  await a.click('.replyBox button')
  await a.getByText('ลองส่งอีกครั้ง',{exact:true}).waitFor({timeout:5000})
  assert(!(await a.evaluate(()=>JSON.stringify(localStorage))).includes('สวัสดี'))
  await a.unroute('**/api/post')
  await a.reload()
  await a.getByLabel('ชื่อเล่น').fill('นัท')
  await a.click('#find')
  await a.click('#open')
  for(let j=0;j<4;j++)await a.click('#next')
  await a.getByText('เขียนตอบต่อ',{exact:true}).click({timeout:5000})
  assert.equal(await a.inputValue('.replyBox textarea'),'สวัสดี <b>คิน</b>')
  await a.click('.replyBox button')
  console.log('Resume, failed send, encrypted draft and retry OK')
  await a.waitForSelector('.responses button:nth-child(2):disabled')
  await admin.click('[data-do=nav0]')
  await admin.click('.inbox summary')
  assert.equal(await admin.locator('.inbox article').count(),0)
  await admin.click('[data-source=shared]')
  assert.equal(await admin.textContent('.inbox article p'),'สวัสดี <b>คิน</b>')
  assert.equal(await admin.textContent('.inbox article b'),'นัท ♥')
  const pdf=admin.waitForEvent('download')
  await admin.click('[value=book]')
  const {PDFDocument}=await import('pdf-lib')
  const doc=await PDFDocument.load(fs.readFileSync(await (await pdf).path()))
  assert.equal(doc.getPageCount(),1)
  console.log('PDF decoded OK')
  await admin.click('[data-photo]')
  const download = admin.waitForEvent('download')
  await admin.click('.replyArt a')
  const file = await download
  assert.equal(fs.readFileSync(await file.path()).subarray(1,4).toString(),'PNG')
  await admin.click('.replyArt button:last-child')
  await admin.click('[data-source=private]')
  assert.equal(await admin.locator('.inbox article').count(),0)
  console.log('Shared responses, separate inbox and PNG OK')
  await a.reload();
  await a.getByLabel("ชื่อเล่น").fill("นัท");
  await a.locator("#find").click();
  await a.locator("#open").waitFor({ timeout: 5000 });
  await a.click('#open')
  for (let i=0;i<4;i++) await a.click('#next',{timeout:4000})
  await a.waitForSelector('.responses button:disabled')
  assert.equal(await a.locator('.responses button:disabled').count(),2)
  const b = await visit(360, " นัท ");
  await b.getByText(/ลองเติมเลข/).waitFor({ timeout: 4000 });
  await b.screenshot({ path: "../.midnight-local/shared-test.png" });
  await b.getByLabel("ชื่อเล่น").fill("นัท2");
  await b.getByLabel("ชื่อเล่น").press("Enter");
  await b.getByText("ถึงนัท2", { exact: true }).waitFor({ timeout: 4000 });
  const c = await visit(1280, "เพื่อน");
  await c.locator("#open").waitFor({ timeout: 5000 });
  await c.click('#open')
  for(let j=0;j<4;j++)await c.click('#next')
  await c.click('.responses button:first-child')
  await c.waitForSelector('.responses [aria-pressed=true]')
  await admin.locator('.mailNotice:not(:empty)').waitFor({timeout:28000})
  console.log('Live inbox notification OK')
  assert.deepEqual(errors, []);
  console.log("360/390/1280 shared name, retry, ending, same browser OK");
} finally {
  await browser.close();
  await server.close();
}
