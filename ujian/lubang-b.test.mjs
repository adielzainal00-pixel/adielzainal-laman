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
async function sedia(mula = "2026-12-29T10:00:00") {
  const w = dunia(mula); await w.cron();
  await G.terima(w.env, { my_chat_member: { chat: { id: GRUP, type: "supergroup", title: "PRO" }, from: { id: PEMILIK }, new_chat_member: { status: "administrator", can_invite_users: true, can_restrict_members: true, user: { id: 99, is_bot: true } } } });
  return w;
}
async function aliMasuk(w, id = 10, no = "A1", emel = "ali@x.com", masa = "2026-12-29 09:00:00") {
  w.bayar(no, emel, masa); await w.cron(); await w.tulis(id, "/start " + w.kod(no)); await w.minta1(id);
}
// override helper: f(cara, body) -> Response | undefined
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
const E = (c, d, p) => J({ ok: false, error_code: c, description: d, parameters: p }, c);
function pintas(f) { const asal = globalThis.fetch; globalThis.fetch = async (u, o = {}) => { u = String(u); const c = u.includes("api.bcl.my") ? "BCL " + u.split("/v1")[1] : u.split("/").pop(); return (await f(c, JSON.parse(o.body || "{}"))) || asal(u, o); }; return () => { globalThis.fetch = asal; }; }
const adminUpd = (chat, type = "supergroup", from = PEMILIK) => ({ my_chat_member: { chat: { id: chat, type, title: "PRO" }, from: { id: from }, new_chat_member: { status: "administrator", can_invite_users: true, can_restrict_members: true, user: { id: 99, is_bot: true } } } });
const kum = (w) => w.db.prepare("SELECT v FROM tetapan WHERE k='kumpulan'").get()?.v;
const d1gagal = (w, re, kali = 1) => { const p = w.env.GENG.prepare; w.env.GENG.prepare = (s) => { if (kali > 0 && re.test(s)) { kali--; throw new Error("D1_ERROR transient"); } return p(s); }; };
// Telegram that remembers "kicked"
function kicked(w, gagalUnban) { const k = w.kick = new Set(); let g = gagalUnban; pintas((c, b) => {
  if (c === "banChatMember" && !["creator", "administrator"].includes(w.ahli.get(b.user_id))) { w.ahli.delete(b.user_id); if (!b.until_date) k.add(b.user_id); return J({ ok: true, result: true }); }
  if (c === "unbanChatMember") { if (g-- > 0) { setTimeout; w.sembuh = b.user_id; return E(429, "Too Many"); } k.delete(b.user_id); return J({ ok: true, result: true }); }
  if (c === "getChatMember" && k.has(b.user_id)) return J({ ok: true, result: { status: "kicked" } }); }); }

