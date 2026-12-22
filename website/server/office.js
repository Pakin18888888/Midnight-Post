import { gate, feedback, ticket, validateSettings } from "./season.js";
import {
  randomUUID,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { normalize, present, indexOfLetters } from "./lookup.js";
import demo from "./demo.js";
const examples = indexOfLetters(demo);
const random = () => randomBytes(32).toString("base64url");
export function check(ok, status = 400) {
  if (!ok) throw Object.assign(Error(), { statusCode: status });
}
function link(r, b) {
  Object.assign(r, {
    token: random(),
    enabled: true,
    created: new Date().toISOString(),
    expires: b.expires || null,
    cap: b.cap || null,
    reads: 0,
    first_read: null,
    last_read: null,
  });
}
export async function office(state, b, db) {
  const { rows, assets } = state,
    { id, op } = b;
  if (["open", "status", "reply"].includes(op) && gate(state.settings).opensAt)
    return [{ waiting: true }];
  if (op === "reply") {
    const r = rows.find((x) => x.id === String(b.ticket).split(".")[0]);
    check(
      r?.active &&
        !(Date.parse(r.expires) <= Date.now()) &&
        (r.draft.access === "public" || (r.enabled && r.token)),
      403,
    );
    const messages = feedback(
      b,
      r.id,
      r.rev,
      r.draft.access === "public" ? "" : r.token,
      r.messages,
    );
    check(messages, 403);
    r.messages = messages;
    return [{ ok: true }, true];
  }
  const bucket = db.storage.from("midnight-images");
  async function media(owner, asset) {
    if (!asset || !assets.some((a) => a.id === asset && a.owner === owner))
      return "";
    const { data } = await bucket.createSignedUrl(asset + ".webp", 1800);
    return data?.signedUrl || "";
  }
  if (op === "open" || op === "status") {
    const { token = "", name = "" } = b;
    check(
      typeof token === "string" &&
        typeof name === "string" &&
        name.length <= 120,
    );
    const key = normalize(name),
      matches = (d) => d.aliases.map(normalize).includes(key);
    const r = token
      ? rows.find((r) => r.token === token && r.enabled)
      : rows.find((r) => r.draft.access === "public" && matches(r.draft));
    if (!token && !r) {
      const d = present(examples.get(key));
      if (d)
        d.scenes = d.scenes.map((s, i) => ({
          ...s,
          text: s.text ?? d.letter[s.index ?? i],
        }));
      return [{ letter: d }];
    }
    if (
      !r?.active ||
      Date.parse(r.expires) <= Date.now() ||
      (r.cap && r.reads >= +r.cap)
    )
      return [{ closed: true }];
    const d = r.draft;
    if (Date.parse(d.starts) > Date.now()) return [{ starts: d.starts }];
    if (op === "status") return [{ access: d.access }];
    if (d.access !== "pin" && (!key || !matches(d))) return [{}];
    if (["both", "pin"].includes(d.access)) {
      const [salt, h] = r.pinHash.split(".");
      if (
        !timingSafeEqual(
          scryptSync(String(b.pin || "").slice(0, 20), salt, 32),
          Buffer.from(h, "hex"),
        )
      )
        return [{}];
    }
    if (token) {
      r.reads = Number(r.reads || 0) + 1;
      r.last_read = new Date().toISOString();
      r.first_read ||= r.last_read;
    }
    const {
      displayName,
      theme,
      storyMode,
      preset,
      animationPreset,
      endingMessage,
      endingHighlights,
      sender,
    } = d;
    const scenes = await Promise.all(
      d.scenes.map(async (s, i) => ({
        ...s,
        text: s.text ?? d.letter?.[s.index ?? i] ?? "",
        src: await media(r.id, s.asset),
      })),
    );
    return [
      {
        letter: {
          replyTicket: ticket(r.id, r.rev, d.access === "public" ? "" : token),
          displayName,
          theme,
          storyMode,
          preset,
          animationPreset,
          endingMessage,
          endingHighlights,
          sender,
          scenes,
          cover: await media(r.id, d.cover),
        },
      },
      !!token,
    ];
  }
  if (op === "list")
    return [
      {
        rows: rows.map(({ pinHash, ...r }) => r),
        assets,
        settings: state.settings,
      },
    ];
  if (op === "settings") {
    check(validateSettings(b.settings));
    state.settings = b.settings;
    return [{}, true];
  }
  let r = rows.find((r) => r.id === id);
  if (op === "save") {
    const d = b.data,
      aliases = d.aliases.map(normalize).filter(Boolean);
    check(
      aliases.length &&
        aliases.length <= 3 &&
        new Set(aliases).size === aliases.length &&
        d.displayName &&
        d.scenes.length &&
        ["name", "pin", "public", "both"].includes(d.access),
    );
    check(
      !rows.some(
        (o) =>
          o !== r &&
          o.draft.aliases.some((a) => aliases.includes(normalize(a))),
      ),
      409,
    );
    check(!id || r);
    if (!r) {
      r = { id: randomUUID(), rev: 0 };
      rows.unshift(r);
    }
    if (b.rev != null) check(r.rev === b.rev, 412);
    check(!d.cap || (Number.isInteger(+d.cap) && +d.cap > 0));
    for (const a of [d.cover, ...d.scenes.map((s) => s.asset)].filter(Boolean))
      check(assets.some((x) => x.owner === r.id && x.id === a));
    if (b.pin) {
      check(/^\d{4,12}$/.test(b.pin));
      const salt = random();
      r.pinHash = salt + "." + scryptSync(b.pin, salt, 32).toString("hex");
    }
    const active = d.status === "published";
    check(!active || !["pin", "both"].includes(d.access) || r.pinHash);
    Object.assign(r, {
      draft: d,
      relation: d.relation,
      active,
      updated: new Date().toISOString(),
      expires: d.expires || null,
      cap: d.cap || null,
      rev: (r.rev || 0) + 1,
    });
    if (active && d.access !== "public" && !r.token) link(r, d);
    return [{ id: r.id }, true];
  }
  check(r);
  if (op === "createLink") {
    link(r, b);
    return [{ token: r.token }, true];
  }
  if (op === "toggle") r.enabled = !!b.enabled;
  else if (op === "removeLink") {
    r.token = null;
    r.enabled = false;
  } else if (op === "delete") {
    rows.splice(rows.indexOf(r), 1);
    state.assets = assets.filter((a) => a.owner !== id);
    return [
      {},
      true,
      assets.filter((a) => a.owner === id).map((a) => a.id + ".webp"),
    ];
  } else if (op === "media") return [{ url: await media(id, b.asset) }];
  else if (op === "upload") {
    const input = Buffer.from(b.bytes, "base64");
    check(input.length <= 3000000);
    const image = (await import("sharp")).default(input, {
      limitInputPixels: 20000000,
    });
    check(["jpeg", "png", "webp"].includes((await image.metadata()).format));
    const bytes = await image
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp()
      .toBuffer();
    const asset = randomUUID();
    const info = await db.storage.getBucket("midnight-images");
    if (!info.data)
      check(
        !(
          await db.storage.createBucket("midnight-images", {
            public: false,
            allowedMimeTypes: ["image/webp"],
          })
        ).error,
      );
    else check(!info.data.public);
    check(
      !(
        await bucket.upload(asset + ".webp", bytes, {
          contentType: "image/webp",
        })
      ).error,
    );
    assets.push({ id: asset, owner: id });
    return [{ asset }, true];
  } else if (op === "removeMedia") {
    const i = assets.findIndex((a) => a.owner === id && a.id === b.asset);
    check(i >= 0);
    assets.splice(i, 1);
    return [{}, true, [b.asset + ".webp"]];
  } else check(false);
  return [{}, true];
}
