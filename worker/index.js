// Pintu muat turun ebook (Cloudflare Worker, pelan percuma).
// 1. Pembeli masukkan no. pesanan + e-mel di halaman akses -> POST /api/akses
// 2. Worker semak pesanan itu dengan API BCL (webhook BCL tak ditandatangani, jadi API ialah sumber benar)
// 3. Pautan muat turun bertandatangan (sah 30 minit) -> GET /api/fail
// 4. PDF dicap nama, e-mel dan no. pesanan pembeli di setiap halaman; had HAD muat turun setiap fail; log IP
// Kit berbayar: POST /api/kit (halaman kit-penuh.html), isi kit dari KV PRODUK kit/<id>.json
// Hadiah group percuma: POST /api/hadiah (halaman hadiah-mula.html), Kit MULA sahaja (worker/hadiah.js)
// Fail templat disimpan dalam KV PRODUK (bukan dalam repo atau aset awam); kunci dalam produk.json. Muat naik: alat/terbit_produk.sh
// Rahsia (wrangler secret): BCL_TOKEN (token API BCL, kebenaran API Read sahaja), KUNCI (tandatangan pautan).
// Pemboleh ubah (wrangler.jsonc vars): BORANG_META, BORANG_HERMES (ID borang BCL, dipisah koma), BENARKAN_UJIAN ("1" semasa Test Mode).
import DATA from "./produk.json";
import VIDEO from "./video.json";
import { berkala, dariBCL, hook, untukPembeli } from "./geng.js";
import { pilihanKombo, simpanKombo, hadPilih } from "./kombo.js";
import { ambilHadiah } from "./hadiah.js";

const HAD = 5;                    // muat turun setiap fail, setiap pesanan
const SAH_SAAT = 30 * 60;         // pautan muat turun sah
const SIMPAN_SAAT = 6 * 3600;     // rekod pesanan disimpan dalam KV (kurangkan panggilan API BCL)
const TAKJUMPA_SAAT = 15;         // no. pesanan yang TIADA dalam BCL (404): tak tanya BCL semula selama ini (mesti kurang dari 20 saat: kit-penuh.js cuba semula setiap 20 saat). Pesanan belum dibayar tidak di-cache.
const LOG_SAAT = 365 * 86400;    // log akses (masa, negara, IP) dipadam sendiri selepas 12 bulan (sama seperti privasi.html)
const BCL_MS = 8000;              // BCL tidak menjawab dalam 8 saat: beri mesej ralat, jangan biar pembeli menunggu
const WA = "https://wa.me/601128209209";
// Fail media yang perlukan Range (Safari/iPhone tidak main tanpa 206). Senarai sama dalam wrangler.jsonc run_worker_first.
const MEDIA = { "/aset/portfolio.mp4": "video/mp4", "/aset/suara-kereta-sewa.mp3": "audio/mpeg" };

const VIDEO_SAAT = 3 * 3600;      // pautan video sah (pembeli tonton dalam laman)
// Siri video bab mengikut produk: C = Claude Untuk Pemula, H = Hermes v2. Pakej Autopilot = kedua-duanya.
const SIRI_VIDEO = { claude: ["C"], autopilot: ["C", "H"], terusjalan: ["C", "H"], hermes: ["H"] };
// Produk yang belum ada fail dalam produk.json (PDF akhir belum siap) tetap boleh buka halaman akses untuk video.
const PRODUK_LAIN = { claude: { nama: "Claude Untuk Pemula", fail: [] }, autopilot: { nama: "Pakej Bisnes Autopilot", fail: [] } };

