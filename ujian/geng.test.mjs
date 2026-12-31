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
    all: async () => ({ results: db.prepare(sql).all(...v) }), first: async () => db.prepare(sql).get(...v) || null }) }),
    batch: async (l) => { db.exec("BEGIN"); try { const r = []; for (const s of l) r.push(await s.run()); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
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

test("masa BCL dibaca sebagai waktu Malaysia", () => {
  assert.equal(G.masaBCL("2027-01-26 09:00:00"), myt("2027-01-26T09:00:00")); assert.equal(G.masaBCL("x"), 0);
  assert.equal(G.tarikh(G.kiraTamat([{ dibayar: myt("2027-01-26T09:00:00"), hari: 30 }])), "25 Februari 2027");
});
test("simulasi Ali: bayar, masuk, peringatan 22 Feb, akhir 25 Feb, keluar selepas tangguh", async () => {
  const w = await sedia(); await aliMasuk(w);
  assert.equal(w.a(10).dalam, 1); assert.deepEqual(w.minta, [["lulus", 10]]);
  await w.ke("2027-02-22T08:00:00"); assert.equal(w.kepada(10, /lagi 3 hari/).length, 0);
  await w.ke("2027-02-22T20:00:00"); assert.equal(w.kepada(10, /25 Februari 2027, lagi 3 hari/).length, 1);
  await w.ke("2027-02-25T20:00:00"); assert.equal(w.kepada(10, /tamat pada 25 Februari/).length, 2);
  await w.ke("2027-02-27T22:00:00"); assert.ok(w.ahli.has(10), "tangguh masih berjalan");
  await w.ke("2027-02-28T09:00:00"); assert.ok(!w.ahli.has(10)); assert.equal(w.kepada(10, /telah keluar dari group PRO/).length, 1);
  await w.ke("2027-03-10T09:00:00"); assert.equal(w.kepada(10, /tamat|keluar/).length, 3, "tiada mesej berulang");
  await w.minta1(10); assert.deepEqual(w.minta.at(-1), ["tolak", 10]);
  w.bayar("A2", "ali@x.com", "2027-03-10 10:00:00"); w.t += 7200; await w.cron(); await w.tulis(10, "/start " + w.kod("A2")); await w.minta1(10);
  assert.ok(w.ahli.has(10)); assert.equal(G.tarikh(w.a(10).tamat), "9 April 2027");
});
test("sambung awal: baki hari tidak hilang, tiada peringatan lama", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-02-07T10:00:00");
  w.bayar("A2", "ali@x.com", "2027-02-07 11:00:00"); await w.ke("2027-02-07T14:00:00"); await w.tulis(10, "/start " + w.kod("A2"));
  assert.equal(G.tarikh(w.a(10).tamat), "27 Mac 2027"); await w.ke("2027-03-01T10:00:00"); assert.equal(w.kepada(10, /lagi \d hari/).length, 0); assert.ok(w.ahli.has(10));
});
test("bayar semula tapi lupa START: tetap disambung, tidak dikeluarkan", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-02-23T10:00:00"); w.bayar("A2", "ali@x.com", "2027-02-23 11:00:00");
  await w.ke("2027-03-05T10:00:00"); assert.ok(w.ahli.has(10)); assert.equal(G.tarikh(w.a(10).tamat), "27 Mac 2027"); assert.equal(w.kepada(10, /bayaran anda diterima/).length, 1);
});
test("bayar dalam 2 hari tangguh disambung dari tarikh tamat lama", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-02-27T10:00:00"); w.bayar("A2", "ali@x.com", "2027-02-27 11:00:00"); await w.ke("2027-03-02T10:00:00");
  assert.ok(w.ahli.has(10)); assert.equal(G.tarikh(w.a(10).tamat), "27 Mac 2027");
});
test("kongsi link: pas kedua ditolak, group tidak terbuka, link lama dibuang", async () => {
  const w = await sedia(); await aliMasuk(w);
  await w.tulis(11, "/start " + w.kod("A1"), "Abu"); assert.equal(w.kepada(11, /sudah digunakan/).length, 1);
  await w.minta1(11); assert.deepEqual(w.minta.at(-1), ["tolak", 11]);
  await masuk(w, 12, 12); assert.ok(!w.ahli.has(12), "masuk ikut link lama terus dikeluarkan"); assert.equal(w.kepada(PEMILIK, /tanpa pas/).length, 1);
});
test("dua akaun tekan serentak: hanya satu dapat", async () => {
  const w = await sedia(); w.bayar("A1", "a@x.com", "2027-01-26 09:00:00"); await w.cron(); const k = w.kod("A1");
  await Promise.all([w.tulis(20, "/start " + k), w.tulis(21, "/start " + k)]); assert.equal([20, 21].filter((i) => w.a(i)?.tamat > 0).length, 1);
});
test("mesej berulang dari Telegram tidak menambah hari", async () => {
  const w = await sedia(); await aliMasuk(w); const t = w.a(10).tamat; for (let i = 0; i < 4; i++) await w.tulis(10, "/start " + w.kod("A1")); await w.cron(3); assert.equal(w.a(10).tamat, t);
});
test("kod palsu, kosong dan orang luar", async () => {
  const w = await sedia(); for (const s of ["/start " + "a".repeat(32), "/start ' OR 1=1", "hai", "/start", "/ahli", "/pas X 30", "/batal A1"]) await w.tulis(30, s);
  assert.equal(w.kepada(30, /belum jumpa pas/).length, 7); assert.equal(w.db.prepare("SELECT COUNT(*) n FROM bayaran").get().n, 0);
});
test("pesanan dibatalkan di BCL: pas ditutup dan ahli keluar", async () => {
  const w = await sedia(); await aliMasuk(w); Object.assign(w.pesanan.get("A1"), { status: 4, is_paid: false }); w.t += 600; await w.cron();
  assert.ok(!w.ahli.has(10)); assert.equal(w.kepada(PEMILIK, /dibatalkan di BCL/).length, 1); await w.cron(5); assert.equal(w.kepada(10, /telah ditutup/).length, 1);
});
test("belum bayar, ujian dan kit lain tidak dapat pas", async () => {
  const w = await sedia(); w.bayar("P1", "p@x.com", "2027-01-26 09:00:00"); Object.assign(w.pesanan.get("P1"), { status: 1, is_paid: false });
  w.bayar("P2", "p@x.com", "2027-01-26 09:00:00"); w.pesanan.get("P2").transaction_type = "test"; w.bayar("P3", "p@x.com", "2027-01-26 09:00:00", { item: "Kit BIJAK" }); await w.cron();
  assert.equal(w.db.prepare("SELECT COUNT(*) n FROM bayaran").get().n, 0);
  Object.assign(w.pesanan.get("P1"), { status: 3, is_paid: true }); await w.cron(); assert.ok(w.kod("P1"));
});
test("kuantiti 2 = 60 hari; PRO bersama kit RM10", () => {
  assert.equal(G.dariBCL({ items: [{ item: "Kit PRO · Geng AI Adiel PRO (1 bulan)", quantity: 2 }], created_at: "2027-01-26 09:00:00" }).hari, 60);
  assert.equal(G.dariBCL({ items: [{ item: "Kit BIJAK" }, { item: "Kit PRO · Geng AI Adiel PRO (1 bulan)" }] }).hari, 30); assert.equal(G.dariBCL({ items: [{ item: "Kit REPO" }] }), null);
});
test("cron terhenti 6 hari: ahli tetap diberi peringatan dan 24 jam", async () => {
  const w = await sedia(); await aliMasuk(w); w.t = myt("2027-03-03T10:00:00"); await w.cron(); assert.ok(w.ahli.has(10)); assert.equal(w.kepada(10, /Dalam 2 hari lagi anda keluar/).length, 1);
  w.t += 20 * 3600; await w.cron(); assert.ok(w.ahli.has(10)); w.t += 5 * 3600; await w.cron(); assert.ok(!w.ahli.has(10));
});
test("tiada mesej antara 9 malam dan 9 pagi", async () => {
  const w = await sedia(); await aliMasuk(w); w.t = myt("2027-02-23T02:00:00"); await w.cron(); assert.equal(w.kepada(10, /lagi/).length, 0);
});
test("ahli sekat bot: Adiel diberitahu, dan tetap keluar bila tamat", async () => {
  const w = await sedia(); await aliMasuk(w); w.sekat.add(10); await w.ke("2027-02-28T12:00:00"); assert.ok(w.kepada(PEMILIK, /sekat bot/).length >= 1); assert.ok(!w.ahli.has(10));
});
test("dah bayar tapi tak masuk: Adiel dapat link WhatsApp sekali sahaja", async () => {
  const w = await sedia(); w.bayar("A1", "a@x.com", "2027-01-26 09:00:00"); await w.ke("2027-01-31T10:00:00"); const m = w.kepada(PEMILIK, /belum masuk group/); assert.equal(m.length, 1); assert.match(m[0].teks, /wa\.me\/60123456789/);
});
test("START selepas tempoh habis: tiada akses, tiada mesej mengarut", async () => {
  const w = await sedia(); w.bayar("A1", "a@x.com", "2027-01-26 09:00:00"); await w.ke("2027-03-29T10:00:00"); await w.tulis(10, "/start " + w.kod("A1")); await w.ke("2027-04-02T10:00:00"); assert.equal(w.mesej.filter((m) => m.k === 10).length, 1);
});
test("/pas untuk klien pakej, dan Adiel tambah orang sendiri", async () => {
  const w = await sedia(); await w.tulis(PEMILIK, "/pas Ruzana 30"); const k = /start=([a-f0-9]{32})/.exec(w.mesej.at(-1).teks)[1]; await w.tulis(40, "/start " + k); await w.minta1(40); assert.equal(w.a(40).dalam, 1);
  await masuk(w, 41, PEMILIK); assert.ok(w.ahli.has(41)); assert.ok(w.a(41).tamat > w.t);
});
test("/pindah: semua bayaran ikut ke akaun baru, akaun lama keluar", async () => {
  const w = await sedia(); await aliMasuk(w); w.bayar("A2", "ali@x.com", "2027-01-27 11:00:00"); w.t += 2 * H; await w.cron(); await w.tulis(10, "/start " + w.kod("A2")); const t = w.a(10).tamat;
  await w.tulis(PEMILIK, "/pindah A1"); assert.ok(!w.ahli.has(10)); await w.tulis(50, "/start " + w.kod("A1")); await w.minta1(50); assert.ok(w.ahli.has(50)); assert.equal(w.a(50).tamat, t);
});
test("Adiel uji sendiri: berjaya dan tidak pernah dikeluarkan", async () => {
  const w = await sedia(); w.bayar("T1", "adiel@x.com", "2027-01-26 09:00:00"); await w.cron(); await w.tulis(PEMILIK, "/start " + w.kod("T1")); assert.equal(w.kepada(PEMILIK, /Ujian berjaya/).length, 1);
  await w.ke("2027-03-05T10:00:00"); assert.equal(w.ahli.get(PEMILIK), "creator"); assert.equal(w.kepada(PEMILIK, /Tak dapat keluarkan/).length, 0);
});
test("bot ditambah oleh orang lain atau ke group lain: keluar, group PRO tidak bertukar", async () => {
  const w = await sedia(); for (const dari of [77, PEMILIK]) await G.terima(w.env, { my_chat_member: { chat: { id: -999, type: "group", title: "X" }, from: { id: dari }, new_chat_member: { status: "administrator", can_invite_users: true, can_restrict_members: true, user: { id: 99 } } } });
  assert.equal(w.db.prepare("SELECT v FROM tetapan WHERE k='kumpulan'").get().v, String(GRUP));
});
test("orang tanpa pas yang terselit dikesan oleh audit harian", async () => {
  const w = await sedia(); w.ahli.set(66, "member"); w.t = myt("2027-01-27T11:00:00"); await w.cron(3); assert.equal(w.kepada(PEMILIK, /tiada dalam rekod/).length, 1);
});
test("BCL rosak: tiada siapa dikeluarkan sampai BCL pulih", async () => {
  const w = await sedia(); await aliMasuk(w); w.gagal.add("bcl"); await w.ke("2027-02-28T12:00:00"); assert.ok(w.ahli.has(10)); assert.ok(w.kepada(PEMILIK, /segerakBCL/).length >= 1); w.gagal.clear(); await w.cron(); assert.ok(!w.ahli.has(10));
});
test("webhook: rahsia salah ditolak", async () => {
  const w = await sedia(), r = (s) => G.hook(new Request("https://x/api/geng/bot", { method: "POST", headers: { "X-Telegram-Bot-Api-Secret-Token": s }, body: "{}" }), w.env); assert.equal((await r("salah")).status, 404); assert.equal((await r("")).status, 404); assert.equal((await r(w.rahsia)).status, 200);
});
test("halaman kit: baru, aktif, tamat; tanpa bot guna link lama", async () => {
  const w = await sedia(), rek = { nama: "Ali", emel: "ali@x.com", geng: { dibayar: myt("2027-01-26T09:00:00"), hari: 30, tel: "" } };
  let g = await G.untukPembeli(w.env, "A1", rek); assert.equal(g.pas, "baru"); assert.match(g.pautan, /^https:\/\/t\.me\/GengBot\?start=[a-f0-9]{32}$/); await w.tulis(10, "/start " + w.kod("A1"));
  g = await G.untukPembeli(w.env, "A1", rek); assert.equal(g.pas, "aktif"); w.t = myt("2027-03-29T10:00:00"); g = await G.untukPembeli(w.env, "A1", rek); assert.equal(g.pas, "tamat");
  assert.equal((await G.untukPembeli({ ...w.env, GENG_BOT_TOKEN: "" }, "A1", rek)).pautan, "https://t.me/+lama");
});
test("40 ahli tamat serentak: semua keluar, dan setiap larian di bawah had Cloudflare", async () => {
  const w = await sedia(); for (let i = 0; i < 40; i++) { const id = 200 + i; await G.daftar(w.env, "M" + i, { emel: id + "@x.com", nama: "U" + id, dibayar: w.t, hari: 30 }); await w.tulis(id, "/start " + w.kod("M" + i)); await w.minta1(id); }
  let d = 0, f = 0, maks = [0, 0]; const pr = w.env.GENG.prepare, ft = globalThis.fetch;
  w.env.GENG.prepare = (s) => { d++; return pr(s); }; globalThis.fetch = (...a) => { f++; return ft(...a); };
  for (w.t = myt("2027-02-22T09:00:00"); w.t < myt("2027-03-01T12:00:00"); w.t += 600) { d = f = 0; await w.cron(); maks = [Math.max(maks[0], d), Math.max(maks[1], f)]; }
  assert.equal([...w.ahli.keys()].filter((i) => i >= 200).length, 0); assert.equal(w.mesej.filter((m) => m.k >= 200 && /lagi 3 hari/.test(m.teks)).length, 40); assert.ok(maks[0] <= 50 && maks[1] <= 50, "query, fetch: " + maks);
});
test("40 ahli tamat serentak: semua keluar, dan setiap larian di bawah had Cloudflare", async () => {
  const w = await sedia(); for (let i = 0; i < 40; i++) { const id = 200 + i; await G.daftar(w.env, "M" + i, { emel: id + "@x.com", nama: "U" + id, dibayar: w.t, hari: 30 }); await w.minta1(id); await w.tulis(id, "/start " + w.kod("M" + i)); await w.minta1(id); }
  let d = 0, f = 0, maks = [0, 0]; const pr = w.env.GENG.prepare, ft = globalThis.fetch;
  w.env.GENG.prepare = (s) => { d++; return pr(s); }; globalThis.fetch = (...a) => { f++; return ft(...a); };
  for (w.t = myt("2027-02-22T09:00:00"); w.t < myt("2027-03-01T12:00:00"); w.t += 600) { d = f = 0; await w.cron(); maks = [Math.max(maks[0], d), Math.max(maks[1], f)]; }
  assert.equal([...w.ahli.keys()].filter((i) => i >= 200).length, 0); assert.equal(w.mesej.filter((m) => m.k >= 200 && /lagi 3 hari/.test(m.teks)).length, 40); assert.ok(maks[0] <= 50 && maks[1] <= 50, "query, fetch: " + maks);
});
test("/jaga: Adiel pulihkan bot yang tak kenal group; orang lain tak boleh; tak curi group lain", async () => {
  const w = dunia("2027-01-26T10:00:00"); await w.cron(); const k = () => w.db.prepare("SELECT v FROM tetapan WHERE k='kumpulan'").get()?.v;
  assert.equal(w.kepada(PEMILIK, /belum kenal group/).length, 1); const asal = globalThis.fetch;
  globalThis.fetch = async (u, o) => String(u).endsWith("/getChatMember") ? new Response(JSON.stringify({ ok: true, result: { status: "administrator", can_invite_users: true, can_restrict_members: true, user: { id: 99 } } })) : asal(u, o);
  const kata = (id, dari) => G.terima(w.env, { message: { chat: { id, type: "supergroup", title: "PRO" }, from: { id: dari }, text: "/jaga" } });
  await kata(-7, 55); assert.equal(k(), undefined); await kata(GRUP, PEMILIK); assert.equal(k(), String(GRUP)); await kata(-7, PEMILIK); assert.equal(k(), String(GRUP));
});
test("/hadiah memberi link kepada Adiel sahaja", async () => {
  const w = await sedia(); await w.tulis(PEMILIK, "/hadiah"); await w.tulis(30, "/hadiah"); assert.equal(w.kepada(PEMILIK, /hadiah-mula\?g=[a-f0-9]{16}/).length, 1); assert.equal(w.kepada(30, /hadiah-mula/).length, 0);
});
test("lebih 3 pesanan nampak batal serentak: tiada pas ditutup", async () => {
  const w = await sedia(); for (let i = 0; i < 4; i++) await aliMasuk(w, 60 + i, "Z" + i, i + "@z.com"); for (const m of w.pesanan.values()) m.status = 9; w.t += 600; await w.cron(2); assert.equal(w.kepada(PEMILIK, /dibatalkan serentak/).length, 1); assert.ok([60, 61, 62, 63].every((i) => w.ahli.has(i)));
});

