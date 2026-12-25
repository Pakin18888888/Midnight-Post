import { gate, feedback, ticket, validateSettings } from "./season.js";
import {
  randomUUID,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { normalize } from "./lookup.js";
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
  if (
    ["open", "status", "reply", "finish"].includes(op) &&
    gate(state.settings).opensAt
  )
    return [{ waiting: true }];
  if (op === "tryName") {
    return [
      {
        found: rows
          .filter((r) =>
            r.draft.aliases.map(normalize).includes(normalize(b.name)),
          )
          .map((r) => r.id),
      },
    ];
  }
  if (op === "reply" || op === "finish") {
    const r = rows.find((x) => x.id === String(b.ticket).split(".")[0]);
    check(
      r?.active &&
        !(Date.parse(r.expires) <= Date.now()) &&
        (r.draft.access === "public" || (r.enabled && r.token)),
      403,
    );
    const messages = feedback(
      op === "finish" ? { ticket: b.ticket, heart: true } : b,
      r.id,
      r.accessRev ?? r.rev,
      r.draft.access === "public" ? "" : r.token,
      r.messages,
    );
    check(messages, 403);
    if (op === "finish") {
      r.finished = true;
      return [{ ok: true }, true];
    }
    r.messages = messages;
    return [{ ok: true }, true];
  }
  const bucket = db.storage.from("midnight-images");
  async function media(owner, asset) {
    if (!asset || !assets.some((a) => a.id === asset && a.owner === owner))
      return "";
    const { data } = await bucket.createSignedUrl(
      asset + (assets.find((a) => a.id === asset)?.audio ? ".mp3" : ".webp"),
      1800,
    );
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
    if (!token && !r) return [{}];
    if (
      !r?.active ||
      Date.parse(r.expires) <= Date.now() ||
      (r.cap && r.reads >= +r.cap)
    )
      return [{ closed: true }];
    const d = r.draft;
    if (Date.parse(d.starts) > Date.now()) return [{ starts: d.starts }];
    if (op === "status") return [{ access: d.access }];
    const privateName = token && d.access === "name" &&
      d.allowPrivateDisplayName === true && key === normalize(d.displayName);
    if (d.access !== "pin" && (!key || !(matches(d) || privateName))) return [{}];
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
    {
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
          replyTicket: ticket(
            r.id,
            r.accessRev ?? r.rev,
            d.access === "public" ? "" : token,
            b.requestId,
          ),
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
          music: await media(r.id, d.track),
          volume: d.volume,
          offset: d.offset,
        },
      },
      true,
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
    for (const a of [d.track, d.cover, ...d.scenes.map((s) => s.asset)].filter(
      Boolean,
    ))
      check(assets.some((x) => x.owner === r.id && x.id === a));
    if (b.pin) {
      check(/^\d{4,12}$/.test(b.pin));
      const salt = random();
      r.pinHash = salt + "." + scryptSync(b.pin, salt, 32).toString("hex");
    }
    if (d.track)
      check(
        Number.isFinite(+(d.volume ?? 0.6)) &&
          +(d.volume ?? 0.6) >= 0 &&
          +(d.volume ?? 0.6) <= 1 &&
          Number.isFinite(+(d.offset ?? 0)) &&
          +(d.offset ?? 0) >= 0 &&
          assets.some((a) => a.audio && a.id === d.track && a.owner === r.id),
      );
    const active = d.status === "published";
    check(!active || !["pin", "both"].includes(d.access) || r.pinHash);
    r.accessRev ??= r.rev ?? 0;
    if (r.draft) {
      const old = r.draft;
      if (
        r.active !== active ||
        old.access !== d.access ||
        b.pin ||
        old.starts !== d.starts ||
        old.expires !== d.expires ||
        JSON.stringify(old.aliases) !== JSON.stringify(d.aliases)
      )
        r.accessRev++;
      if (JSON.stringify(old) !== JSON.stringify(d))
        r.history = [
          { at: r.updated || new Date().toISOString(), draft: old },
          ...(r.history || []),
        ];
    }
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
  if (op === "restoreDeleted") {
    const idx = state.trash?.findIndex((x) => x.row.id === id);
    check(idx >= 0 && !r);
    const item = state.trash.splice(idx, 1)[0];
    check(
      !rows.some((other) =>
        other.draft.aliases
          .map(normalize)
          .filter(Boolean)
          .some((a) => item.row.draft.aliases.map(normalize).includes(a)),
      ),
      409,
    );
    item.row.draft.status = "draft";
    item.row.active = false;
    item.row.enabled = false;
    item.row.accessRev = (item.row.accessRev ?? item.row.rev ?? 0) + 1;
    rows.unshift(item.row);
    assets.push(...item.assets);
    return [{}, true];
  }
  check(r);
  if (["createLink", "toggle", "removeLink"].includes(op))
    r.accessRev = (r.accessRev ?? r.rev ?? 0) + 1;
  if (op === "createLink") {
    link(r, b);
    return [{ token: r.token }, true];
  }
  if (op === "toggle") r.enabled = !!b.enabled;
  else if (op === "removeLink") {
    r.token = null;
    r.enabled = false;
  } else if (op === "delete") {
    state.trash ??= [];
    state.trash.push({
      row: r,
      assets: assets.filter((a) => a.owner === id),
      at: new Date().toISOString(),
    });
    rows.splice(rows.indexOf(r), 1);
    state.assets = assets.filter((a) => a.owner !== id);
    return [{}, true, []];
  } else if (op === "media") return [{ url: await media(id, b.asset) }];
  else if (op === "music") {
    const input = Buffer.from(b.bytes, "base64");
    check(input.length <= 3000000 && input.length > 100);
    const { parseBuffer } = await import("music-metadata");
    const meta = await parseBuffer(
      input,
      { mimeType: "audio/mpeg" },
      { skipCovers: true, duration: true },
    ).catch(() => null);
    check(meta?.format.codec?.includes("Layer 3") && meta.format.duration > 0);
    const asset = randomUUID();
    await ensureBucket(db);
    check(
      !(
        await bucket.upload(asset + ".mp3", input, {
          contentType: "audio/mpeg",
        })
      ).error,
    );
    assets.push({ id: asset, owner: id, audio: true });
    return [{ asset }, true];
  } else if (op === "upload") {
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
    await ensureBucket(db);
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
    check(!JSON.stringify(r.draft).includes(b.asset), 409);
    assets[i].hidden = true;
    return [{}, true];
  } else check(false);
  return [{}, true];
}

async function ensureBucket(db) {
  const n = "midnight-images";
  const { data } = await db.storage.getBucket(n);
  if (!data)
    check(
      !(
        await db.storage.createBucket(n, {
          public: false,
          allowedMimeTypes: ["image/webp", "audio/mpeg"],
        })
      ).error,
    );
  else {
    check(!data.public);
    if (
      data.allowed_mime_types &&
      !data.allowed_mime_types.includes("audio/mpeg")
    )
      check(
        !(
          await db.storage.updateBucket(n, {
            public: false,
            allowedMimeTypes: [...data.allowed_mime_types, "audio/mpeg"],
            fileSizeLimit: data.file_size_limit || undefined,
          })
        ).error,
      );
  }
}
