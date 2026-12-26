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

test("L1b Adiel is warned that no group is guarded", async () => {
  const w = dunia("2026-12-29T10:00:00"); await w.ke("2027-01-05T10:00:00"); assert.ok(w.kepada(PEMILIK, /group/i).filter((m) => /admin|jaga|tiada/i.test(m.teks)).length > 0);
});
test("L1c toggling one admin right fixes it with no code", async () => {
  const w = dunia("2026-12-29T10:00:00"); await w.cron(); await G.terima(w.env, adminUpd(GRUP)); assert.equal(kum(w), String(GRUP));
});
test("L2 while no group: cancelled + expired orders must not get the raw link", async () => {
  const w = dunia("2026-12-29T10:00:00"); await w.cron(); w.bayar("A1", "ali@x.com", "2026-12-29 09:00:00"); await w.cron();
  w.db.exec("UPDATE bayaran SET batal=1");
  const g = await G.untukPembeli(w.env, "A1", { nama: "Ali", emel: "ali@x.com", geng: { dibayar: w.t, hari: 30, tel: "" } });
  assert.notEqual(g.pautan, "https://t.me/+lama");
});
test("L3 promoted by someone not recorded as owner: bot leaves AND tells Adiel", async () => {
  const w = dunia("2026-12-29T10:00:00"); await w.cron(); let keluar = 0; pintas((c) => { if (c === "leaveChat") keluar++; }); await G.terima(w.env, adminUpd(GRUP, "supergroup", 1087968824));
  assert.equal(keluar, 1); assert.ok(w.kepada(PEMILIK, /./).length > 0, "bot left silently");
});
test("L4 backlog with basic group then migration", async () => {
  const w = dunia("2026-12-29T10:00:00"); await w.cron(); const LAMA = -500; const keluar = [];
  pintas((c, b) => { if (b.chat_id === LAMA) return E(400, "group chat was upgraded to a supergroup chat", { migrate_to_chat_id: GRUP }); if (c === "leaveChat") keluar.push(b.chat_id); });
  for (let i = 0; i < 2; i++) await G.terima(w.env, adminUpd(LAMA, "group")).catch(() => {});
  await G.terima(w.env, adminUpd(GRUP)); await w.cron(); assert.equal(kum(w), String(GRUP)); assert.deepEqual(keluar, []); assert.ok(w.db.prepare("SELECT v FROM tetapan WHERE k='pautan'").get().v);
});
test("L4b basic group error without migrate id: bot must not leave the real group", async () => {
  const w = dunia("2026-12-29T10:00:00"); await w.cron(); const LAMA = -500; const keluar = [];
  pintas((c, b) => { if (b.chat_id === LAMA) return E(400, "chat not found"); if (c === "leaveChat") keluar.push(b.chat_id); });
  for (let i = 0; i < 2; i++) await G.terima(w.env, adminUpd(LAMA, "group")).catch(() => {});
  await G.terima(w.env, adminUpd(GRUP)); assert.ok(!keluar.includes(GRUP), "left the real PRO group");
});
test("A1 refund after re-purchase: member is removed", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-02-10T09:00:00"); assert.ok(!w.ahli.has(10));
  w.bayar("A2", "ali@x.com", "2027-02-10 10:00:00"); w.t += 7200; await w.cron(); await w.tulis(10, "/start " + w.kod("A2")); await w.minta1(10); assert.ok(w.ahli.has(10));
  await w.tulis(PEMILIK, "/batal A2"); await w.ke("2027-06-01T10:00:00"); assert.ok(!w.ahli.has(10), "refunded, still inside 4 months later");
});
test("A2 owner taps the customer link the bot sent him", async () => {
  const w = await sedia(); w.bayar("A1", "a@x.com", "2026-12-29 09:00:00"); w.bayar("B1", "b@x.com", "2026-12-29 09:00:00"); await w.ke("2026-12-31T10:00:00");
  for (const m of w.kepada(PEMILIK, /belum masuk group/)) await w.tulis(PEMILIK, "/start " + /start=(\w+)/.exec(m.teks)[1]);
  await w.tulis(20, "/start " + w.kod("A1")); assert.equal(w.kepada(20, /sudah digunakan/).length, 0, "customer refused");
});
test("A2b ... and /pindah A1 hands B's payment to A", async () => {
  const w = await sedia(); w.bayar("A1", "a@x.com", "2026-12-29 09:00:00"); w.bayar("B1", "b@x.com", "2026-12-29 09:00:00"); await w.cron();
  for (const n of ["A1", "B1"]) await w.tulis(PEMILIK, "/start " + w.kod(n));
  await w.tulis(PEMILIK, "/pindah A1"); await w.tulis(20, "/start " + w.kod("A1")); await w.tulis(21, "/start " + w.kod("B1"));
  assert.equal(w.kepada(21, /sudah digunakan/).length, 0, "B refused; A tamat=" + G.tarikh(w.a(20).tamat));
});
for (const [n, f] of [["same day twice", (w) => w.bayar("A2", "ali@x.com", "2026-12-29 15:00:00")], ["60-day pass, renewed day 10", (w) => { w.pesanan.get("A1").items[0].quantity = 2; w.bayar("A2", "ali@x.com", "2027-01-08 10:00:00"); }], ["two early renewals", (w) => { w.bayar("A2", "ali@x.com", "2027-01-03 10:00:00"); w.bayar("A3", "ali@x.com", "2027-01-08 10:00:00"); }]])
  test("A3 paid early without START: " + n, async () => {
    const w = await sedia(); w.bayar("A1", "ali@x.com", "2026-12-29 09:00:00"); f(w); if (n === "same day twice") await w.ke("2026-12-29T16:00:00"); else w.t = myt("2027-01-08T12:00:00"); await w.cron(); await w.tulis(10, "/start " + w.kod("A1")); await w.minta1(10);
    let akhir = 0; for (const d of w.db.prepare("SELECT * FROM bayaran").all()) akhir += d.hari;
    await w.ke(new Date((myt("2026-12-29T09:00:00") + (akhir - 5) * H + 8 * 3600) * 1000).toISOString().slice(0, 19)); assert.ok(w.ahli.has(10), `removed; paid ${akhir} days; owner told: ${w.kepada(PEMILIK, /A2|A3/).length}`);
  });
test("A4 friend with same e-mail: friend's pass not eaten", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-01-20T10:00:00"); w.bayar("F1", "ali@x.com", "2027-01-20 11:00:00", { nama: "Siti" }); await w.ke("2027-01-26T10:00:00");
  await w.tulis(30, "/start " + w.kod("F1"), "Siti"); assert.equal(w.kepada(30, /sudah digunakan/).length, 0, "friend refused; owner told " + w.kepada(PEMILIK, /F1/).length);
});
test("A5 order cancelled then paid again", async () => {
  const w = await sedia(); await aliMasuk(w); const p = w.pesanan.get("A1"); Object.assign(p, { status: 4, is_paid: false }); w.t += 600; await w.cron(); Object.assign(p, { status: 3, is_paid: true }); w.t += 600; await w.cron(3);
  await w.tulis(10, "/start " + w.kod("A1")); await w.minta1(10); assert.ok(w.ahli.has(10), "paid but locked out");
});
