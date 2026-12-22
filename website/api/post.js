import { year } from "../config.js";
import { gate } from "../server/season.js";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { seal, unseal } from "../server/office-box.js";
import { office, check } from "../server/office.js";
const redirectTo = "https://midnight-post-ebon.vercel.app/admin/login";
const hash = (s) => createHash("sha256").update(s).digest("hex");
const client = () =>
  createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const send = (value, status = 200) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(value));
  };
  try {
    check(
      req.method === "POST" &&
        req.headers["content-type"]?.startsWith("application/json"),
    );
    const b = req.body,
      { op } = b,
      auth = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const db = client(),
      table = () => db.from("midnight_office");
    const read = async () => {
      const { data, error } = await table()
        .select("revision,box")
        .eq("id", 1)
        .single();
      check(!error, 503);
      const state = unseal(data.box);
      state.settings = {
        scheduled: true,
        opensAt: new Date(year + "-01-01T00:00:00+07:00").toISOString(),
        ...state.settings,
      };
      return [state, data.revision];
    };
    const write = async (s, v) => {
      const { data, error } = await table()
        .update({ revision: v + 1, box: seal(s) })
        .eq("id", 1)
        .eq("revision", v)
        .select("revision");
      check(!error, 503);
      return !!data.length;
    };
    if (op === "gate") return send(gate((await read())[0].settings));
    if (op === "config") {
      await read();
      return send({ proxy: true, local: false });
    }
    const pub = ["reply", "open", "status", "recover", "login"].includes(op);
    if (pub) {
      const ip =
        req.headers["x-vercel-forwarded-for"] ||
        req.socket?.remoteAddress ||
        "unknown";
      const { data, error } = await db.rpc("midnight_hit", {
        ipkey: hash(op + ":" + ip),
      });
      check(!error && data > 0, 503);
      check(
        data <= { reply: 25, status: 90, open: 20, login: 10, recover: 4 }[op],
        429,
      );
    } else check(auth, 401);
    let [s, v] = await read();
    const owner = (u) =>
      u?.email_confirmed_at &&
      u.email.toLowerCase() === s.owner &&
      (!s.uid || s.uid === u.id);
    if (op === "recover") {
      if (
        b.email?.trim().toLowerCase() === s.owner &&
        !(Date.now() - s.mailAt < 120000)
      ) {
        s.mailAt = Date.now();
        check(await write(s, v), 409);
        const { data, error } = await db.auth.admin.listUsers({
          perPage: 1000,
        });
        check(!error, 503);
        const user = data.users.find((u) => u.email?.toLowerCase() === s.owner);
        const response = user
          ? await db.auth.resetPasswordForEmail(s.owner, { redirectTo })
          : await db.auth.admin.inviteUserByEmail(s.owner, { redirectTo });
        check(!response.error, 502);
      }
      return send({});
    }
    if (op === "login") {
      check(
        b.email?.trim().toLowerCase() === s.owner &&
          typeof b.password === "string",
        401,
      );
      const { data } = await client().auth.signInWithPassword({
        email: s.owner,
        password: b.password,
      });
      check(owner(data.user), 401);
      return send({ token: data.session.access_token });
    }
    if (!pub) {
      const { data } = await db.auth.getUser(auth);
      check(owner(data.user), 403);
      const tag = hash(auth);
      check(!s.blocked?.[tag], 401);
      if (!s.uid) {
        s.uid = data.user.id;
        check(await write(s, v), 412);
        v++;
      }
      if (op === "logout") {
        s.blocked = Object.fromEntries(
          Object.entries(s.blocked || {}).filter(
            ([, until]) => until > Date.now(),
          ),
        );
        s.blocked[tag] = Date.now() + 86400000;
        check(await write(s, v), 412);
        await db.auth.admin.signOut(auth, "local");
        return send({});
      }
      if (op === "password") {
        check(typeof b.password === "string" && b.password.length >= 10);
        const { error } = await db.auth.admin.updateUserById(data.user.id, {
          password: b.password,
        });
        check(!error);
        return send({});
      }
    }
    for (let i = 0; i < 4; i++) {
      const [result, dirty, remove] = await office(s, b, db);
      if (!dirty || (await write(s, v))) {
        if (remove?.length)
          await db.storage.from("midnight-images").remove(remove);
        return send(result);
      }
      check(["open", "reply"].includes(op), 412);
      [s, v] = await read();
    }
    send({}, 503);
  } catch (e) {
    send({}, e.statusCode || 500);
  }
}
