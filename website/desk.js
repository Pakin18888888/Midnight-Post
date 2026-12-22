import { year } from "./config.js";
import { attachHighlights } from "./highlight-editor.js";
import { main, $, esc, api } from "./post.js";
import { names } from "./sky.js";
import { normalize } from "./server/lookup.js";
import QRCode from "qrcode";
import "./desk.css";
document.body.className = "desk";
const labels = [
  "ภาพรวม",
  "รายชื่อผู้รับ",
  "สร้างจดหมาย",
  "จัดการจดหมาย",
  "คลังรูปภาพ",
  "ตัวอย่างแอนิเมชัน",
  "ลิงก์ส่วนตัว",
  "ตั้งค่า",
  "ออกจากระบบ",
];
const routes = [
  "dashboard",
  "recipients",
  "new",
  "letters",
  "media",
  "motion",
  "links",
  "settings",
  "login",
];
const relations = ["close_friend", "best_friend", "partner"],
  types = ["เพื่อนสนิท", "เพื่อนรัก", "คนรัก"],
  themes = ["arcade", "memory", "universe"],
  worlds = [
    "Those Little Adventures",
    "A Place Called Memory",
    "In Every Universe",
  ];
let token,
  db,
  rows = [],
  assets = [],
  settings = {},
  draft,
  uid,
  saveTimer,
  saving = Promise.resolve(),
  urls = {},
  page = 0,
  selected = 0,
  version = 0;
const call = (op, data) => api(op, data, token);
const btn = (op, label) =>
  '<button type="button" data-do="' + op + '">' + label + "</button>";
const options = (list, v, values = list) =>
  list
    .map(
      (label, i) =>
        '<option value="' +
        esc(values[i]) +
        '" ' +
        (values[i] == v ? "selected" : "") +
        ">" +
        esc(label) +
        "</option>",
    )
    .join("");
const input = (key, label, val = "", kind = "text") =>
  "<label>" +
  label +
  '<input type="' +
  kind +
  '" name="' +
  key +
  '" value="' +
  esc(val) +
  '"></label>';
const select = (key, label, list, v, values) =>
  "<label>" +
  label +
  '<select name="' +
  key +
  '">' +
  options(list, v, values) +
  "</select></label>";
const date = (t) =>
  t ? new Date(t).toLocaleString("th-TH", { timeZone: "Asia/Bangkok" }) : "—";
const localTime = (t) =>
  t ? new Date(+new Date(t) + 25200000).toISOString().slice(0, 16) : "";
