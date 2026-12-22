import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { seal, unseal } from "../server/office-box.js";
const mac = (s) =>
  createHmac("sha256", process.env.MIDNIGHT_ADMIN_KEY)
    .update("archive-two-v1:" + s)
    .digest("hex");
const targets = [
  ["27bfbb8a4ae0760cb67d7b144a035111497113bc095452bc6e14ff1484a0ba8f"],
  [
    "3756d170001ff6666cad2747317332b8410dc4eb724fd3f35199ffb8b7c282b0",
    "d86fcef5233b298dae11cf1b8a3172ee95fedb7513d69e2b703f999fbdc5127e",
    "1bf65b14cfb0fd0b71f4e5fba30a4aa991c5b95cb7d01febb73b7624bda9858e",
    "8ed134a1e3f062ffe8bf5f4b66e6175fe3da09613a0c02ebe0e2b0814b8f096a",
  ],
];
export default async function archive(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const { time, signature } = req.body || {};
    if (
      req.method !== "POST" ||
      !Number.isSafeInteger(time) ||
      Math.abs(Date.now() - time) > 90000 ||
      !/^\w{64}$/.test(signature) ||
      !timingSafeEqual(Buffer.from(signature), Buffer.from(mac("run:" + time)))
    )
      return res.status(403).end();
    const db = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    );
    const table = () => db.from("midnight_office");
    async function load() {
      const { data, error } = await table()
        .select("box,revision")
        .eq("id", 1)
        .single();
      if (error) throw Error();
      return { s: unseal(data.box), rev: data.revision };
    }
    const { s, rev } = await load();
    function selected(state) {
      return targets.map((group) =>
        state.rows.flatMap((row) =>
          (row.messages || [])
            .filter(
              (m) =>
                m.heart === true &&
                group.includes(
                  mac(
                    JSON.stringify([
                      row.draft.displayName,
                      m.at.slice(0, 19),
                      m.text,
                    ]),
                  ),
                ),
            )
            .map((m) => ({ row, m })),
        ),
      );
    }
    const hits = selected(s);
    if (!s.testReplyBackup) {
      if (!hits.every((h) => h.length === 1))
        return res.status(409).json({ matches: hits.map((h) => h.length) });
      const backup = hits.map(([{ row, m }]) => ({ id: row.id, message: m }));
      s.testReplyBackup = seal(backup);
      for (const [{ row, m }] of hits)
        row.messages = row.messages.filter((x) => x !== m);
      const result = await table()
        .update({ box: seal(s), revision: rev + 1 })
        .eq("id", 1)
        .eq("revision", rev)
        .select("revision");
      if (result.error || !result.data.length) return res.status(412).end();
    }
    const { s: after } = await load();
    const saved = unseal(after.testReplyBackup);
    const ok =
      saved.length === 2 &&
      selected(after).every((a) => !a.length) &&
      saved.every(({ id, message }, i) => {
        const r = after.rows.find((x) => x.id === id);
        return (
          targets[i].includes(
            mac(
              JSON.stringify([
                r.draft.displayName,
                message.at.slice(0, 19),
                message.text,
              ]),
            ),
          ) && !r.messages.some((x) => x.nonce === message.nonce)
        );
      });
    return res
      .status(ok ? 200 : 500)
      .json({
        verified: ok,
        backup: saved.length,
        otherFieldsUnchanged: JSON.stringify(s) === JSON.stringify(after),
      });
  } catch {
    return res.status(500).end();
  }
}