// ---------- keputusan 27 Dis 2026: bayar sebelum 8 Januari dikira dari 8 Januari ----------
const tamatNya = (...b) => G.kiraTamat(b.map(([s, hari = 30, batal = 0]) => ({ dibayar: myt(s), hari, batal })));
test("bayar sebelum 8 Januari: 30 hari dikira dari 8 Januari", () => {
  for (const s of ["2026-12-29T20:31:00", "2027-01-07T23:59:00", "2027-01-08T00:00:00", "2027-01-08T21:00:00"]) assert.equal(G.tarikh(tamatNya([s])), "7 Februari 2027", s);
  assert.equal(G.tarikh(tamatNya(["2027-01-10T09:00:00"])), "9 Februari 2027");
  assert.equal(G.tarikh(tamatNya(["2026-12-29T09:00:00"], ["2026-12-30T09:00:00"])), "9 Mac 2027", "dua kali bayar awal = 60 hari");
  assert.equal(G.tarikh(tamatNya(["2026-12-29T09:00:00", 60])), "9 Mac 2027");
  assert.equal(tamatNya(["2026-12-29T09:00:00", 30, 1]), 0);
  assert.equal(G.tarikh(tamatNya(["2026-12-29T09:00:00", 30, 1], ["2027-01-02T09:00:00"])), "7 Februari 2027");
});
test("pembeli 29 Dis: terus masuk, tiada peringatan Januari, masih ahli pada kelas 5 Feb", async () => {
  const w = await sedia("2026-12-29T20:40:00"); await aliMasuk(w, 10, "A1", "ali@x.com", "2026-12-29 20:35:00"); assert.ok(w.ahli.has(10)); assert.equal(w.kepada(10, /sah sehingga 7 Februari 2027/).length, 1);
  await w.ke("2027-02-03T20:00:00"); assert.equal(w.kepada(10, /tamat pada/).length, 0); await w.ke("2027-02-05T21:00:00"); assert.ok(w.ahli.has(10)); assert.equal(w.kepada(10, /7 Februari 2027, lagi 3 hari/).length, 1);
  await w.ke("2027-02-11T10:00:00"); assert.ok(!w.ahli.has(10));
});
test("/pas sebelum 8 Januari sebut tarikh mula yang betul", async () => {
  const w = await sedia("2026-12-29T10:00:00"); await w.tulis(PEMILIK, "/pas Ruzana 30"); assert.match(w.mesej.at(-1).teks, /bermula 8 Januari 2027/);
  const x = await sedia(); await x.tulis(PEMILIK, "/pas Ruzana 30"); assert.match(x.mesej.at(-1).teks, /bermula hari ini/);
});
test("belum START, bayar 29 Dis: masih dalam senarai /ahli pada 5 Feb", async () => {
  const w = await sedia("2026-12-29T10:00:00"); w.bayar("A1", "a@x.com", "2026-12-29 09:00:00"); await w.cron(); w.t = myt("2027-02-05T10:00:00"); await w.tulis(PEMILIK, "/ahli"); assert.match(w.mesej.at(-1).teks, /belum START: 1/);
});

