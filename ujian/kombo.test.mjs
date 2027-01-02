// Kombo RM39: pilih 5 kit siap pakai + 31 kit asas. BCL, KV dan D1 tiruan melalui worker sebenar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
// Worker import .json tanpa atribut (cara wrangler); Node perlukan atribut itu.
registerHooks({ load: (u, c, n) => (u.endsWith(".json") ? { format: "module", source: "export default " + readFileSync(new URL(u), "utf8"), shortCircuit: true } : n(u, c)) });
const W = (await import("../worker/index.js")).default;
console.log = () => {};
const E = "ali@x.com", SIAP = ["laju", "whatsapp", "projek", "plan", "bijak", "opus"], LIMA = SIAP.slice(0, 5);
function sedia(items, m = {}) {
  const db = new DatabaseSync(":memory:"); db.exec(readFileSync(new URL("../worker/geng.sql", import.meta.url), "utf8"));
  const kv = new Map(), s = { db, m: { is_paid: true, status: 3, payer_email: E, payer_name: "Ali", items: items.map((item) => ({ item })), ...m } };
  const env = { KUNCI: "k", BCL_TOKEN: "b", PRODUK: { get: async (k) => (/^kit\//.test(k) ? { tajuk: "T " + k, bahagian: [{ kod: "RAHSIA" }] } : null) },
    MUAT_TURUN: { get: async (k, j) => (kv.has(k) ? (j === "json" ? JSON.parse(kv.get(k)) : kv.get(k)) : null), put: async (k, v) => { kv.set(k, v); } },
    GENG: { prepare: (q) => ({ bind: (...v) => ({ run: async () => db.prepare(q).run(...v), first: async () => db.prepare(q).get(...v) || null, all: async () => ({ results: db.prepare(q).all(...v) }) }) }) } };
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  globalThis.fetch = async () => new Response(JSON.stringify({ data: { form_title: "Kit Keyword Adiel Zainal", main_data: s.m } }));
  s.buka = async (x = {}) => { const r = await W.fetch(new Request("https://a.com/api/kit", { method: "POST", body: JSON.stringify({ pesanan: "BCL-1", emel: E, ...x }) }), env, { waitUntil() {} }); return { s: r.status, ...(await r.json()) }; };
  s.ids = (j) => j.kits.map((x) => x.id);
  return s;
}
test("belum pilih: 31 kit asas dibuka, 8 pilihan ditunjuk tanpa isi kit", async () => {
  const j = await sedia(["Kit KOMBO5"]).buka(); assert.equal(j.kits.length, 31); assert.equal(j.kombo.had, 5); assert.deepEqual(j.kombo.senarai.map((x) => x.id), ["grok", "browser", ...SIAP]); assert.ok(!JSON.stringify(j.kombo).includes("RAHSIA"));
});
test("pilih 5: dapat 36 kit, dan kekal bila dibuka semula", async () => {
  const w = sedia(["Kit KOMBO5"]), j = await w.buka({ pilihan: LIMA }); assert.equal(j.kits.length, 36); assert.ok(!w.ids(j).includes("opus")); assert.equal(j.kombo, undefined);
  const k = await w.buka(); assert.deepEqual(w.ids(k), w.ids(j));
});
test("tukar pilihan selepas dikunci: pilihan asal kekal", async () => {
  const w = sedia(["Kit KOMBO5"]); await w.buka({ pilihan: LIMA }); const j = await w.buka({ pilihan: SIAP.slice(1) }); assert.ok(w.ids(j).includes("laju")); assert.ok(!w.ids(j).includes("opus")); assert.equal(j.kits.length, 36);
});
test("dua tab serentak: tetap 5 sahaja", async () => {
  const w = sedia(["Kit KOMBO5"]); await w.buka(); await Promise.all([w.buka({ pilihan: LIMA }), w.buka({ pilihan: SIAP.slice(1) })]); assert.equal((await w.buka()).kits.length, 36);
});
test("pilihan tidak sah ditolak dan tidak disimpan", async () => {
  const w = sedia(["Kit KOMBO5"]); for (const p of [SIAP, LIMA.slice(1), ["laju", "laju", "plan", "opus", "bijak"], ["ads", "plan", "opus", "bijak", "laju"], "laju", null, [], {}]) { const j = await w.buka({ pilihan: p }); assert.equal(j.s, 400, JSON.stringify(p)); }
  assert.equal((await w.buka()).kombo.had, 5);
});
test("kombo + satu kit RM10 dalam pesanan sama: kit itu tidak dikira sebagai pilihan", async () => {
  const w = sedia(["Kit KOMBO5", "Kit LAJU"]); const a = await w.buka(); assert.equal(a.kombo.had, 5); assert.ok(!a.kombo.senarai.some((x) => x.id === "laju")); const j = await w.buka({ pilihan: SIAP.slice(1) }); assert.equal(j.kits.length, 37);
});
test("bayaran gagal atau tertunggak: tiada kit, pilihan tidak disimpan", async () => {
  const w = sedia(["Kit KOMBO5"], { is_paid: false, status: 1 }); const j = await w.buka({ pilihan: LIMA }); assert.equal(j.ralat, "belum_bayar"); assert.equal(w.db.prepare("SELECT count(*) n FROM tetapan WHERE k LIKE 'kombo:%'").get().n, 0);
});
test("e-mel salah: tiada akses", async () => { const j = await sedia(["Kit KOMBO5"]).buka({ emel: "lain@x.com", pilihan: LIMA }); assert.equal(j.ralat, "tak_jumpa"); });
test("pembeli lama kekal: COMBO RM20 dapat 31, satu kit dapat satu, tiada pilihan kombo", async () => {
  const a = await sedia(["Kit COMBO"]).buka(); assert.equal(a.kits.length, 31); assert.equal(a.kombo, undefined);
  const b = await sedia(["Kit LAJU"]).buka({ pilihan: LIMA }); assert.deepEqual(b.kits.map((x) => x.id), ["laju"]); assert.equal(b.kombo, undefined);
});
test("kit BROWSER: item RM10 buka browser sahaja, dan boleh dipilih dalam kombo", async () => {
  const a = await sedia(["Kit BROWSER"]).buka(); assert.deepEqual(a.kits.map((x) => x.id), ["browser"]);
  const w = sedia(["Kit KOMBO5"]); const j = await w.buka({ pilihan: ["browser", ...LIMA.slice(1)] }); assert.ok(w.ids(j).includes("browser")); assert.equal(j.kits.length, 36);
});
test("kit GROK: item RM10 buka grok sahaja, dan boleh dipilih dalam kombo", async () => {
  const a = await sedia(["Kit GROK"]).buka(); assert.deepEqual(a.kits.map((x) => x.id), ["grok"]);
  const w = sedia(["Kit KOMBO5"]); const j = await w.buka({ pilihan: ["grok", ...LIMA.slice(1)] }); assert.ok(w.ids(j).includes("grok")); assert.equal(j.kits.length, 36);
});