// Kit (borang BCL 23113; lama RM3, baru siap pakai RM10): pembeli ebook dapat semua kit ini percuma. Kit baru: tambah id di sini juga.
const KIT_SEMUA = ["grok", "browser", "laju", "whatsapp", "projek", "plan", "bijak", "opus", "setup", "agent", "belajar", "creator", "repo", "motion", "loop", "cheat", "edit", "mula", "percuma", "bot", "mcp", "video", "cari", "iklan", "mahal", "animasi", "phone", "studio", "website", "preset", "rumah", "duet", "wan", "ads", "sijil", "widget", "build", "2027", "kartun"];
// Combo RM20 (item BCL "Kit COMBO", Adiel 26 Dis 2026) = 31 kit lama ini sahaja. Senarai ditutup: jangan tambah kit RM10 di sini.
const KIT_COMBO = ["setup", "agent", "belajar", "creator", "repo", "motion", "loop", "cheat", "edit", "mula", "percuma", "bot", "mcp", "video", "cari", "iklan", "mahal", "animasi", "phone", "studio", "website", "preset", "rumah", "duet", "wan", "ads", "sijil", "widget", "build", "2027", "kartun"];
// Kit siap pakai RM10: pilihan dalam Kombo RM39 (worker/kombo.js). Kit baru dalam KIT_SEMUA masuk sendiri ke sini.
const KIT_SIAP = KIT_SEMUA.filter((k) => !KIT_COMBO.includes(k));
const PRODUK_EBOOK = ["claude", "autopilot", "terusjalan"];
// Bonus 50 pembeli terawal Pakej Terus Jalan (12.12, Adiel 11 Dis 2026): fail dengan "bonus50" dalam produk.json.
// Slot dikira ikut pesanan pertama yang membuka halaman akses; pesanan yang sudah dapat slot kekal dapat.
const BONUS_HAD = 50;

const KEPALA = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (MEDIA[url.pathname]) return await media(url, req, env);
      if ((url.pathname === "/api/akses" || url.pathname === "/api/kit") && req.method === "POST" && env.HAD_API) {
        const { success } = await env.HAD_API.limit({ key: req.headers.get("CF-Connecting-IP") || "tiada" });
        if (!success) return json({ ok: false, ralat: "terlalu_kerap" }, 429);
      }
      if (url.pathname === "/api/hadiah" && req.method === "POST") return await hadiah(req, env);
      if (url.pathname === "/api/akses" && req.method === "POST") return await akses(req, env);
      if (url.pathname === "/api/fail" && req.method === "GET") return await muatTurun(url, req, env, ctx);
      if (url.pathname === "/api/video" && req.method === "GET") return await video(url, req, env);
      if (url.pathname === "/api/kit" && req.method === "POST") return await kitBerbayar(req, env, ctx);
      if (url.pathname === "/api/geng/bot" && req.method === "POST") return await hook(req, env);
      if (url.pathname.startsWith("/guna/") && (req.method === "GET" || req.method === "HEAD")) return await guna(url, env);
    } catch (e) {
      console.log("ralat", e && e.stack || e);
      if (url.pathname === "/api/fail") return halaman("Fail tidak dapat dibuka sekarang. Cuba lagi sebentar.", 502);
      return json({ ok: false, ralat: "sistem" }, 502);
    }
    if (url.pathname.startsWith("/fail/") || url.pathname.startsWith("/api/")) {
      return new Response("Tiada", { status: 404, headers: KEPALA });
    }
    const res = await env.ASSETS.fetch(req);
    // Pautan keyword ditaip dengan huruf besar atau slash di hujung (/LOOP, /Motion/): _redirects hanya padan huruf kecil tepat.
    if (res.status === 404 && (req.method === "GET" || req.method === "HEAD")) {
      const kw = url.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
      const id = kw === "skill" ? "creator" : kw;
      if (KIT_SEMUA.includes(id)) return Response.redirect(url.origin + "/kit?k=" + id, 302);
      // Halaman lain ditaip dengan huruf besar atau slash di hujung (/Pakej, /KELAS/): hantar ke bentuk huruf kecil, sekali sahaja.
      // Destinasi sudah huruf kecil tanpa slash, jadi tiada gelung; kalau ia tiada juga, halaman 404 dipapar.
      if (!/^\/(aset|akses)\//i.test(url.pathname) && url.pathname !== "/" + kw) return Response.redirect(url.origin + "/" + kw + url.search, 302);
      if ((req.headers.get("Accept") || "").includes("text/html")) return tiada();
    }
    return res;
  },
  // Setiap 10 minit: pas, peringatan dan tamat tempoh Geng AI Adiel PRO (worker/geng.js)
  async scheduled(ev, env) { await berkala(env); },
};