// ---------- kelas batal: /ganti memberi 7 hari kepada semua ahli aktif, sekali untuk setiap kelas ----------
test("/ganti: semak dahulu, kemudian 7 hari sekali sahaja", async () => {
  const w = await sedia(); await aliMasuk(w); await aliMasuk(w, 11, "B1", "b@x.com"); await w.ke("2027-02-04T10:00:00"); const t = w.a(10).tamat;
  await w.tulis(PEMILIK, "/ganti"); assert.match(w.mesej.at(-1).teks, /Jumaat, 29 Januari 2027[^]*2 ahli[^]*\/ganti YA/); assert.equal(w.a(10).tamat, t, "semak sahaja");
  await w.tulis(PEMILIK, "/ganti ya"); assert.equal(w.a(10).tamat, t + 7 * H); assert.equal(w.a(11).tamat, t + 7 * H);
  await w.tulis(PEMILIK, "/ganti YA"); assert.match(w.mesej.at(-1).teks, /sudah diberi/); assert.equal(w.a(10).tamat, t + 7 * H);
  await w.tulis(10, "/status"); await w.tulis(10, "/start " + w.kod("A1")); assert.equal(w.a(10).tamat, t + 7 * H, "kiraan semula kekal");
  await w.ke("2027-02-06T10:00:00"); await w.tulis(PEMILIK, "/ganti YA"); assert.equal(w.a(10).tamat, t + 14 * H, "kelas minggu berikutnya");
  w.bayar("A2", "ali@x.com", "2027-02-06 11:00:00"); await w.ke("2027-02-06T14:00:00"); await w.tulis(10, "/start " + w.kod("A2")); assert.equal(w.a(10).tamat, t + 44 * H, "sambung awal tidak hilang");
});
test("/ganti: bukan pemilik, dan sebelum kelas pertama tamat, tidak buat apa-apa", async () => {
  const w = await sedia("2026-12-29T10:00:00"); await aliMasuk(w, 10, "A1", "ali@x.com", "2026-12-29 09:00:00"); const t = w.a(10).tamat;
  await w.tulis(30, "/ganti YA"); assert.equal(w.kepada(30, /belum jumpa pas/).length, 1); await w.tulis(10, "/ganti YA"); assert.equal(w.a(10).tamat, t);
  for (const s of ["2027-01-02T10:00:00", "2027-01-08T21:00:00"]) { w.t = myt(s); await w.tulis(PEMILIK, "/ganti YA"); assert.match(w.mesej.at(-1).teks, /Belum ada kelas/); assert.equal(w.a(10).tamat, t); }
  w.t = myt("2027-01-08T21:31:00"); await w.tulis(PEMILIK, "/ganti YA"); assert.equal(w.a(10).tamat, t + 7 * H);
});
test("/ganti: pesanan yang dibatalkan kemudian tetap tertutup", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-02-02T10:00:00"); await w.tulis(PEMILIK, "/ganti YA"); await w.tulis(PEMILIK, "/batal A1"); assert.equal(w.a(10).tamat, 0); assert.ok(!w.ahli.has(10));
});
test("/ganti: dah bayar tetapi belum START tetap dapat; pas sambungan tidak dapat dua kali", async () => {
  const w = await sedia(); await aliMasuk(w); w.bayar("C1", "c@x.com", "2027-01-27 09:00:00"); w.bayar("A2", "ali@x.com", "2027-01-27 09:00:00"); await w.ke("2027-02-02T10:00:00");
  await w.tulis(PEMILIK, "/ganti"); assert.match(w.mesej.at(-1).teks, /1 ahli[^]*1 orang/); await w.tulis(PEMILIK, "/ganti YA"); await w.tulis(PEMILIK, "/ganti YA");
  await w.tulis(20, "/start " + w.kod("C1")); assert.equal(G.tarikh(w.a(20).tamat), "5 Mac 2027"); await w.tulis(10, "/start " + w.kod("A2")); assert.equal(G.tarikh(w.a(10).tamat), "3 April 2027");
});
test("/ganti: ahli yang tamat selepas kelas batal boleh masuk semula", async () => {
  const w = await sedia(); await aliMasuk(w, 10, "A1", "ali@x.com", "2027-01-27 09:00:00"); await w.ke("2027-03-02T10:00:00"); assert.ok(!w.ahli.has(10)); assert.equal(G.tarikh(w.a(10).tamat), "26 Februari 2027");
  await w.tulis(PEMILIK, "/ganti YA"); assert.equal(G.tarikh(w.a(10).tamat), "5 Mac 2027"); assert.match(w.mesej.at(-1).teks, /1 orang sudah keluar/); await w.minta1(10); assert.ok(w.ahli.has(10));
});
test("/ganti: /pindah selepas itu membawa sekali 7 hari", async () => {
  const w = await sedia(); await aliMasuk(w); await w.ke("2027-02-02T10:00:00"); await w.tulis(PEMILIK, "/ganti YA"); const t = w.a(10).tamat; await w.tulis(PEMILIK, "/pindah A1"); await w.tulis(50, "/start " + w.kod("A1")); assert.equal(w.a(50).tamat, t); assert.equal(w.a(10).tamat, 0);
});
test("/ganti dengan 300 ahli: bawah had Cloudflare", async () => {
  const w = await sedia(); for (let i = 0; i < 300; i++) w.db.prepare("INSERT INTO bayaran (pesanan,kod,emel,nama,dibayar,hari,tg_id,dituntut) VALUES (?,?,?,?,?,30,?,1)").run("M" + i, "k" + i, i + "@x.com", "U" + i, w.t, 1000 + i), w.db.prepare("INSERT INTO ahli (tg_id,nama,tamat,dalam) VALUES (?,?,?,1)").run(1000 + i, "U" + i, G.kiraTamat([{ dibayar: w.t, hari: 30 }]));
  const t = w.a(1299).tamat; w.t = myt("2027-02-02T10:00:00"); let d = 0; const pr = w.env.GENG.prepare; w.env.GENG.prepare = (s) => { d++; return pr(s); }; await w.tulis(PEMILIK, "/ganti YA");
  assert.ok(d <= 20, "query " + d); assert.ok(w.db.prepare("SELECT tamat FROM ahli").all().every((x) => x.tamat === t + 7 * H));
});
