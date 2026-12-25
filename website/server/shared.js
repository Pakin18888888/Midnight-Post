import { createHmac } from "node:crypto";
import { bookmark, ticket } from './season.js'
import { sender, year } from "../config.js";
import { normalize } from "./lookup.js";
import { seal, unseal } from "./office-box.js";

// One template for all visitors. No lookup of recipient aliases or private media.
function sharedLetter(displayName) {
  return {
    displayName,
    sender,
    storyMode: "cinematic",
    theme: "memory",
    preset: 3,
    scenes: [
      {
        title: "ถึงคนที่แวะมาคืนนี้",
        text: "ฮัลโหลลล คินเองนะ 55555\n\nปีนี้คินนึกอยู่นานว่าจะส่งคำอวยพรปีใหม่ยังไงดี คิดไปคิดมา จากที่ว่าจะพิมพ์ส่งในแชต สรุปนั่งทำเว็บขึ้นมาซะงั้น",
        next: "แล้วทำไมต้องเป็นจดหมาย?",
      },
      {
        title: "ก็อยากให้ได้เปิดซองไง",
        text: "คินชอบตอนที่มีคนเขียนอะไรมาให้ แล้วเราค่อย ๆ เปิดอ่านดูว่าเขาเขียนอะไรถึงเราบ้าง\n\nปีนี้เลยอยากลองเป็นคนส่งดูบ้าง หวังว่าตอนกดเข้ามาจะมีแอบลุ้นกันบ้างนะ 55555",
        next: "ไปอ่านคำอวยพรกัน",
      },
      {
        title: "ปีนี้ขอให้มีเวลาว่างตรงกัน",
        text: "เคยมั้ย เวลานัดกับเพื่อนว่าไว้ไปกินข้าวกัน แล้วคำว่าไว้เนี่ย ผ่านไปจะปีนึงละ ยังไม่ได้กินเลย 55555\n\nปีนี้ขอให้ได้นั่งกินข้าวกับคนที่คิดถึง ได้คุยกันยาว ๆ จนต้องถามกันว่า เฮ้ย กี่โมงแล้วเนี่ย",
      },
      {
        title: "แล้วก็อีกเรื่องนึง",
        text: "ถ้ามีอะไรที่อยากทำมานานแต่ยังไม่ได้เริ่มสักที ปีนี้คินขอให้ได้ลองทำนะ\n\nอย่างน้อยเว็บที่กำลังอ่านอยู่นี่ก็เป็นเรื่องนึงที่คินอยากลองทำ แล้วตอนนี้ก็มีคนมาเปิดอ่านจริง ๆ ด้วย ดีใจว่ะ 55555",
      },
    ],
    endingMessage:
      "สวัสดีปีใหม่นะ ขอให้สุขภาพแข็งแรง มีเงินเหลือไปเที่ยวบ้าง แล้วก็ได้เจอเรื่องดี ๆ เยอะ ๆ เลยยย\n\nขอบคุณที่มาเปิดจดหมายของคินนะ ไว้เจอกันอย่าลืมทักกันด้วยล่ะ",
  };
}
export async function openShared(db, b, clock) {

  if (
    b.token ||
    typeof b.name !== "string" ||
    b.name.length > 120 ||
    typeof b.browser !== "string" ||
    !/^[a-f0-9]{64}$/.test(b.browser)
  )
    return { invalid: true };
  if ((await clock(db)).opensAt) return { waiting: true };
  const name = b.name
    .normalize("NFKC")
    .replace(/[\p{Cf}]/gu, "")
    .trim()
    .replace(/\s+/gu, " ");
  if (!/[\p{L}\p{N}]/u.test(name) || name.length > 40 || /[\p{Cc}]/u.test(name))
    return { invalid: true };
  const digest = (value) =>
    createHmac("sha256", Buffer.from(process.env.MIDNIGHT_ADMIN_KEY, "hex"))
      .update("shared/v1/" + year + "/" + value)
      .digest("hex");
  const k =
      "guest:" +
      digest("name/" + normalize(name).toLowerCase().replaceAll(" ", "")),
    owner = digest("owner/" + b.browser);
  // The unique primary key arbitrates concurrent claims, including automatic retries.
  const { error } = await db
    .from("mp_docs")
    .insert({ k, body: seal({ owner, name }) });
  if (error) {
    if (error.code !== "23505") throw error;
    const old = await db
      .from("mp_docs")
      .select("body")
      .eq("k", k)
      .maybeSingle();
    if (old.error || !old.data) throw Error("Guest lookup failed");
    const guest = unseal(old.data.body)
    if (guest.owner !== owner) return { taken: true }
    if (!guest.name) {
      const saved = await db.from('mp_docs').update({body:seal({owner,name})}).eq('k',k)
      if (saved.error) throw saved.error
    }
  }
  const event = await db.from('mp_events').upsert({k,owner:k},{onConflict:'k',ignoreDuplicates:true})
  if(event.error) throw event.error
  const replyTicket = ticket(k, year, owner, owner.slice(0,32))
  const prior = await db.from('mp_replies').select('body').eq('k',replyTicket.split('.')[2]).eq('owner',k).maybeSingle()
  if (prior.error) throw prior.error
  const message = prior.data && unseal(prior.data.body)
  return { letter: { ...sharedLetter(name), replyTicket, bookmark:bookmark(k,year,owner),
    sent: {heart: !!message?.heart, text: !!message?.text} } }
}