test("B1 unban fails once (429): ex-member can come back after paying", async () => {
  const w = await sedia(); await aliMasuk(w); kicked(w, 1); await w.ke("2027-02-05T10:00:00"); assert.ok(!w.ahli.has(10));
  w.bayar("A2", "ali@x.com", "2027-02-05 11:00:00"); await w.ke("2027-02-06T10:00:00"); await w.tulis(10, "/start " + w.kod("A2")); await w.cron(5);
  assert.ok(!w.kick.has(10), "still banned by the bot after paying; owner alerts: " + w.kepada(PEMILIK, /Tak dapat keluarkan/).length);
});
test("B2 D1 error between bind and recompute in padanBayaran: renewed member stays", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-01-22T10:00:00"); w.bayar("A2", "ali@x.com", "2027-01-22 11:00:00"); await w.ke("2027-01-24T22:00:00");
  d1gagal(w, /SELECT \* FROM bayaran WHERE tg_id/); await w.ke("2027-02-05T10:00:00"); assert.ok(w.ahli.has(10), "paid, bound=" + w.db.prepare("SELECT tg_id FROM bayaran WHERE pesanan='A2'").get().tg_id + ", removed");
});
test("B3 D1 error between batal and recompute: refunded member leaves", async () => {
  const w = await sedia(); await aliMasuk(w); Object.assign(w.pesanan.get("A1"), { status: 4, is_paid: false }); d1gagal(w, /SELECT \* FROM bayaran WHERE tg_id/); await w.ke("2027-01-10T10:00:00"); assert.ok(!w.ahli.has(10));
});
test("B4 join request made while bot not ready, then pays + START: gets approved", async () => {
  const w = dunia("2026-12-29T10:00:00"); await w.cron(); await w.minta1(10); await G.terima(w.env, adminUpd(GRUP)); w.bayar("A1", "ali@x.com", "2026-12-29 09:00:00"); await w.cron(); await w.tulis(10, "/start " + w.kod("A1")); await w.cron(5);
  assert.ok(w.ahli.has(10), "request pending forever");
});
test("B5 removed member paid again, taps old group link before START: not told 'tamat'", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-02-05T10:00:00"); w.bayar("A2", "ali@x.com", "2027-02-05 11:00:00"); await w.ke("2027-02-05T13:00:00"); await w.minta1(10); assert.deepEqual(w.minta.at(-1), ["lulus", 10]);
});
test("B6 5 unregistrable PRO orders freeze removals", async () => {
  const w = await sedia(); await aliMasuk(w); for (let i = 0; i < 5; i++) { w.bayar("T" + i, "t@x.com", "2026-12-29 09:00:00"); w.pesanan.get("T" + i).transaction_type = "test"; }
  await w.ke("2027-02-20T10:00:00"); assert.ok(!w.ahli.has(10), "still inside 3 weeks after expiry; owner alerts: " + w.kepada(PEMILIK, /⚠️/).length);
});
test("B6b one PRO order whose detail returns 404 does not freeze removals", async () => {
  const w = await sedia(); await aliMasuk(w); w.bayar("T1", "t@x.com", "2026-12-29 09:00:00"); pintas((c) => c === "BCL /transactions/T1" ? J({}, 404) : undefined);
  await w.ke("2027-02-20T10:00:00"); assert.ok(!w.ahli.has(10), "still inside; alerts " + w.kepada(PEMILIK, /segerakBCL/).length);
});
test("B8 cancelled order older than latest 100", async () => {
  const w = await sedia(); await aliMasuk(w); Object.assign(w.pesanan.get("A1"), { status: 4, is_paid: false }); pintas((c) => c.startsWith("BCL /transactions?") ? J({ data: [] }) : undefined); await w.ke("2027-01-10T10:00:00"); assert.ok(!w.ahli.has(10));
});
test("B9 pending order paid 7 days later: days start at payment", async () => {
  const w = await sedia(); w.bayar("P1", "p@x.com", "2026-12-29 09:00:00"); Object.assign(w.pesanan.get("P1"), { status: 1, is_paid: false }); await w.ke("2027-01-05T10:00:00"); Object.assign(w.pesanan.get("P1"), { status: 3, is_paid: true, updated_at: "2027-01-05 10:00:00" }); await w.cron(); await w.tulis(10, "/start " + w.kod("P1"));
  assert.equal(G.tarikh(w.a(10).tamat), "4 Februari 2027");
});
test("B10 getChatMember 400 'chat not found' (wrong or old id) must not mark expired member as gone", async () => {
  const w = await sedia(); await aliMasuk(w); let rosak = true; pintas((c, b) => rosak && b.chat_id === GRUP && /ChatMember/.test(c) ? E(400, "chat not found") : undefined); await w.ke("2027-02-01T10:00:00"); rosak = false; await w.ke("2027-03-20T10:00:00");
  assert.ok(!w.ahli.has(10), "inside forever; dalam=" + w.a(10).dalam);
});
test("B11 KUNCI rotated / webhook answers 404: owner warned or webhook re-set", async () => {
  const w = await sedia(); w.env.KUNCI = "baru"; w.hook.pending_update_count = 20; w.hook.last_error_date = w.t; w.hook.last_error_message = "Wrong response from the webhook: 404 Not Found"; const lama = w.rahsia; await w.ke("2027-01-05T10:00:00");
  assert.ok(w.rahsia !== lama || w.kepada(PEMILIK, /404|tersangkut/).length);
});
test("B12 /ahli with 60 members, Telegram 4096 limit", async () => {
  const w = await sedia(); pintas((c, b) => c === "sendMessage" && b.text.length > 4096 ? E(400, "message is too long") : undefined);
  for (let i = 0; i < 70; i++) { const id = 200 + i; await G.daftar(w.env, "M" + i, { emel: id + "@x.com", nama: "x", dibayar: w.t, hari: 30 }); await w.tulis(id, "/start " + w.kod("M" + i), "Muhammad Hafizuddin bin Abdul Rahman"); }
  const n = w.kepada(PEMILIK, /Ahli PRO aktif/).length; await w.tulis(PEMILIK, "/ahli"); assert.equal(w.kepada(PEMILIK, /Ahli PRO aktif: 70/).length, n + 1, "replies: " + (w.kepada(PEMILIK, /Ahli PRO aktif/).length - n));
});
test("B13 kit page date for an early renewal equals the real date", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-01-10T10:00:00"); const g = await G.untukPembeli(w.env, "A2", { nama: "Ali", emel: "ali@x.com", geng: { dibayar: myt("2027-01-10T09:00:00"), hari: 30, tel: "" } }); const papar = g.tamat;
  await w.tulis(10, "/start " + w.kod("A2")); assert.equal(papar, G.tarikh(w.a(10).tamat));
});
test("B16 leave processed before join (parallel webhook): START gives a link again", async () => {
  const w = await sedia(); await aliMasuk(w); w.ahli.delete(10); await G.terima(w.env, { chat_member: { chat: { id: GRUP }, from: { id: 10 }, old_chat_member: { status: "member", user: { id: 10 } }, new_chat_member: { status: "left", user: { id: 10 } } } });
  await G.terima(w.env, { chat_member: { date: 1, chat: { id: GRUP }, from: { id: 99 }, old_chat_member: { status: "left", user: { id: 10 } }, new_chat_member: { status: "member", user: { id: 10 } } } });
  await w.tulis(10, "/start " + w.kod("A1")); assert.ok(w.mesej.at(-1).b.some((b) => /Masuk group/.test(b.text)));
});
test("B17 link revoked by hand: cached dead link is replaced", async () => {
  const w = await sedia(); let n = 0; pintas((c) => { if (c === "createChatInviteLink") { n++; } }); await G.terima(w.env, { my_chat_member: { ...adminUpd(GRUP).my_chat_member, new_chat_member: { status: "left", user: { id: 99, is_bot: true } } } }); await G.terima(w.env, adminUpd(GRUP)); await w.ke("2027-01-05T10:00:00"); assert.ok(n > 0);
});
test("B18 stranger pays with someone else's e-mail: takes that person's next payment", async () => {
  const w = await sedia(); await aliMasuk(w, 666, "X1", "mangsa@x.com"); await w.ke("2027-01-25T06:00:00"); w.bayar("V1", "mangsa@x.com", "2027-01-25 08:00:00", { nama: "Mangsa" }); await w.ke("2027-01-25T12:00:00"); await w.tulis(11, "/start " + w.kod("V1")); assert.equal(w.kepada(11, /sudah digunakan/).length, 0);
});
test("B19 Telegram ids gone 12 months after expiry", async () => {
  const w = await sedia(); await aliMasuk(w, 987654); w.sekat.add(987654); await w.ke("2027-02-05T10:00:00"); w.t = myt("2028-03-01T10:00:00"); await w.cron(2); assert.equal(w.db.prepare("SELECT COUNT(*) n FROM ahli").get().n, 0); assert.equal(w.db.prepare("SELECT COUNT(*) n FROM tetapan WHERE k LIKE '%987654%'").get().n, 0);
});
test("B20 two overlapping cron runs: one reminder", async () => {
  const w = await sedia(); await aliMasuk(w); w.t = myt("2027-01-25T10:00:00"); await Promise.all([G.berkala(w.env), G.berkala(w.env)]); assert.equal(w.kepada(10, /lagi 3 hari/).length, 1);
});
test("B21 START crash after bind, retry: still gets link", async () => {
  const w = await sedia(); w.bayar("A1", "a@x.com", "2026-12-29 09:00:00"); await w.cron(); d1gagal(w, /SELECT \* FROM bayaran WHERE tg_id/); await w.tulis(10, "/start " + w.kod("A1")).catch(() => {}); await w.tulis(10, "/start " + w.kod("A1")); assert.ok(w.mesej.at(-1).b.some((b) => /Masuk group/.test(b.text)));
});
test("B22 429 while telling removed member: they are told later", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-01-30T20:00:00"); pintas((c, b) => c === "sendMessage" && b.chat_id === 10 && w.t < myt("2027-01-31T12:00:00") ? E(429, "Too Many") : undefined); await w.ke("2027-02-05T10:00:00"); assert.ok(!w.ahli.has(10)); assert.equal(w.kepada(10, /telah keluar/).length, 1);
});
