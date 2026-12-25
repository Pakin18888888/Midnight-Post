import { createHmac, timingSafeEqual } from "node:crypto";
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
        text: "ดีใจนะที่แกเปิดจดหมายฉบับนี้ขึ้นมา\n\nไม่รู้ว่าตอนที่แกอ่านอยู่จะเพิ่งข้ามปี หรือเลยวันปีใหม่มาสักพักแล้ว แต่คินตั้งใจเก็บคำอวยพรนี้ไว้ให้แกนะ",
        next: "เปิดหน้าถัดไป",
      },
      {
        title: "ก่อนจะเริ่มปีใหม่",
        text: "ลองนึกถึงเรื่องเล็ก ๆ สักเรื่องในปีที่แล้วที่ทำให้แกยิ้มได้ดูดิ อาจจะเป็นมื้ออร่อยกับเพื่อน หรือคืนที่ได้นอนเต็มอิ่มหลังจากเหนื่อยมาทั้งอาทิตย์\n\nคินขอให้ปีนี้แกมีวันแบบนั้นเยอะขึ้นอีกนะ",
        next: "เก็บรอยยิ้มไว้",
      },
      {
        title: "ค่อย ๆ ไปก็ได้",
        text: "ถ้ายังมีอะไรที่ทำไม่สำเร็จในปีที่ผ่านมา ก็ไม่ต้องรีบทำให้ได้ตั้งแต่วันแรกของปีนี้หรอกนะ\n\nขอให้แกมีแรงทำสิ่งที่อยากทำ มีเวลาพักแบบไม่ต้องรู้สึกผิด แล้วก็มีคนที่แกเล่าให้ฟังได้ทั้งเรื่องดี ๆ และเรื่องที่เหนื่อยใจ",
      },
      {
        title: "พรหนึ่งข้อจากคิน",
        text: "ปีนี้ขอให้มีสักวันที่แกหันไปมองคนข้าง ๆ แล้วพูดได้เต็มปากว่า “เฮ้ย วันนี้แม่งดีจังเลยว่ะ”\n\nขอบคุณที่แวะมาอ่านจนถึงตรงนี้นะ ไปข้ามปีด้วยกันเถอะ",
      },
    ],
    endingMessage:
      "สวัสดีปีใหม่ ขอให้ปีนี้ใจดีกับแกนะ\n\nถ้าปีนี้เราได้เจอกัน มาเล่าให้คินฟังหน่อยนะว่าวันที่แกยิ้มกว้างที่สุดเป็นวันไหน",
  };
}
export function sharedKey() {
  const key = Buffer.from(process.env.MIDNIGHT_ADMIN_KEY || "", "hex");
  if (key.length !== 32) throw Error("Missing office key");
  return createHmac("sha256", key)
    .update("midnight/shared-invite/v1/" + year)
    .digest("base64url");
}
export async function openShared(db, b, clock) {
  if (
    typeof b.invite !== "string" ||
    !/^[-_a-zA-Z0-9]{43}$/.test(b.invite) ||
    !timingSafeEqual(Buffer.from(b.invite), Buffer.from(sharedKey()))
  )
    return { closed: true };
  if (b.probe === true) return { access: "name" };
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
    .insert({ k, body: seal({ owner }) });
  if (error) {
    if (error.code !== "23505") throw error;
    const old = await db
      .from("mp_docs")
      .select("body")
      .eq("k", k)
      .maybeSingle();
    if (old.error || !old.data) throw Error("Guest lookup failed");
    if (unseal(old.data.body).owner !== owner) return { taken: true };
  }
  return { letter: sharedLetter(name) };
}