// ---------- GET /guna/<nama>-<kod rawak> ----------
// Dashboard siap guna untuk pembeli kit. HTML dalam KV PRODUK, kunci guna/<slug>.html; slug (dengan kod rawak) hanya ada dalam isi kit, bukan dalam repo awam.
async function guna(url, env) {
  const slug = url.pathname.slice(6);
  // Fail skill untuk Claude Code pembeli (zip): kunci guna/<slug>.zip
  if (/^[a-z0-9-]+-[a-f0-9]{24}\.zip$/.test(slug)) {
    const zip = env.PRODUK && (await env.PRODUK.get("guna/" + slug, "arrayBuffer"));
    return zip ? new Response(zip, { headers: { ...KEPALA, "Content-Type": "application/zip", "Content-Disposition": 'attachment; filename="' + slug.replace(/-[a-f0-9]{24}/, "") + '"', "X-Content-Type-Options": "nosniff" } }) : tiada();
  }
  const isi = /^[a-z0-9-]+-[a-f0-9]{24}$/.test(slug) && env.PRODUK && (await env.PRODUK.get("guna/" + slug + ".html"));
  if (!isi) return tiada();
  return new Response(isi, { headers: { ...KEPALA, "Content-Type": "text/html; charset=utf-8", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN" } });
}

// ---------- POST /api/akses ----------
async function akses(req, env) {
  if (Number(req.headers.get("content-length") || 0) > 2000) return json({ ok: false, ralat: "format" }, 400);
  let b;
  try { b = await req.json(); } catch { return json({ ok: false, ralat: "format" }, 400); }
  const pid = String(b.produk || "");
  const produk = DATA.produk[pid] || PRODUK_LAIN[pid];
  const pesanan = String(b.pesanan || "").toUpperCase().replace(/\s+/g, "");
  const emel = String(b.emel || "").trim().toLowerCase();
  if (!produk || !/^[A-Z0-9][A-Z0-9_-]{2,40}$/.test(pesanan) || !/^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$/.test(emel)) {
    return json({ ok: false, ralat: "format" }, 400);
  }
  const semak = await semakPesanan(pesanan, emel, pid, env);
  if (semak.ralat) return semak.ralat;
  const rek = semak.rek;

  const exp = Math.floor(Date.now() / 1000) + SAH_SAAT;
  const fail = [];
  const dapatBonus = produk.fail.some((f) => f.bonus50) ? await ambilBonus(pesanan, pid, env) : false;
  for (const f of produk.fail) {
    if (f.bonus50 && !dapatBonus) continue;
    const n = parseInt(await env.MUAT_TURUN.get(kunciKira(pesanan, pid, f)) || "0", 10);
    const s = await tandatangan(env.KUNCI, `${pesanan}|${pid}|${f.id}|${exp}`);
    fail.push({
      id: f.id, label: f.label, baki: Math.max(0, HAD - n), had: HAD,
      url: `/api/fail?o=${encodeURIComponent(pesanan)}&p=${pid}&f=${f.id}&e=${exp}&s=${s}`,
    });
  }
  const vexp = Math.floor(Date.now() / 1000) + VIDEO_SAAT;
  const siri = SIRI_VIDEO[pid] || [];
  const video = [];
  for (const v of VIDEO.bab || []) {
    if (!siri.includes(v.siri)) continue;
    const s = await tandatangan(env.KUNCI, `${pesanan}|${pid}|vid:${v.kod}|${vexp}`);
    const asas = `/api/video?o=${encodeURIComponent(pesanan)}&p=${pid}&k=${v.kod}&e=${vexp}&s=${s}`;
    video.push({ kod: v.kod, siri: v.siri, bab: v.bab, tajuk: v.tajuk, ebook: v.ebook, url: asas, poster: asas + "&j=poster" });
  }
  return json({ ok: true, nama: rek.nama, produk: produk.nama, fail, video });
}

// Semak pesanan dengan BCL (rekod disimpan 6 jam dalam KV). Pulang { rek } atau { ralat: Response }.
async function semakPesanan(pesanan, emel, pid, env) {
  if (!env.BCL_TOKEN || !env.KUNCI || !env.MUAT_TURUN) return { ralat: json({ ok: false, ralat: "belum_aktif" }, 503) };
  if (await env.MUAT_TURUN.get("sekat:" + pesanan)) return { ralat: json({ ok: false, ralat: "disekat" }, 403) };

  let rek = await env.MUAT_TURUN.get("p:" + pesanan, "json");
  if (!rek) {
    const cache = caches.default, kunciCache = new Request("https://cache.adielzainal.invalid/takjumpa/" + pesanan);
    if (await cache.match(kunciCache)) return { ralat: json({ ok: false, ralat: "tak_jumpa" }, 404) };
    rek = await cariPesanan(pesanan, pid, env);
    // Bayaran belum disahkan BCL (pembeli baru pulang dari FPX/DuitNow): jangan cache, suruh cuba sebentar lagi.
    // E-mel salah tetap dijawab "tak_jumpa", supaya no. pesanan orang lain tidak boleh diteka.
    if (rek && rek.belum) return { ralat: rek.emel === emel ? json({ ok: false, ralat: "belum_bayar" }, 409) : json({ ok: false, ralat: "tak_jumpa" }, 404) };
    if (!rek) {
      await cache.put(kunciCache, new Response("1", { headers: { "Cache-Control": "max-age=" + TAKJUMPA_SAAT } }));
      return { ralat: json({ ok: false, ralat: "tak_jumpa" }, 404) };
    }
    await cubaTulis(env.MUAT_TURUN.put("p:" + pesanan, JSON.stringify(rek), { expirationTtl: SIMPAN_SAAT }));
  }
  // e-mel salah dan pesanan tiada beri jawapan yang sama (orang tak boleh teka pesanan siapa wujud)
  if (rek.emel !== emel) return { ralat: json({ ok: false, ralat: "tak_jumpa" }, 404) };
  if (pid && !rek.produk.includes(pid)) return { ralat: json({ ok: false, ralat: "produk_lain" }, 403) };
  return { rek };
}

// ---------- POST /api/kit ----------
// Kit berbayar (lama RM3, baru RM10, combo kit lama RM20). Borang BCL: item bernama "Kit <KATA KUNCI>" (cth. "Kit MOTION Penuh").
// Success URL borang: https://adielzainal.com/kit-penuh?k=<id>&pesanan={order_number}&e={email}
// Isi kit dalam KV PRODUK, kunci kit/<id>.json (alat/terbit_kit.sh), bukan dalam repo awam.
async function kitBerbayar(req, env, ctx) {
  if (Number(req.headers.get("content-length") || 0) > 2000) return json({ ok: false, ralat: "format" }, 400);
  let b;
  try { b = await req.json(); } catch { return json({ ok: false, ralat: "format" }, 400); }
  const id = String(b.kit || "").toLowerCase();
  const pesanan = String(b.pesanan || "").toUpperCase().replace(/\s+/g, "");
  const emel = String(b.emel || "").trim().toLowerCase();
  if ((id && !/^[a-z0-9-]{2,30}$/.test(id)) || !/^[A-Z0-9][A-Z0-9_-]{2,40}$/.test(pesanan) || !/^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$/.test(emel)) {
    return json({ ok: false, ralat: "format" }, 400);
  }
  // Satu borang BCL "Kit Keyword" boleh ada banyak item: tanpa id (atau id bukan dalam pesanan) = buka semua kit dalam pesanan.
  const semak = await semakPesanan(pesanan, emel, null, env);
  if (semak.ralat) return semak.ralat;
  const ebook = semak.rek.produk.some((p) => PRODUK_EBOOK.includes(p));
  const dibeli = ebook ? KIT_SEMUA : semak.rek.produk.filter((p) => p.startsWith("kit-")).map((p) => p.slice(4));
  let kombo;
  if (!ebook && semak.rek.produk.includes("kombo5")) {
    const boleh = KIT_SIAP.filter((k) => !dibeli.includes(k));
    let lima = await pilihanKombo(env, pesanan);
    if (!lima && b.pilihan !== undefined) {
      lima = await simpanKombo(env, pesanan, b.pilihan, boleh);
      if (!lima) return json({ ok: false, ralat: "pilihan" }, 400);
    }
    if (lima) dibeli.unshift(...lima.filter((k) => !dibeli.includes(k)));
    else {
      const senarai = [];
      for (const k of boleh) { const x = await env.PRODUK.get("kit/" + k + ".json", "json"); if (x) senarai.push({ id: k, tajuk: x.tajuk || "" }); }
      kombo = { had: hadPilih(boleh), senarai };
    }
  }
  const pilih = id && dibeli.includes(id) ? [id] : dibeli;
  const kits = [];
  for (const k of pilih) {
    const isi = env.PRODUK && (await env.PRODUK.get("kit/" + k + ".json", "json"));
    if (isi) kits.push({ id: k, kit: isi });
  }
  if (!kits.length) return json({ ok: false, ralat: dibeli.length ? "belum_aktif" : "produk_lain" }, dibeli.length ? 503 : 403);
  ctx.waitUntil(catatLog(env, "logkit:" + pesanan, { k: kits.map((x) => x.id).join(","), ip: req.headers.get("CF-Connecting-IP") || "" }));
  // Ahli PRO: pas satu akaun Telegram (worker/geng.js). Bot belum dipasang = pautan group dalam KV PRODUK "geng/pro".
  const geng = semak.rek.produk.includes("geng") ? await untukPembeli(env, pesanan, semak.rek) : { pro: false };
  return json({ ok: true, nama: semak.rek.nama, bonus: ebook, geng, kombo, kit: kits[0].kit, kits });
}

// ---------- POST /api/hadiah ----------
// Had kiraan berasingan daripada /api/akses dan /api/kit: ramai ahli group menekan serentak tidak boleh menyekat pembeli yang berkongsi IP.
async function hadiah(req, env) {
  if (env.HAD_API) {
    const { success } = await env.HAD_API.limit({ key: "hadiah:" + (req.headers.get("CF-Connecting-IP") || "tiada") });
    if (!success) return json({ ok: false, ralat: "terlalu_kerap" }, 429);
  }
  if (Number(req.headers.get("content-length") || 0) > 500) return json({ ok: false, ralat: "kod" }, 400);
  let b;
  try { b = await req.json(); } catch { return json({ ok: false, ralat: "kod" }, 400); }
  const h = await ambilHadiah(env, b && b.g);
  return h.kit ? json({ ok: true, kit: h.kit }) : json({ ok: false, ralat: h.ralat }, h.status);
}

async function cariPesanan(no, pid, env) {
  const asas = (env.BCL_API || "https://api.bcl.my/v1").replace(/\/$/, "");
  const h = {
    Authorization: "Bearer " + env.BCL_TOKEN,
    Accept: "application/json",
    "User-Agent": "AdielZainalLaman/1.0 (+https://adielzainal.com)",
  };
  const ujian = env.BENARKAN_UJIAN === "1";
  const laluan = ["/transactions/" + encodeURIComponent(no)];
  if (ujian) laluan.push("/transaction/" + encodeURIComponent(no));   // Test Mode: hanya endpoint ini jumpa bayaran ujian
  for (const l of laluan) {
    const r = await fetch(asas + l, { headers: h, signal: AbortSignal.timeout(BCL_MS) });
    if (r.status === 404) continue;
    if (!r.ok) throw new Error("BCL " + r.status + " " + l);
    const j = await r.json();
    const d = j && j.data;
    if (d && d.main_data) {                                     // GET /transactions/{no}: butiran penuh
      const m = d.main_data;
      if ((m.transaction_type || "live") !== "live" && !ujian) return null;
      if (!(m.is_paid === true || m.is_paid === 1) || Number(m.status) !== 3) return { belum: true, emel: String(m.payer_email || "").trim().toLowerCase() };
      const geng = dariBCL(m);
      return { nama: bersih(m.payer_name), emel: String(m.payer_email || "").trim().toLowerCase(), produk: kenalProduk(d, m, env), ...(geng ? { geng } : {}) };
    }
    if (ujian && d && d.transaction) {                          // GET /transaction/{no}: Test Mode, tiada maklumat borang
      const t = d.transaction;
      if (Number(t.status) !== 3) return { belum: true, emel: String(t.payer_email || "").trim().toLowerCase() };
      return { nama: bersih(t.payer_name), emel: String(t.payer_email || "").trim().toLowerCase(), produk: [pid], ujian: true };
    }
  }
  return null;
}

function kenalProduk(d, m, env) {
  const fid = String(d.formable_id ?? "");
  const senarai = (v) => String(v || "").split(",").map((x) => x.trim()).filter(Boolean);
  const teks = [d.form_title, ...(m.items || []).map((i) => i && i.item)].join(" ").toLowerCase();
  const out = [];
  const meta = senarai(env.BORANG_META), hermes = senarai(env.BORANG_HERMES);
  if (meta.length ? meta.includes(fid) : teks.includes("meta ads")) out.push("meta");
  if (hermes.length ? hermes.includes(fid) : teks.includes("hermes")) out.push("hermes");
  if (teks.includes("claude untuk pemula")) out.push("claude");
  if (teks.includes("autopilot")) out.push("autopilot");
  if (teks.includes("terus jalan")) out.push("terusjalan");
  // Coaching 1-to-1 (tempahan BCL 990): bonus Pakej Bisnes Autopilot percuma (keputusan Adiel 27 Nov 2026).
  // Ikut tajuk borang sahaja, supaya item Autopilot yang menyebut "naik taraf ke coaching" tidak tersalah kenal.
  if (String(d.form_title || "").toLowerCase().includes("coaching")) {
    out.push("coaching");
    if (!out.includes("autopilot")) out.push("autopilot");
  }
  // kit berbayar: nama ITEM "Kit <KATA KUNCI>" sahaja (tajuk borang "Kit Keyword ..." bukan kit), dan hanya kit yang wujud
  const itemTeks = (m.items || []).map((i) => String(i && i.item || "")).join(" ").toLowerCase();
  // Kombo RM39: 31 kit asas terus dibuka; 5 kit siap pakai ikut pilihan pembeli (kitBerbayar).
  if (/\bkit kombo5\b/.test(itemTeks)) {
    out.push("kombo5");
    for (const id of KIT_COMBO) out.push("kit-" + id);
  }
  for (const x of itemTeks.matchAll(/\bkit\s+([a-z0-9-]{2,30})\b/g)) {
    const ids = x[1] === "combo" ? KIT_COMBO : KIT_SEMUA.includes(x[1]) ? [x[1]] : [];
    for (const id of ids) if (!out.includes("kit-" + id)) out.push("kit-" + id);
  }
  // Geng AI Adiel PRO (item BCL "Geng AI Adiel PRO ...", RM49 sebulan, Adiel 26 Dis 2026): 31 kit asas + group PRO. Kit RM10 tidak termasuk.
  if (/\bgeng ai adiel pro\b/.test(itemTeks)) {
    out.push("geng");
    for (const id of KIT_COMBO) if (!out.includes("kit-" + id)) out.push("kit-" + id);
  }
  return out;
}

// Slot bonus 50 terawal: pesanan yang pernah dapat kekal dapat; pesanan baru dapat selagi kiraan < BONUS_HAD.
async function ambilBonus(pesanan, pid, env) {
  const k = `bonus:${pid}:${pesanan}`;
  if (await env.MUAT_TURUN.get(k)) return true;
  const n = parseInt(await env.MUAT_TURUN.get(`bonus-n:${pid}`) || "0", 10);
  if (n >= BONUS_HAD) return false;
  await env.MUAT_TURUN.put(k, new Date().toISOString());
  await env.MUAT_TURUN.put(`bonus-n:${pid}`, String(n + 1));
  return true;
}

// ---------- GET /api/fail ----------
async function muatTurun(url, req, env, ctx) {
  const q = (k) => url.searchParams.get(k) || "";
  const o = q("o").toUpperCase(), pid = q("p"), fid = q("f"), e = q("e"), s = q("s");
  const produk = DATA.produk[pid];
  const fail = produk && produk.fail.find((x) => x.id === fid);
  if (!fail || !env.KUNCI || !env.MUAT_TURUN) return halaman("Pautan muat turun tidak sah.", 400);
  if (!/^\d{10}$/.test(e) || Number(e) < Date.now() / 1000) {
    return halaman("Pautan muat turun sudah tamat. Kembali ke halaman akses dan masukkan semula no. pesanan anda.", 410);
  }
  if (!(await sahkan(env.KUNCI, `${o}|${pid}|${fid}|${e}`, s))) return halaman("Pautan muat turun tidak sah.", 403);
  if (fail.bonus50 && !(await env.MUAT_TURUN.get(`bonus:${pid}:${o}`))) return halaman("Bonus ini untuk 50 pembeli terawal sahaja.", 403);
  if (await env.MUAT_TURUN.get("sekat:" + o)) return halaman("Akses untuk pesanan ini telah ditutup. Mesej saya jika ini satu kesilapan.", 403);
  const rek = await env.MUAT_TURUN.get("p:" + o, "json");
  if (!rek) return halaman("Sesi tamat. Kembali ke halaman akses dan masukkan semula no. pesanan anda.", 410);

  const kunci = kunciKira(o, pid, fail);
  const n = parseInt(await env.MUAT_TURUN.get(kunci) || "0", 10);
  if (n >= HAD) {
    return halaman(`Had ${HAD} kali muat turun untuk fail ini sudah dicapai. Mesej saya dengan no. pesanan ${o} jika anda perlukan salinan baru.`, 429);
  }

  const data = env.PRODUK && (await env.PRODUK.get(fail.kunci, "arrayBuffer"));
  if (!data) return halaman("Fail tidak dapat dibuka sekarang. Cuba lagi sebentar.", 502);
  let badan = data;
  if (fail.offset) {
    const buf = new Uint8Array(data);
    const cap = hexCap(`Lesen: ${rek.nama} | ${rek.emel} | Pesanan ${o} | Satu pembeli, jangan kongsi | adielzainal.com`);
    for (const off of fail.offset) buf.set(cap, off);
    badan = buf;
  }

  // Kiraan atau log gagal ditulis (contoh: had tulis harian KV) tidak boleh menghalang pembeli yang sudah membayar.
  await cubaTulis(env.MUAT_TURUN.put(kunci, String(n + 1)));
  ctx.waitUntil(catatLog(env, "log:" + o, { p: pid, f: fid, ip: req.headers.get("CF-Connecting-IP") || "", n: (req.cf && req.cf.country) || "" }));

  return new Response(badan, {
    headers: {
      ...KEPALA,
      "Content-Type": fail.offset ? "application/pdf" : "application/zip",
      "Content-Disposition": `attachment; filename="${fail.nama_muat}"`,
    },
  });
}

// ---------- GET /api/video ----------
// Video bab untuk pembeli sahaja: pautan bertandatangan (HMAC, sah 3 jam), dimainkan dalam laman (sokong Range untuk Safari/iPhone).
async function video(url, req, env) {
  const q = (k) => url.searchParams.get(k) || "";
  const o = q("o").toUpperCase(), pid = q("p"), kod = q("k"), e = q("e"), s = q("s"), poster = q("j") === "poster";
  const v = (VIDEO.bab || []).find((x) => x.kod === kod);
  if (!v || !(SIRI_VIDEO[pid] || []).includes(v.siri) || !env.KUNCI || !env.MUAT_TURUN) return new Response("Tidak sah", { status: 400, headers: KEPALA });
  if (!/^\d{10}$/.test(e) || Number(e) < Date.now() / 1000) return new Response("Pautan tamat. Muat semula halaman akses.", { status: 410, headers: KEPALA });
  if (!(await sahkan(env.KUNCI, `${o}|${pid}|vid:${kod}|${e}`, s))) return new Response("Tidak sah", { status: 403, headers: KEPALA });
  if (await env.MUAT_TURUN.get("sekat:" + o)) return new Response("Akses ditutup", { status: 403, headers: KEPALA });

  const data = env.PRODUK && (await env.PRODUK.get(poster ? v.poster : v.video, "arrayBuffer"));
  if (!data) return new Response("Video tidak dapat dibuka sekarang", { status: 502, headers: KEPALA });
  const jenis = poster ? "image/jpeg" : "video/mp4";
  const h = { ...KEPALA, "Cache-Control": "private, max-age=600", "Content-Type": jenis, "Content-Disposition": "inline", "Accept-Ranges": "bytes" };
  return hantarJulat(data, h, poster ? "" : req.headers.get("Range"));
}

// Media awam dalam aset/ (portfolio, nota suara). Pelayan aset Cloudflare abaikan Range dan pulangkan 200 penuh.
async function media(url, req, env) {
  const r = await env.ASSETS.fetch(new Request(url.origin + url.pathname, { method: "GET" }));
  if (!r.ok) return r;
  const h = { "Content-Type": MEDIA[url.pathname], "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" };
  const et = r.headers.get("ETag");
  if (et) h.ETag = et;
  const julat = req.headers.get("Range");
  if (!julat && req.method === "GET") return new Response(r.body, { headers: h });
  const res = hantarJulat(await r.arrayBuffer(), h, julat);
  return req.method === "HEAD" ? new Response(null, res) : res;
}

function hantarJulat(data, h, range) {
  const n = data.byteLength;
  const julat = /^bytes=(\d*)-(\d*)$/.exec(range || "");
  if (julat && (julat[1] || julat[2])) {
    let a = julat[1] ? Number(julat[1]) : n - Number(julat[2]);
    const b = julat[1] && julat[2] ? Math.min(Number(julat[2]), n - 1) : n - 1;
    if (a < 0) a = 0;
    if (a >= n || a > b) return new Response(null, { status: 416, headers: { ...h, "Content-Range": `bytes */${n}` } });
    return new Response(data.slice(a, b + 1), { status: 206, headers: { ...h, "Content-Range": `bytes ${a}-${b}/${n}`, "Content-Length": String(b - a + 1) } });
  }
  return new Response(data, { headers: { ...h, "Content-Length": String(n) } });
}

// ---------- alat ----------
// Had muat turun dikira ikut versi fail (kunci KV mengandungi hash): versi baharu ebook memberi 5 muat turun baharu.
const kunciKira = (o, pid, f) => `n:${o}:${pid}:${f.id}:${f.kunci}`;
async function cubaTulis(janji) {
  try { await janji; } catch (e) { console.log("KV gagal ditulis", e && e.message || e); }
}
async function catatLog(env, kunci, baris) {
  try {
    const log = (await env.MUAT_TURUN.get(kunci, "json")) || [];
    log.push({ t: new Date().toISOString(), ...baris });
    await env.MUAT_TURUN.put(kunci, JSON.stringify(log.slice(-30)), { expirationTtl: LOG_SAAT });
  } catch (e) { console.log("log gagal", e && e.message || e); }
}
function bersih(s) {
  return String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}

// teks cap -> hex ASCII panjang tetap (sama panjang dengan placeholder dalam PDF)
function hexCap(teks) {
  const n = DATA.panjang;
  let t = bersih(teks).replace(/[^\x20-\x7e]/g, "?");
  t = t.length > n ? t.slice(0, n) : t.padEnd(n, " ");
  const out = new Uint8Array(n * 2);
  const hex = "0123456789abcdef";
  for (let i = 0; i < n; i++) {
    const c = t.charCodeAt(i);
    out[i * 2] = hex.charCodeAt(c >> 4);
    out[i * 2 + 1] = hex.charCodeAt(c & 15);
  }
  return out;
}

async function kunciHmac(rahsia) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(rahsia), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function tandatangan(rahsia, mesej) {
  const sig = await crypto.subtle.sign("HMAC", await kunciHmac(rahsia), new TextEncoder().encode(mesej));
  return b64url(sig);
}
async function sahkan(rahsia, mesej, s) {
  const jangka = await tandatangan(rahsia, mesej);
  if (jangka.length !== s.length) return false;
  let beza = 0;
  for (let i = 0; i < s.length; i++) beza |= jangka.charCodeAt(i) ^ s.charCodeAt(i);
  return beza === 0;
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { ...KEPALA, "Content-Type": "application/json; charset=utf-8" } });
}
const kepalaHtml = (tajuk) => `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${tajuk} | Adiel Zainal</title><link rel="stylesheet" href="/kecil.css?v=9"></head><body><main class="bingkai">`;
function tiada() {
  const html = kepalaHtml("Halaman tiada") + `<div class="kepala"><a href="/">Adiel Zainal</a><span>404</span></div><h1>Halaman ini tiada.</h1><p class="lead">Pautan mungkin tersalah taip atau sudah ditukar. Cari dari sini:</p><p><a class="btn" href="/pakej">Lihat 4 pakej servis</a></p><p><a class="btn garis" href="/kit">Lihat semua kit</a></p><p><a class="btn garis" href="${WA}" target="_blank" rel="noopener">Tanya di WhatsApp</a></p></main></body></html>`;
  return new Response(html, { status: 404, headers: { "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" } });
}
function halaman(mesej, status) {
  const esc = (x) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const html = kepalaHtml("Muat turun") + `<div class="kepala"><a href="/">Adiel Zainal</a><span>Akses pembeli</span></div><h1>Muat turun</h1><p class="lead">${esc(mesej)}</p><p><a class="btn garis" href="javascript:history.back()">← Kembali</a></p><p><a class="btn garis" href="${WA}" target="_blank" rel="noopener">Mesej saya di WhatsApp</a></p></main></body></html>`;
  return new Response(html, { status, headers: { ...KEPALA, "Content-Type": "text/html; charset=utf-8" } });
}
