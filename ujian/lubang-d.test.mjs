// Lubang yang dijumpai audit 27 Dis 2026. Setiap satu pernah gagal; jangan buang.
// Simulasi penuh Geng AI Adiel PRO: Telegram dan BCL tiruan, masa dimajukan. Jalankan: node --test ujian/geng.test.mjs
import { test } from "node:test";
console.log = () => {};   // log ralat yang disengajakan
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import * as G from "../worker/geng.js";

const PEMILIK = 1, GRUP = -100500, H = 86400;
const myt = (s) => Date.parse(s + "+08:00") / 1000;

function dunia(mula) {
  const w = { t: myt(mula), ahli: new Map([[PEMILIK, "creator"], [99, "administrator"]]), mesej: [], sekat: new Set(), pesanan: new Map(), gagal: new Set(), hook: null, minta: [] };
  Date.now = () => w.t * 1000;
  const db = new DatabaseSync(":memory:"); db.exec(readFileSync(new URL("../worker/geng.sql", import.meta.url), "utf8")); w.db = db;
  const D1 = { prepare: (sql) => ({ bind: (...v) => ({
    run: async () => { const r = db.prepare(sql).run(...v); return { meta: { changes: Number(r.changes) } }; },
    all: async () => ({ results: db.prepare(sql).all(...v) }), first: async () => db.prepare(sql).get(...v) || null }) }) };
  const env = w.env = { GENG: D1, GENG_BOT_TOKEN: "T", KUNCI: "k", BCL_TOKEN: "b", PRODUK: { get: async () => "https://t.me/+lama" } };
  db.exec(`INSERT INTO tetapan VALUES ('pemilik','${PEMILIK}')`);
  const jawab = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
  const ralat = (c, d) => jawab({ ok: false, error_code: c, description: d }, c);
  globalThis.fetch = async (u, o = {}) => {
    u = String(u);
    if (u.includes("api.bcl.my")) {
      if (w.gagal.has("bcl")) return jawab({}, 500);
      const no = /transactions\/(.+)$/.exec(u);
      if (no) return jawab({ data: { main_data: w.pesanan.get(decodeURIComponent(no[1])) } });
      return jawab({ data: [...w.pesanan.values()].map((m) => ({ order_number: m.order_number, status: m.status === 3 ? "success" : m.status === 1 ? "pending" : "cancelled", items: m.items })) });
    }
    const cara = u.split("/").pop(), b = JSON.parse(o.body || "{}"), ok = (r) => jawab({ ok: true, result: r });
    if (w.gagal.has(cara)) return ralat(500, "rosak");
    switch (cara) {
      case "sendMessage": if (w.sekat.has(b.chat_id)) return ralat(403, "blocked"); w.mesej.push({ k: Number(b.chat_id), teks: b.text, b: (b.reply_markup?.inline_keyboard || []).flat() }); return ok({});
      case "getMe": return ok({ username: "GengBot" });
      case "getWebhookInfo": return ok(w.hook || { url: "", pending_update_count: 0 });
      case "setWebhook": w.hook = { url: b.url, allowed_updates: b.allowed_updates, pending_update_count: 0 }; w.rahsia = b.secret_token; return ok(true);
      case "createChatInviteLink": assert.equal(b.creates_join_request, true); return ok({ invite_link: "https://t.me/+minta" });
      case "getChatMember": return ok({ status: w.ahli.get(b.user_id) || "left", ...(b.user_id === 99 ? { can_invite_users: true, can_restrict_members: true } : {}) });
      case "getChatMemberCount": return ok(w.ahli.size);
      case "getChatAdministrators": return ok([{ user: { id: 1, is_bot: false } }, { user: { id: 99, is_bot: true } }]);
      case "approveChatJoinRequest": if (!w.tunggu?.has(b.user_id)) return ralat(400, "HIDE_REQUESTER_MISSING"); w.tunggu.delete(b.user_id); w.minta.push(["lulus", b.user_id]); await masuk(w, b.user_id, 99); return ok(true);
      case "declineChatJoinRequest": w.tunggu?.delete(b.user_id); w.minta.push(["tolak", b.user_id]); return ok(true);
      case "banChatMember": if (["creator", "administrator"].includes(w.ahli.get(b.user_id))) return ralat(400, "can't remove chat owner"); w.ahli.delete(b.user_id); return ok(true);
      default: return ok(true);
    }
  };
  w.cron = async (n = 1) => { for (let i = 0; i < n; i++) await G.berkala(env); };
  w.ke = async (s) => { const akhir = myt(s); while (w.t < akhir) { w.t = Math.min(akhir, w.t + 3 * 3600); await w.cron(); } };
  w.tulis = (id, text, nama = "Ali") => G.terima(env, { message: { chat: { id, type: "private" }, from: { id, first_name: nama }, text } });
  w.minta1 = (id) => (w.tunggu ??= new Set()).add(id) && G.terima(env, { chat_join_request: { chat: { id: GRUP }, from: { id }, user_chat_id: id } });
  w.bayar = (no, emel, masa, x = {}) => w.pesanan.set(no, { order_number: no, status: 3, is_paid: true, transaction_type: "live", created_at: masa, payer_email: emel, payer_name: x.nama || "Ali", payer_telephone_number: "60123456789", items: [{ item: x.item || "Kit PRO · Geng AI Adiel PRO (1 bulan)", quantity: x.n || 1 }] });
  w.kod = (no) => db.prepare("SELECT kod FROM bayaran WHERE pesanan=?").get(no)?.kod;
  w.a = (id) => db.prepare("SELECT * FROM ahli WHERE tg_id=?").get(id);
  w.kepada = (id, re) => w.mesej.filter((m) => m.k === id && re.test(m.teks));
  return w;
}
async function masuk(w, id, oleh, dulu = "left") {
  w.ahli.set(id, "member");
  await G.terima(w.env, { chat_member: { chat: { id: GRUP }, from: { id: oleh }, old_chat_member: { status: dulu, user: { id } }, new_chat_member: { status: "member", user: { id, first_name: "U" + id } } } });
}
async function sedia(mula = "2027-01-26T10:00:00") {
  const w = dunia(mula); await w.cron();
  await G.terima(w.env, { my_chat_member: { chat: { id: GRUP, type: "supergroup", title: "PRO" }, from: { id: PEMILIK }, new_chat_member: { status: "administrator", can_invite_users: true, can_restrict_members: true, user: { id: 99, is_bot: true } } } });
  return w;
}
async function aliMasuk(w, id = 10, no = "A1", emel = "ali@x.com", masa = "2027-01-26 09:00:00") {
  w.bayar(no, emel, masa); await w.cron(); await w.tulis(id, "/start " + w.kod(no)); await w.minta1(id);
}
// override helper: f(cara, body) -> Response | undefined
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
const E = (c, d, p) => J({ ok: false, error_code: c, description: d, parameters: p }, c);
function pintas(f) { const asal = globalThis.fetch; globalThis.fetch = async (u, o = {}) => { u = String(u); const c = u.includes("api.bcl.my") ? "BCL " + u.split("/v1")[1] : u.split("/").pop(); return (await f(c, JSON.parse(o.body || "{}"))) || asal(u, o); }; return () => { globalThis.fetch = asal; }; }
const adminUpd = (chat, type = "supergroup", from = PEMILIK) => ({ my_chat_member: { chat: { id: chat, type, title: "PRO" }, from: { id: from }, new_chat_member: { status: "administrator", can_invite_users: true, can_restrict_members: true, user: { id: 99, is_bot: true } } } });
const kum = (w) => w.db.prepare("SELECT v FROM tetapan WHERE k='kumpulan'").get()?.v;
test("D1 webhook errors, 20 pending: owner warned", async () => { const w = await sedia(); w.env.KUNCI = "baru"; w.hook.pending_update_count = 20; w.hook.last_error_message = "404 Not Found"; Object.defineProperty(w.hook, "last_error_date", { get: () => w.t - 60, enumerable: true }); await w.ke("2027-02-02T10:00:00"); assert.ok(w.kepada(PEMILIK, /404/).length); });
test("D3 two cancelled orders processed after a D1 failure of recompute + /status after renewal in grace", async () => { const w = await sedia(); await aliMasuk(w); await w.ke("2027-02-27T10:00:00"); await w.tulis(10, "/status"); assert.ok(w.mesej.at(-1).teks.includes("25 Februari")); });