const url = (r) => location.origin + "/l/" + r.token;
const config = await api("config");
if (config.proxy) {
  const params = new URLSearchParams(location.hash.slice(1));
  const access = params.get("access_token");
  token = sessionStorage.postAdmin;
  if (access) {
    token = sessionStorage.postAdmin = access;
    history.replaceState(null, "", "/admin/login?reset=1");
  }
  db = {
    auth: {
      async signInWithPassword(values) {
        const result = await api("login", values);
        sessionStorage.postAdmin = result.token;
        return { data: { session: { access_token: result.token } } };
      },
      resetPasswordForEmail: (email) => api("recover", { email }),
      updateUser: (values) => call("password", values),
      signOut: async () => {
        delete sessionStorage.postAdmin;
      },
    },
  };
} else if (!config.local) {
  const { createClient } = await import("@supabase/supabase-js");
  db = createClient(config.url, config.key);
  token = (await db.auth.getSession()).data.session?.access_token;
  db.auth.onAuthStateChange((e, s) => {
    token = s?.access_token;
    if (e === "SIGNED_OUT") login();
  });
} else token = sessionStorage.postAdmin;
const msg = document.createElement("output");
document.body.append(msg);
let notice;
function say(s) {
  msg.textContent = s;
  clearTimeout(notice);
  notice = setTimeout(() => (msg.textContent = ""), 4500);
}
window.onunhandledrejection = (e) => say(e.reason.message);
function login() {
  history.replaceState(null, "", "/admin/login");
  main.innerHTML =
    '<form class="login"><em>Midnight Post</em><h2>เข้าสู่ระบบผู้ดูแล</h2>' +
    input(
      "email",
      "อีเมล",
      config.local ? "admin@localhost.test" : "",
      "email",
    ) +
    input("password", "รหัสผ่าน", "", "password") +
    "<button>เข้าสู่ระบบ</button>" +
    (!config.local ? btn("recover", "ลืมรหัสผ่าน") : "") +
    "</form>";
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.target));
    if (config.local)
      token = sessionStorage.postAdmin = (
        await api("login", { email, password })
      ).token;
    else {
      const { data, error } = await db.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw Error("กรุณาตรวจอีเมลและรหัสผ่าน");
      token = data.session.access_token;
    }
    await route(0);
  };
  if (db)
    $("[data-do=recover]").onclick = async () => {
      const { error } = await db.auth.resetPasswordForEmail(
        $("[name=email]").value,
        { redirectTo: location.origin + "/admin/login?reset=1" },
      );
      say(error ? "ส่งคำขอไม่ได้" : "ตรวจอีเมลเพื่อเปลี่ยนรหัสผ่าน");
    };
}
async function refresh() {
  ({ rows, assets, settings } = await call("list"));
}
function list(links = false) {
  $("#panel").innerHTML =
    '<div class="filters"><input placeholder="ค้นหาชื่อหรือจดหมาย" id="search"><select id="filter">' +
    options(["ทุกความสัมพันธ์", ...types, "เก็บถาวร"], "", [
      "",
      ...relations,
      "archived",
    ]) +
    '</select></div><div id="entries"></div>';
  function update() {
    $("#entries").innerHTML =
      rows
        .filter(
          (r) =>
            ($("#filter").value === "archived"
              ? r.draft.status === "archived"
              : r.draft.status !== "archived" &&
                (!$("#filter").value || r.relation === $("#filter").value)) &&
            normalize(
              [r.draft.displayName, r.draft.title, ...r.draft.aliases].join(
                " ",
              ),
            ).includes(normalize($("#search").value)),
        )
        .map((r) => {
          const d = r.draft;
          return (
            '<section data-id="' +
            r.id +
            '"><h3>' +
            esc(d.displayName) +
            " · " +
            esc(d.title || worlds[themes.indexOf(d.theme)]) +
            "</h3><small>" +
            types[relations.indexOf(r.relation)] +
            "　" +
            { draft: "แบบร่าง", published: "เผยแพร่", archived: "เก็บถาวร" }[
              d.status
            ] +
            "　" +
            date(r.updated) +
            "</small><div>" +
            btn("edit", "แก้ไข") +
            (links
              ? linkButtons(r)
              : btn("copy", "ทำสำเนา") +
                btn("archive", "เก็บถาวร") +
                btn("delete", "ลบ")) +
            "</div></section>"
          );
        })
        .join("") || "ยังไม่มีรายการ";
  }
  $("#search").oninput = $("#filter").onchange = update;
  update();
}
function linkButtons(r) {
  if (!r.digest && !r.created) return btn("createLink", "สร้างลิงก์ส่วนตัว");
  return (
    "<p>" +
    (r.enabled
      ? r.expires && Date.parse(r.expires) <= Date.now()
        ? "หมดอายุ"
        : r.cap && r.reads >= r.cap
          ? "ครบจำนวน"
          : "เปิดใช้งาน"
      : "พักลิงก์") +
    " · อ่าน " +
    r.reads +
    " / " +
    (r.cap || "∞") +
    " ครั้ง<br>สร้าง " +
    date(r.created) +
    " · หมดอายุ " +
    date(r.expires) +
    "<br>ครั้งแรก " +
    date(r.first_read) +
    " · ล่าสุด " +
    date(r.last_read) +
    "</p>" +
    (r.token
      ? btn("link", "คัดลอกลิงก์") +
        btn("qr", "QR PNG") +
        btn("try", "ทดลองเปิด") +
        btn("share", "แชร์ข้อความ") +
        btn("message", "คัดลอกข้อความ")
      : "") +
    btn("createLink", "สร้างลิงก์ใหม่") +
    btn("toggle", r.enabled ? "ปิดใช้งาน" : "เปิดใช้งาน") +
    btn("removeLink", "ลบลิงก์")
  );
}
async function route(i) {
  if (saveTimer && $("#fields") && i !== 8) await save("draft");
  clearTimeout(saveTimer);
  saveTimer = null;
  await saving;
  page = i;
  version++;
  if (i === 8) {
    await call("logout");
    if (db) await db.auth.signOut();
    delete sessionStorage.postAdmin;
    token = null;
    return login();
  }
  await refresh();
  history.replaceState(null, "", "/admin/" + routes[i]);
  main.innerHTML =
    '<aside><div class="deskBrand"><em>Midnight Post</em><button id="deskMenu" aria-expanded="false" aria-controls="deskNav">☰　เมนู</button></div><div id="deskNav">' +
    labels.map((l, j) => btn("nav" + j, l)).join("") +
    '</div></aside><div id="work"><h2>' +
    labels[i] +
    '</h2><div id="panel"></div></div>';
  $("[data-do=nav" + i + "]").className = "active";
  const menu = $("#deskMenu");
  function toggleMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.textContent = open ? "×　ปิดเมนู" : "☰　เมนู";
    $("#deskNav").classList.toggle("expanded", open);
  }
  menu.onclick = () =>
    toggleMenu(menu.getAttribute("aria-expanded") !== "true");
  main.onkeydown = (e) => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      toggleMenu(false);
      menu.focus();
    }
  };
  $("#work").onpointerdown = () => toggleMenu(false);
  window.scrollTo(0, 0);
  const panel = $("#panel");
  if (!i) {
    const visible = rows.filter((r) => r.draft.status !== "archived");
    panel.innerHTML =
      '<div class="counts">' +
      ["ผู้รับทั้งหมด", ...types, "แบบร่าง", "เผยแพร่"]
        .map(
          (l, j) =>
            "<div>" +
            l +
            "<strong>" +
            (j === 0
              ? visible.length
              : visible.filter((r) =>
                  j < 4
                    ? r.relation === relations[j - 1]
                    : r.draft.status === (j === 4 ? "draft" : "published"),
                ).length) +
            "</strong></div>",
        )
        .join("") +
      "</div><h3>แก้ไขล่าสุด</h3>" +
      visible
        .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated))
        .slice(0, 5)
        .map(
          (r) =>
            '<section data-id="' +
            r.id +
            '">' +
            esc(r.draft.displayName) +
            "　" +
            date(r.updated) +
            btn("edit", "เปิดจดหมาย") +
            "</section>",
        )
        .join("");
  }
  if (!i) {
    const inbox = rows
      .flatMap((r) =>
        (r.messages || []).map((m) => ({ ...m, name: r.draft.displayName })),
      )
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    panel.insertAdjacentHTML(
      "afterbegin",
      '<details class="inbox"><summary>ข้อความตอบกลับและหัวใจ · ' +
        inbox.length +
        "</summary>" +
        (inbox
          .map(
            (m, j) =>
              "<article><b>" +
              esc(m.name) +
              (m.heart ? ' <span class="love">♥</span>' : "") +
              "</b><time>" +
              date(m.at) +
              "</time><p>" +
              esc(m.text) +
              '</p><button type="button" data-photo="' +
              j +
              '">↓　บันทึกเป็นรูป</button></article>',
          )
          .join("") || "ยังไม่มีคำตอบ") +
        "</details>",
    );
    $(".inbox").onclick = async (e) => {
      const button = e.target.closest("[data-photo]");
      if (!button || button.disabled) return;
      button.disabled = true;
      try {
        const { previewReply } = await import("./reply-image.js");
        if (button.isConnected)
          await previewReply(inbox[Number(button.dataset.photo)]);
      } catch {
        say("สร้างภาพไม่สำเร็จ ลองอีกครั้งนะ");
      } finally {
        button.disabled = false;
      }
    };
  }
  if ([1, 3, 6].includes(i)) list(i === 6);
  if (i === 2) edit();
  if (i === 4) {
    panel.innerHTML = rows
      .map(
        (r) =>
          '<section data-id="' +
          r.id +
          '">' +
          esc(r.draft.displayName) +
          btn("edit", "จัดการภาพ") +
          '<div id="m' +
          r.id +
          '"></div></section>',
      )
      .join("");
    for (const a of assets) {
      const img = new Image();
      img.width = 110;
      $("#m" + a.owner)?.append(img);
      img.src = (await call("media", { id: a.owner, asset: a.id })).url;
    }
  }
  if (i === 5) {
    panel.innerHTML =
      names.map((n, j) => btn("demo" + j, esc(previewName(j, n)))).join("") +
      '<iframe src="/?preview"></iframe>';
    $("iframe").dataset.sample = "0";
  }
  if (i === 7)
    panel.innerHTML =
      input("sender", "ชื่อผู้ส่งเริ่มต้น", settings.sender || "คิน") +
      "<h3>คืนส่งดาว · เวลาเปิดเว็บไซต์</h3>" +
      select(
        "scheduled",
        "การเปิดเว็บไซต์",
        ["เปิดตลอดเวลา", "รอจนถึงเวลาที่ตั้งไว้"],
        settings.scheduled ? "on" : "off",
        ["off", "on"],
      ) +
      input(
        "opensAt",
        "เวลาเปิด (ประเทศไทย)",
        localTime(settings.opensAt) || year + "-01-01T00:00",
        "datetime-local",
      ) +
      "<p>ก่อนเวลาเปิด ผู้รับทุกลิงก์จะเห็นหน้านับถอยหลัง หลังจากนั้นอ่านย้อนหลังได้เสมอ ผู้ดูแลยังเข้าได้ตามปกติ</p>" +
      btn("settings", "บันทึก");
}
function sample(i) {
  return rows.find(
    (r) =>
      r.draft.status !== "archived" &&
      +r.draft.preset === i &&
      r.draft.scenes?.some((s) => s.text?.trim()),
  );
}
function previewName(i, n) {
  const row = sample(i);
  return (
    i + 1 + " · " + (row ? row.draft.displayName + " — " + row.draft.title : n)
  );
}
window.addEventListener("message", (e) => {
  const f = $("iframe[data-sample]");
  if (
    f &&
    e.origin === location.origin &&
    e.source === f.contentWindow &&
    e.data?.previewReady
  )
    demo(+f.dataset.sample);
});
function demo(i) {
  $("iframe").dataset.sample = String(i);
  document
    .querySelectorAll('[data-do^="demo"]')
    .forEach((b) => b.classList.toggle("active", b.dataset.do === "demo" + i));
  const row = sample(i);
  if (row) {
    const view = $("iframe");
    view.dataset.sample = String(i);
    view.contentWindow.postMessage(
      { letter: row.draft, index: 0 },
      location.origin,
    );
    return;
  }
  $("iframe").contentWindow.postMessage(
    {
      letter: {
        preset: i,
        storyMode: "cinematic",
        scenes: [{ text: "ยังจำวันที่เราเจอกันได้ไหม" }],
        displayName: "คุณ",
        endingMessage: "ปีหน้าไปด้วยกันนะ",
      },
    },
    location.origin,
  );
}
async function edit(r, copy = false) {
  version++;
  selected = 0;
  uid = copy ? null : r?.id;
  urls = {};
  draft = structuredClone(
    r?.draft || {
      displayName: "",
      relation: relations[0],
      aliases: ["", "", ""],
      theme: "arcade",
      preset: 0,
      storyMode: "cinematic",
      status: "draft",
      access: "name",
      sender: settings.sender || "คิน",
      scenes: [{ text: "" }],
    },
  );
  draft.relation ??= r?.relation;
  draft.preset ??= themes.indexOf(draft.theme) * 3;
  draft.scenes = draft.scenes.map((s, i) => ({
    ...s,
    text: s.text ?? draft.letter?.[i] ?? "",
  }));
  if (copy) {
    draft.displayName += " สำเนา";
    draft.aliases = ["", "", ""];
    draft.status = "draft";
    delete draft.cover;
    draft.scenes.forEach((s) => delete s.asset);
  }
  $("#work h2").textContent = "เขียนจดหมาย";
  $("#panel").innerHTML =
    '<div class="editor"><div id="fields"></div><div class="monitor">' +
    btn("size", "มือถือ / เดสก์ท็อป") +
    btn("play", "เล่นตั้งแต่ต้น") +
    btn("current", "ดูฉากนี้") +
    btn("ending", "ดูตอนจบ") +
    '<iframe src="/?preview"></iframe></div></div>';
  // The renderer announces readiness after its dynamic import.
  for (const a of assets.filter((x) => x.owner === uid))
    urls[a.id] = (await call("media", { id: uid, asset: a.id })).url;
  fields();
  preview();
}
window.addEventListener("message", (e) => {
  if (
    e.origin === location.origin &&
    e.source === $(".monitor iframe")?.contentWindow &&
    e.data?.previewReady
  )
    preview();
});
function preview(i = selected, end = false, mode, live = false) {
  if (!$("iframe") || !draft) return;
  $("iframe").contentWindow.postMessage(
    {
      letter: {
        ...draft,
        cover: urls[draft.cover],
        scenes: draft.scenes.map((s) => ({ ...s, src: urls[s.asset] })),
      },
      index: i,
      live,
      end,
      mode,
    },
    location.origin,
  );
}
function fields() {
  const d = draft,
    r = rows.find((x) => x.id === uid),
    pics = ["", ...Object.keys(urls)],
    picNames = pics.map((x, i) => (i ? "ภาพ " + i : "ไม่ใช้ภาพ"));
  $("#fields").innerHTML =
    '<div class="save">' +
    btn("save", "บันทึกแบบร่าง") +
    btn("publish", "เผยแพร่") +
    '<small id="saved">' +
    (d.status === "published" ? "เผยแพร่แล้ว" : "แบบร่าง") +
    "</small></div>" +
    input("title", "ชื่อจดหมาย", d.title) +
    input("displayName", "ชื่อบนซอง", d.displayName) +
    input("nickname", "ชื่อเล่น", d.nickname) +
    [0, 1, 2]
      .map((i) => input("alias" + i, "ชื่อค้นหา " + (i + 1), d.aliases[i]))
      .join("") +
    select("relation", "ความสัมพันธ์", types, d.relation, relations) +
    select("theme", "โลก", worlds, d.theme, themes) +
    select(
      "preset",
      "แอนิเมชัน",
      names,
      d.preset,
      names.map((_, i) => i),
    ) +
    select("storyMode", "วิธีอ่าน", ["คัตซีน", "จดหมายยาว"], d.storyMode, [
      "cinematic",
      "letter",
    ]) +
    input("sender", "จาก", d.sender) +
    '<h3>รูปภาพ</h3><label id="drop">ลากภาพมาที่นี่ หรือเลือกรูป<input type="file" accept="image/jpeg,image/png,image/webp" multiple id="files"></label><progress hidden></progress>' +
    Object.entries(urls)
      .map(
        ([id, src], i) =>
          '<div data-asset="' +
          id +
          '"><img width="84" src="' +
          esc(src) +
          '"> ' +
          (i + 1) +
          btn("crop", "ครอปจัตุรัส") +
          btn("rotate", "หมุน") +
          btn("replace", "แทนที่") +
          btn("removeMedia", "ลบภาพ") +
          "</div>",
      )
      .join("") +
    select("cover", "ปก", picNames, d.cover, pics) +
    "<h3>เนื้อหา</h3>" +
    d.scenes
      .map(
        (s, i) =>
          '<section data-index="' +
          i +
          '"><b draggable="true" style="cursor:grab">⋮⋮　' +
          (i + 1) +
          "</b>" +
          btn("up", "↑") +
          btn("down", "↓") +
          btn("duplicate", "สำเนา") +
          btn("remove", "ลบ") +
          input("title", "ชื่อฉาก", s.title) +
          '<textarea name="text" placeholder="ข้อความ">' +
          esc(s.text) +
          "</textarea>" +
          select("asset", "ภาพ", picNames, s.asset, pics) +
          input("caption", "คำบรรยาย", s.caption) +
          input("alt", "คำอธิบายภาพ", s.alt) +
          (d.storyMode === "letter"
            ? select("align", "จัดแนว", ["left", "center", "right"], s.align) +
              ["bold", "italic"]
                .map(
                  (a, j) =>
                    '<label><input type="checkbox" name="' +
                    a +
                    '" ' +
                    (s[a] ? "checked" : "") +
                    ">" +
                    ["ตัวหนา", "ตัวเอียง"][j] +
                    "</label>",
                )
                .join("")
            : select(
                "emotion",
                "อารมณ์",
                [
                  "hopeful",
                  "funny",
                  "nostalgic",
                  "romantic",
                  "emotional",
                  "grateful",
                  "finalWish",
                ],
                s.emotion,
              ) +
              select("preset", "แอนิเมชัน", ["ตามธีม", ...names], s.preset ?? "", [
                "",
                ...names.map((_, i) => i),
              ]) +
              select(
                "transition",
                "เปลี่ยนฉาก",
                [
                  "อัตโนมัติ",
                  "โฉบ",
                  "วิ่ง",
                  "ตัดแปะ",
                  "ลอย",
                  "กวาดแสง",
                  "บาน",
                  "โฟกัส",
                  "ประตู",
                  "เปิดกลาง",
                ],
                s.transition ?? "",
                ["", ...names.map((_, i) => i)],
              ) +
              input("duration", "เวลา (วินาที)", s.duration || 6, "number") +
              input("background", "สีแสง", s.background || "#100d29", "color") +
              input("next", "ข้อความปุ่ม", s.next) +
              '<label><input type="checkbox" name="auto" ' +
              (s.auto ? "checked" : "") +
              ">เล่นอัตโนมัติ</label>") +
          btn("insert", "+ แทรกถัดไป") +
          "</section>",
      )
      .join("") +
    '<label>ข้อความส่งท้าย<textarea name="endingMessage">' +
    esc(d.endingMessage) +
    "</textarea></label>" +
    select(
      "access",
      "การเข้าถึง",
      ["ลิงก์ + ชื่อ", "ลิงก์ + PIN", "ลิงก์ + ชื่อ + PIN", "ค้นด้วยชื่อจากหน้าแรก"],
      d.access,
      ["name", "pin", "both", "public"],
    ) +
    input("pin", "PIN ใหม่ 4–12 หลัก", "", "password") +
    input("starts", "เริ่มอ่าน (กรุงเทพฯ)", localTime(d.starts), "datetime-local") +
    input(
      "expires",
      "หมดอายุ (กรุงเทพฯ)",
      localTime(d.expires),
      "datetime-local",
    ) +
    input("cap", "จำกัดจำนวนครั้ง เว้นว่างเพื่อไม่จำกัด", d.cap, "number") +
    (r ? '<div data-id="' + uid + '">' + linkButtons(r) + "</div>" : "");
  document
    .querySelectorAll("#fields textarea[name=text]")
    .forEach((field, i) => {
      attachHighlights(field, d.scenes[i], "highlights", () => {
        selected = i;
        changed(true);
      });
    });
  attachHighlights($("[name=endingMessage]"), d, "endingHighlights", () =>
    changed(true, true),
  );
  const drop = $("#drop");
  drop.ondragover = (e) => e.preventDefault();
  drop.ondrop = (e) => {
    e.preventDefault();
    upload(e.dataTransfer.files);
  };
  $("#files").onchange = (e) => upload(e.target.files);
  let from;
  document.querySelectorAll("[data-index]").forEach((el) => {
    el.ondragstart = (e) => {
      if (e.target.matches("b")) from = +el.dataset.index;
    };
    el.ondragend = () => {
      from = null;
    };
    el.ondragover = (e) => e.preventDefault();
    el.ondrop = (e) => {
      e.preventDefault();
      if (from != null) move(from, +el.dataset.index);
    };
  });
}
function move(i, j) {
  if (j < 0 || j >= draft.scenes.length) return;
  draft.scenes.splice(j, 0, ...draft.scenes.splice(i, 1));
  selected = j;
  fields();
  changed();
}
function changed(live = false, end = false) {
  preview(selected, end, undefined, live);
  clearTimeout(saveTimer);
  if (
    draft.status === "draft" &&
    draft.displayName &&
    draft.aliases.some(Boolean)
  )
    saveTimer = setTimeout(() => save("draft"), 1300);
  else $("#saved").textContent = "มีการแก้ไข";
}
main.oninput = (e) => {
  if (!e.target.closest("#fields") || !e.target.name) return;
  const el = e.target,
    k = el.name,
    section = el.closest("[data-index]");
  let v = el.type === "checkbox" ? el.checked : el.value;
  if (el.type === "datetime-local" && v)
    v = new Date(v + ":00+07:00").toISOString();
  if (section) {
    selected = +section.dataset.index;
    draft.scenes[selected][k] = v;
    if (k === "preset" && !v) delete draft.scenes[selected].preset;
  } else if (k.startsWith("alias")) draft.aliases[+k.slice(-1)] = v;
  else if (k !== "pin") draft[k] = v;
  if (!section && ["theme", "relation", "storyMode"].includes(k)) {
    if (k === "relation") draft.theme = themes[relations.indexOf(v)];
    if (k !== "storyMode") draft.preset = themes.indexOf(draft.theme) * 3;
    fields();
  }
  changed(k === "text" || k === "endingMessage", k === "endingMessage");
};
function save(status) {
  clearTimeout(saveTimer);
  saveTimer = null;
  const rev = version,
    data = structuredClone({ ...draft, status }),
    pin = $("[name=pin]")?.value;
  const aliases = data.aliases.map(normalize).filter(Boolean);
  if (!normalize(data.displayName) || !aliases.length)
    throw Error("กรอกชื่อและชื่อค้นหาอย่างน้อยหนึ่งชื่อ");
  if (
    new Set(aliases).size !== aliases.length ||
    rows.some(
      (r) =>
        r.id !== uid &&
        r.draft.aliases.some((a) => aliases.includes(normalize(a))),
    )
  )
    throw Error("ชื่อค้นหาซ้ำ");
  $("#saved").textContent = "กำลังบันทึก…";
  const task = saving.then(async () => {
    if (rev !== version) return;
    const fresh = !uid,
      created = draft.status !== status;
    uid = (
      await call("save", {
        id: uid,
        data,
        pin,
        rev: rows.find((r) => r.id === uid)?.rev,
      })
    ).id;
    draft.status = status;
    await refresh();
    if (
      created ||
      status === "published" ||
      (data.status === "draft" && rows.find((r) => r.id === uid)?.active)
    )
      fields();
    else if (fresh && $("#fields")) {
      const row = rows.find((r) => r.id === uid);
      if (row)
        $("#fields").insertAdjacentHTML(
          "beforeend",
          '<div data-id="' + uid + '">' + linkButtons(row) + "</div>",
        );
    }
    $("#saved").textContent = "บันทึกสำเร็จ";
  });
  saving = task.catch(() => {
    if ($("#saved")) $("#saved").textContent = "บันทึกไม่สำเร็จ";
  });
  return task;
}
async function upload(files, replace, action) {
  if (!uid) await save("draft");
  const bar = $("progress");
  bar.hidden = false;
  bar.max = files.length;
  bar.value = 0;
  for (const file of files) {
    const img = await createImageBitmap(file);
    const cv = document.createElement("canvas"),
      scale = Math.min(1, 1500 / Math.max(img.width, img.height));
    const side = Math.min(img.width, img.height),
      rotate = action === "rotate",
      crop = action === "crop";
    cv.width = (crop ? side : rotate ? img.height : img.width) * scale;
    cv.height = (crop ? side : rotate ? img.width : img.height) * scale;
    const context = cv.getContext("2d");
    context.translate(cv.width / 2, cv.height / 2);
    if (rotate) context.rotate(Math.PI / 2);
    context.scale(scale, scale);
    context.drawImage(img, -img.width / 2, -img.height / 2);
    img.close();
    const { asset } = await call("upload", {
      id: uid,
      bytes: cv.toDataURL("image/webp", 0.84).split(",")[1],
    });
    urls[asset] = cv.toDataURL("image/webp", 0.84);
    bar.value++;
    if (replace) {
      for (const s of draft.scenes) if (s.asset === replace) s.asset = asset;
      if (draft.cover === replace) draft.cover = asset;
      changed();
    }
  }
  await refresh();
  fields();
  preview();
}
main.onclick = async (e) => {
  const op = e.target.closest("button")?.dataset.do;
  if (!op || op === "recover") return;
  if (op.startsWith("nav")) return route(+op.slice(3));
  if (op.startsWith("demo")) return demo(+op.slice(4));
  const id = e.target.closest("[data-id]")?.dataset.id,
    r = rows.find((x) => x.id === id);
  if (op === "settings") {
    const scheduled = $("[name=scheduled]").value === "on",
      value = $("[name=opensAt]").value;
    if (scheduled && !value) return say("เลือกเวลาเปิดเว็บไซต์ก่อน");
    const opensAt = value ? new Date(value + ":00+07:00").toISOString() : null;
    if (
      scheduled &&
      Date.parse(opensAt) > Date.now() &&
      !confirm("พักการเปิดจดหมายทุกลิงก์จนถึง " + date(opensAt) + " ใช่ไหม?")
    )
      return;
    await call(op, {
      settings: {
        ...settings,
        sender: $("[name=sender]").value,
        scheduled,
        opensAt,
      },
    });
    return say("บันทึกแล้ว");
  }
  if (op === "edit" || op === "copy") {
    clearTimeout(saveTimer);
    await saving;
    return edit(r, op === "copy");
  }
  if (op === "link") {
    await navigator.clipboard.writeText(url(r));
    return say("คัดลอกแล้ว");
  }
  if (op === "try") return edit(r);
  if (op === "qr") {
    const a = document.createElement("a");
    a.download = "midnight.png";
    a.href = await QRCode.toDataURL(url(r), { width: 640 });
    return a.click();
  }
  if (op === "share" || op === "message") {
    const text = prompt(
      "แก้ข้อความก่อนแชร์",
      "มีจดหมายฉบับหนึ่งกำลังเดินทางไปหาแกนะ 🌙\n" + url(r),
    );
    if (text)
      return op === "share" && navigator.share
        ? navigator.share({ text })
        : navigator.clipboard.writeText(text);
    return;
  }
  if (
    ["delete", "archive", "removeLink", "toggle", "createLink"].includes(op)
  ) {
    if (["delete", "removeLink"].includes(op) && !confirm("ยืนยันการลบ?")) return;
    if (op === "archive")
      await call("save", { id, data: { ...r.draft, status: "archived" } });
    else
      await call(op, {
        id,
        enabled: !r.enabled,
        cap: r.draft.cap,
        expires: r.draft.expires,
      });
    if ($("#fields")) {
      await refresh();
      fields();
    } else await route(page);
    return;
  }
  if (
    op === "save" &&
    draft.status === "published" &&
    !confirm("เปลี่ยนกลับเป็นแบบร่างและปิดการอ่านทันที?")
  )
    return;
  if (op === "save" || op === "publish")
    return save(op === "save" ? "draft" : "published");
  if (op === "size") return $("iframe").classList.toggle("wide");
  if (op === "play") return preview(0);
  if (op === "current") return preview(selected, false, "cinematic");
  if (op === "ending") return preview(0, true);
  if (["replace", "rotate", "crop"].includes(op)) {
    const asset = e.target.parentNode.dataset.asset;
    if (op === "replace") {
      const file = document.createElement("input");
      file.type = "file";
      file.accept = "image/jpeg,image/png,image/webp";
      file.onchange = () => upload(file.files, asset);
      file.click();
    } else await upload([await (await fetch(urls[asset])).blob()], asset, op);
    return;
  }
  if (op === "removeMedia") {
    const asset = e.target.parentNode.dataset.asset;
    if (!confirm("ลบภาพนี้?")) return;
    await call(op, { id: uid, asset });
    delete urls[asset];
    return fields();
  }
  const i = +e.target.closest("[data-index]").dataset.index;
  if (op === "up" || op === "down") return move(i, i + (op === "up" ? -1 : 1));
  if (op === "remove") {
    if (draft.scenes.length > 1) draft.scenes.splice(i, 1);
    selected = 0;
  } else {
    draft.scenes.splice(
      i + 1,
      0,
      op === "duplicate" ? structuredClone(draft.scenes[i]) : { text: "" },
    );
    selected = i + 1;
  }
  fields();
  changed();
};
if (token && location.search.includes("reset=1") && db) {
  main.innerHTML =
    '<form class="login">' +
    input("password", "รหัสผ่านใหม่ (อย่างน้อย 10 ตัว)", "", "password") +
    "<button>บันทึกรหัสผ่าน</button></form>";
  await new Promise((resolve) => {
    $("form").onsubmit = async (e) => {
      e.preventDefault();
      const { error } = await db.auth.updateUser({
        password: $("input").value,
      });
      if (error) say("ตรวจสอบรหัสผ่านใหม่");
      else resolve();
    };
  });
}
if (token)
  route(Math.max(0, routes.indexOf(location.pathname.split("/")[2])) % 8).catch(
    login,
  );
else login();
