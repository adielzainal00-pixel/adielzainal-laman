// Geng AI Adiel PRO: pas ahli, bot pintu group Telegram, peringatan dan tamat tempoh (Adiel, 26 Dis 2026: "sistem tu complete").
//
// Aliran: bayar RM49 di BCL -> pas (tetapan D1 "bayaran") -> butang di kit-penuh buka bot dengan kod pas -> START mengikat pas pada SATU akaun
//   Telegram -> bot beri pautan group jenis "minta masuk" -> bot luluskan hanya akaun yang ada pas sah -> peringatan 3 hari sebelum dan pada hari
//   tamat -> 2 hari tangguh -> bot keluarkan. Bayar semula = sambung sendiri.
//
// Tempoh TIDAK disimpan sebagai kiraan yang ditambah; ia dikira semula daripada semua bayaran akaun itu (kiraTamat). Jadi mesej berulang,
// klik dua kali atau pesanan dibatalkan tidak boleh merosakkan tarikh.
// Rahsia: GENG_BOT_TOKEN (wrangler secret, dimasukkan Adiel). Tiada token = laman kekal guna pautan KV "geng/pro".

import { pautanHadiah } from "./hadiah.js";

const HARI = 86400;
const TANGGUH = 2 * HARI;          // selepas tamat, sebelum dikeluarkan
const MYT = 8 * 3600;
const INGAT = 3 * HARI + 15 * 3600;   // tamat 11:59 malam, jadi peringatan keluar 9 pagi, 3 hari sebelum tarikh itu
const LAMAN = "https://adielzainal.com";
const SAMBUNG = LAMAN + "/sambung";
const WA = "https://wa.me/601128209209";
const LARIAN = 4;                  // ahli setiap langkah, setiap larian cron: had 50 query D1 dan 50 fetch satu larian. Bakinya 10 minit kemudian.
const JENIS = ["message", "chat_join_request", "chat_member", "my_chat_member"];
export const MULA_KELAS = Date.parse("2027-01-08T00:00:00+08:00") / 1000;   // kelas pertama. Bayar sebelum ini = 30 hari dikira dari sini (Adiel, 27 Dis 2026)
const GANTI = "MANUAL-GANTI-";     // 7 hari percuma bila satu kelas dibatalkan dan tidak sempat diganti
const NAMA_PRO = /\bgeng ai adiel pro\b/i;

const kini = () => Math.floor(Date.now() / 1000);
const BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
export const tarikh = (t) => { const d = new Date((t + MYT) * 1000); return d.getUTCDate() + " " + BULAN[d.getUTCMonth()] + " " + d.getUTCFullYear(); };
const jamMYT = (t) => new Date((t + MYT) * 1000).getUTCHours();
const hujungHari = (t) => Math.floor((t + MYT) / HARI) * HARI + HARI - 1 - MYT;   // 11:59:59 malam waktu Malaysia

export function kiraTamat(senarai) {
  let t = 0;
  for (const b of [...senarai].sort((a, z) => a.dibayar - z.dibayar)) {
    if (b.batal) continue;
    if (String(b.pesanan || "").startsWith(GANTI)) { if (t) t = hujungHari(t + b.hari * HARI); continue; }   // hanya menambah pada pas yang ada
    const mula = t && b.dibayar <= t + TANGGUH ? t : Math.max(b.dibayar, MULA_KELAS);   // sambung awal atau dalam tangguh: tiada hari hilang
    t = hujungHari(mula + b.hari * HARI);
  }
  return t;
}

// Masa BCL ialah waktu Malaysia tanpa zon ("2026-12-26 14:26:12").
export function masaBCL(s) {
  const m = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)/.exec(String(s || ""));
  const t = !m ? NaN : /Z$|[+-]\d\d:?\d\d$/.test(String(s)) ? Date.parse(s) : Date.parse(m[1] + "T" + m[2] + "+08:00");
  return Number.isFinite(t) ? Math.floor(t / 1000) : 0;
}

// Butiran PRO daripada main_data BCL; null jika pesanan ini tiada item PRO. Kuantiti 2 = 60 hari.
export function dariBCL(m) {
  const i = (m.items || []).filter((x) => x && NAMA_PRO.test(String(x.item || "")));
  if (!i.length) return null;
  const n = i.reduce((a, x) => a + Math.max(1, Math.min(12, parseInt(x.quantity, 10) || 1)), 0);
  const tel = String(m.payer_telephone_number || "").replace(/\D/g, "");
  return { dibayar: masaBCL(m.created_at) || kini(), hari: 30 * n, tel: /^\d{9,15}$/.test(tel) ? tel : "" };
}

// ---------- alat ----------
async function hmac(kunci, teks) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(kunci), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(teks));
  return [...new Uint8Array(s)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const kodPas = async (env, pesanan) => (await hmac(env.KUNCI, "geng-pas|" + pesanan)).slice(0, 32);
const rahsiaHook = (env) => hmac(env.KUNCI, "geng-webhook");
function sama(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const q = (env, sql, ...v) => env.GENG.prepare(sql).bind(...v);
const semua = async (env, sql, ...v) => (await q(env, sql, ...v).all()).results || [];
const ambil = async (env, k) => { const r = await q(env, "SELECT v FROM tetapan WHERE k=?", k).first(); return r ? r.v : ""; };
const letak = (env, k, v) => q(env, "INSERT INTO tetapan (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", k, String(v)).run();

async function tg(env, cara, badan) {
  const r = await fetch((env.TG_API || "https://api.telegram.org") + "/bot" + env.GENG_BOT_TOKEN + "/" + cara, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(badan || {}), signal: AbortSignal.timeout(8000),
  });
  const j = await r.json().catch(() => ({}));
  if (j.ok) return j.result;
  // Group biasa dinaik taraf jadi supergroup: ID bertukar, pautan lama mati.
  const baru = j.parameters && j.parameters.migrate_to_chat_id;
  if (baru) await tukarGroup(env, baru);
  const e = new Error("Telegram " + cara + ": " + (j.error_code || r.status) + " " + (j.description || ""));
  e.kod = j.error_code || r.status;
  throw e;
}
async function tukarGroup(env, id) { await letak(env, "kumpulan", id); await letak(env, "pautan", ""); }

const butang = (...b) => ({ inline_keyboard: b.map(([text, url]) => [{ text, url }]) });
// Hantar mesej peribadi. Pulang false kalau ahli sekat bot (403) atau tak pernah START (400).
async function dm(env, id, text, tanda) {
  try { await tg(env, "sendMessage", { chat_id: id, text, link_preview_options: { is_disabled: true }, ...(tanda ? { reply_markup: tanda } : {}) }); return true; }
  catch (e) { if (e.kod === 403 || e.kod === 400) return false; throw e; }
}
// Beritahu Adiel. jeda > 0: mesej dengan kunci sama tidak diulang dalam tempoh itu.
async function lapor(env, text, kunci, jeda) {
  const p = await ambil(env, "pemilik");
  if (!p) return;
  if (kunci) {
    const lama = Number(await ambil(env, "lapor:" + kunci)) || 0;
    if (kini() - lama < jeda) return;
    await letak(env, "lapor:" + kunci, kini());
  }
  try { await dm(env, p, text); } catch (e) { console.log("lapor gagal", e && e.message); }
}

// ---------- pas ----------
export async function daftar(env, pesanan, b) {
  await q(env, "INSERT OR IGNORE INTO bayaran (pesanan,kod,emel,nama,tel,dibayar,hari) VALUES (?,?,?,?,?,?,?)",
    pesanan, await kodPas(env, pesanan), b.emel || "", b.nama || "", b.tel || "", b.dibayar, b.hari).run();
}

// kecuali = pesanan yang sedang dibatalkan. Kiraan ditulis DULU, tanda batal kemudian: terhenti di tengah = larian seterusnya buat semula.
async function kemasAhli(env, id, nama, kecuali) {
  const b = (await semua(env, "SELECT * FROM bayaran WHERE tg_id=? ORDER BY dibayar", id)).filter((x) => x.pesanan !== kecuali);
  const tamat = kiraTamat(b), akhir = b.filter((x) => !x.batal && x.emel).pop();
  await q(env, `INSERT INTO ahli (tg_id,nama,emel,tamat) VALUES (?,?,?,?) ON CONFLICT(tg_id) DO UPDATE SET
    nama=CASE WHEN excluded.nama<>'' THEN excluded.nama ELSE ahli.nama END, emel=CASE WHEN excluded.emel<>'' THEN excluded.emel ELSE ahli.emel END,
    tamat=excluded.tamat, dikeluarkan=CASE WHEN excluded.tamat=0 AND ahli.tamat<>0 THEN NULL ELSE ahli.dikeluarkan END`,
    id, nama || "", akhir ? akhir.emel : "", tamat).run();
  return tamat;
}
const cariAhli = (env, id) => q(env, "SELECT * FROM ahli WHERE tg_id=?", id).first();
const sah = (a) => !!a && a.tamat > 0 && kini() <= a.tamat + TANGGUH;

// Ikat pas pada satu akaun Telegram. Kemas kini bersyarat (tg_id IS NULL) supaya dua orang serentak tak boleh dapat pas yang sama.
async function tuntut(env, kod, id, nama) {
  const dulu = await q(env, "SELECT tg_id FROM bayaran WHERE kod=? AND dituntut IS NULL AND tg_id<>?", kod, id).first();
  const r = await q(env, "UPDATE bayaran SET tg_id=?, dituntut=? WHERE kod=? AND (tg_id IS NULL OR dituntut IS NULL) AND batal=0", id, kini(), kod).run();
  const b = await q(env, "SELECT * FROM bayaran WHERE kod=?", kod).first();
  if (!b) return { hasil: "tiada" };
  if (b.batal) return { hasil: "batal" };
  if (Number(b.tg_id) !== Number(id)) return { hasil: "dipakai" };
  if (dulu) {   // pas dipadan ikut e-mel kepada akaun lain, tetapi pemegang link sebenar datang menuntut
    await kemasAhli(env, dulu.tg_id, "");
    await lapor(env, `Pas ${b.pesanan} (${b.nama}) dituntut dengan link sebenar, jadi ia berpindah daripada akaun yang dipadan ikut e-mel. Semak dengan /ahli.`);
  }
  if (b.dari) await q(env, "UPDATE bayaran SET tg_id=?, dituntut=? WHERE dari=? AND tg_id IS NULL", id, kini(), b.dari).run();   // tukar akaun: bawa semua bayaran lama sekali
  return { hasil: "ok", baru: !!(r.meta && r.meta.changes), tamat: await kemasAhli(env, id, nama) };
}
// Ahli dah bayar semula tetapi lupa tekan START (dituntut kekal NULL = padanan e-mel sahaja, link sebenar masih boleh menuntut): padankan ikut e-mel sebelum ingatkan atau keluarkan.
async function padanBayaran(env, a) {
  if ((await kemasAhli(env, a.tg_id, "")) > a.tamat) return true;
  if (!a.emel) return false;
  const r = await q(env, "UPDATE bayaran SET tg_id=?, dituntut=NULL WHERE pesanan=(SELECT pesanan FROM bayaran WHERE emel=? AND tg_id IS NULL AND batal=0 AND dari IS NULL AND dibayar>=(SELECT MIN(dibayar) FROM bayaran WHERE tg_id=? AND batal=0) ORDER BY dibayar LIMIT 1)",
    a.tg_id, a.emel, a.tg_id).run();
  if (!(r.meta && r.meta.changes)) return false;
  const t = await kemasAhli(env, a.tg_id, "");
  if (t <= a.tamat) return false;
  await dm(env, a.tg_id, `Terima kasih, bayaran anda diterima ✅\n\nPas PRO disambung sehingga ${tarikh(t)}.`);
  return true;
}

async function pautanMasuk(env) {
  const ada = await ambil(env, "pautan");
  if (ada) return ada;
  const g = await ambil(env, "kumpulan");
  if (!g) return "";
  const r = await tg(env, "createChatInviteLink", { chat_id: Number(g), name: "Pas PRO (bot)", creates_join_request: true });
  await letak(env, "pautan", r.invite_link);
  return r.invite_link;
}

// Untuk /api/kit: apa yang pembeli PRO nampak selepas bayar.
export async function untukPembeli(env, pesanan, rek) {
  const biasa = async () => ({ pro: true, pautan: (await env.PRODUK.get("geng/pro")) || "" });
  if (!env.GENG || !rek.geng) return biasa();
  try {
    const segar = kini() - (Number(await ambil(env, "bcl_ok")) || 0) < 3600;
    await daftar(env, pesanan, { ...rek.geng, dibayar: bilaBayar(rek.geng.dibayar, kini(), segar), emel: rek.emel, nama: rek.nama });
    const [bot, siap] = [await ambil(env, "bot"), await ambil(env, "pautan")];
    const b = await q(env, "SELECT * FROM bayaran WHERE pesanan=?", pesanan).first();
    if (!env.GENG_BOT_TOKEN) return biasa();
    if (!b.batal && (!bot || (!siap && !b.tg_id))) return { pro: true, pautan: "" };
    if (b.batal) return { pro: true, pas: "batal" };
    const a = b.tg_id ? await cariAhli(env, b.tg_id) : null;
    const lama = !a && b.emel ? await semua(env, "SELECT b.* FROM bayaran b JOIN ahli a ON a.tg_id=b.tg_id WHERE a.emel=? AND b.dibayar<=?", b.emel, b.dibayar) : [];
    const t = a ? a.tamat : kiraTamat([...lama, b]);
    return { pro: true, pas: kini() > t + TANGGUH ? "tamat" : b.tg_id ? "aktif" : "baru", tamat: tarikh(t), pautan: `https://t.me/${bot}?start=${b.kod}` };
  } catch (e) { console.log("geng", e && e.stack || e); return biasa(); }   // pangkalan data bermasalah: pembeli tetap dapat kit
}

// ---------- bot ----------
const TEKS = {
  masuk: (t) => `Selamat datang ke Geng AI Adiel PRO 🎉\n\nPas anda sah sehingga ${tarikh(t)}.\n\nTekan butang di bawah, kemudian tekan "Request to Join". Saya terus luluskan.\n\n🔴 Kelas live setiap Jumaat, 9.00 malam. Kelas pertama: 8 Januari 2027.`,
  sambung: (t) => `Terima kasih, pas anda disambung ✅\n\nSah sehingga ${tarikh(t)}.`,
  status: (t) => `Pas PRO anda sah sehingga ${tarikh(t)}.\n\nMahu sambung? Bayar bila-bila masa. Baki hari anda tidak hilang.`,
  tamat: "Pas PRO anda sudah tamat.\n\n31 kit asas kekal milik anda, dan group percuma masih terbuka. Mahu masuk semula? Tekan butang di bawah.",
  tiada: "Hai! Saya penjaga pintu Geng AI Adiel PRO.\n\nSaya belum jumpa pas untuk akaun Telegram ini. Kalau anda sudah bayar, buka semula halaman kit dalam e-mel anda dan tekan butang Telegram di situ.",
  dipakai: "Pas ini sudah digunakan oleh akaun Telegram lain. Satu bayaran untuk satu akaun.\n\nTukar nombor atau akaun? Mesej Adiel dengan no. pesanan anda.",
  batal: "Pas PRO ini telah ditutup. Kalau ini satu kesilapan, mesej Adiel dengan no. pesanan anda.",
  h3: (t) => `Pas PRO anda tamat pada ${tarikh(t)}, lagi ${Math.max(1, Math.floor((t - kini()) / HARI))} hari.\n\nMahu terus ikut kelas Jumaat? Sambung RM49 untuk 30 hari lagi. Baki hari anda tidak hilang.\n\nTidak mahu sambung? Tidak perlu buat apa-apa. Tiada potongan automatik.`,
  h0: (t) => `Pas PRO anda tamat pada ${tarikh(t)}.\n\nSambung dalam masa 2 hari untuk kekal dalam group. Selepas itu, anda keluar dari group PRO sahaja. 31 kit asas dan group percuma tetap ada.`,
  keluar: "Tempoh PRO anda sudah tamat, jadi anda telah keluar dari group PRO.\n\n31 kit asas kekal milik anda, dan group percuma masih terbuka. Terima kasih kerana belajar bersama saya.\n\nMahu masuk semula? Bila-bila masa.",
};
const B_SAMBUNG = ["Sambung RM49", SAMBUNG], B_MASUK_PRO = ["Masuk PRO · RM49", SAMBUNG], B_PERCUMA = ["Group percuma", LAMAN + "/kelas"], B_WA = ["Mesej Adiel di WhatsApp", WA];

export async function hook(req, env) {
  const tolak = new Response("Tiada", { status: 404 });
  if (!env.GENG_BOT_TOKEN || !env.GENG || !env.KUNCI) return tolak;
  if (!sama(req.headers.get("X-Telegram-Bot-Api-Secret-Token") || "", await rahsiaHook(env))) return tolak;
  await terima(env, await req.json());
  return new Response("ok");   // ralat lain -> 502 dari index.js, Telegram hantar semula (semua langkah selamat diulang)
}

export async function terima(env, u) {
  if (u.my_chat_member) return botDitukar(env, u.my_chat_member);
  if (u.chat_join_request) return mintaMasuk(env, u.chat_join_request);
  if (u.chat_member) return ahliBerubah(env, u.chat_member);
  const m = u.message;
  if (!m) return;
  if (m.migrate_to_chat_id && String(m.chat.id) === (await ambil(env, "kumpulan"))) return tukarGroup(env, m.migrate_to_chat_id);
  if (/^\/jaga(@\w+)?$/i.test(String(m.text || "").trim())) return jaga(env, m);
  if (m.chat.type === "private" && m.from && !m.from.is_bot) return peribadi(env, m);
}

// Kemas kini "bot jadi admin" boleh hilang (contoh bot jadi admin sebelum webhook wujud). Adiel taip /jaga dalam group PRO untuk pulihkan.
async function jaga(env, m) {
  if (m.chat.type !== "supergroup" || !m.from || String(m.from.id) !== (await ambil(env, "pemilik"))) return;
  const g = await ambil(env, "kumpulan");
  if (g && g !== String(m.chat.id)) {   // tukar hanya kalau group lama memang sudah tiada (contoh ID lama selepas dinaik taraf)
    const hidup = await tg(env, "getChat", { chat_id: Number(g) }).then(() => true, (e) => e.kod !== 400 && e.kod !== 403);
    if (hidup) return lapor(env, "Bot PRO masih menjaga group lain, jadi /jaga di sini tidak dibuat.");
    await letak(env, "kumpulan", "");
  }
  const saya = await tg(env, "getMe"), x = await tg(env, "getChatMember", { chat_id: m.chat.id, user_id: saya.id });
  await letak(env, "pautan", "");
  return botDitukar(env, { chat: m.chat, from: m.from, new_chat_member: x });
}

const namaTg = (x) => [x.first_name, x.last_name].filter(Boolean).join(" ").slice(0, 80);
const baris = (a) => `${a.nama || "Tanpa nama"} (tamat ${a.tamat ? tarikh(a.tamat) : "ditutup"})`;

async function peribadi(env, m) {
  const id = m.from.id, teks = String(m.text || "").trim(), [arah, ...lagi] = teks.split(/\s+/), cmd = arah.toLowerCase().replace(/@.*$/, "");
  const kod = cmd === "/start" ? lagi[0] || "" : "";
  if (kod) {
    if (String(id) === (await ambil(env, "pemilik"))) {   // Adiel tekan link pelanggan untuk semak: jangan ambil pas orang
      const b = await q(env, "SELECT * FROM bayaran WHERE kod=?", kod).first();
      return dm(env, id, b ? `Ujian berjaya ✅ Pas ${b.pesanan} (${b.nama}) sah sehingga ${tarikh(kiraTamat([b]))}. Pas ini TIDAK diikat pada akaun anda.` : TEKS.tiada);
    }
    const r = /^[a-f0-9]{32}$/.test(kod) ? await tuntut(env, kod, id, namaTg(m.from)) : { hasil: "tiada" };
    if (r.hasil !== "ok") return dm(env, id, TEKS[r.hasil], r.hasil === "tiada" ? butang(B_MASUK_PRO, B_WA) : butang(B_WA));
    const a = await cariAhli(env, id);
    if (!sah(a)) {   // START selepas tempoh habis: jangan ingatkan atau "keluarkan" orang yang memang tak di dalam
      if (!a.dalam) await q(env, "UPDATE ahli SET ingat3=tamat, ingat0=tamat, dikeluarkan=? WHERE tg_id=?", kini(), id).run();
      return dm(env, id, TEKS.tamat, butang(B_MASUK_PRO, B_PERCUMA));
    }
    if (a.dalam && !(await masihDalam(env, id))) a.dalam = 0;
    if (a.dalam) return dm(env, id, r.baru ? TEKS.sambung(a.tamat) : TEKS.status(a.tamat), r.baru ? null : butang(B_SAMBUNG));
    const g = await ambil(env, "kumpulan");
    if (g) await tg(env, "approveChatJoinRequest", { chat_id: Number(g), user_id: id }).catch(() => {});
    const p = await pautanMasuk(env);
    if (r.baru) await lapor(env, `Pas PRO diaktifkan: ${baris(a)}`);
    return dm(env, id, TEKS.masuk(a.tamat), p ? butang(["Masuk group PRO", p]) : butang(B_WA));
  }
  if (String(id) === (await ambil(env, "pemilik")) && cmd !== "/status") return pemilik(env, id, cmd, lagi);
  const a = await cariAhli(env, id);
  if (!a) return dm(env, id, TEKS.tiada, butang(B_MASUK_PRO, B_PERCUMA, B_WA));
  if (!sah(a)) return dm(env, id, TEKS.tamat, butang(B_MASUK_PRO, B_PERCUMA));
  const p = a.dalam ? "" : await pautanMasuk(env);
  return dm(env, id, TEKS.status(a.tamat), p ? butang(["Masuk group PRO", p], B_SAMBUNG) : butang(B_SAMBUNG));
}

// Rekod "dalam" boleh ketinggalan kalau kemas kini keluar dan masuk sampai terbalik.
async function masihDalam(env, id) {
  const g = await ambil(env, "kumpulan");
  if (!g) return false;
  const x = await tg(env, "getChatMember", { chat_id: Number(g), user_id: id }).catch(() => null);
  if (!x || didalam(x)) return true;
  await q(env, "UPDATE ahli SET dalam=0 WHERE tg_id=?", id).run();
  return false;
}

const BANTU = "Arahan untuk Adiel:\n/ahli : senarai ahli dan tarikh tamat\n/pas NAMA HARI : buat pas percuma, contoh /pas Ruzana 30\n/pindah PESANAN : ahli tukar akaun Telegram\n/batal PESANAN : tutup pas (contoh selepas refund)\n/ganti : kelas batal dan tak sempat diganti, beri 7 hari kepada semua ahli\n/hadiah : link hadiah Kit MULA untuk group percuma";
async function pemilik(env, id, cmd, v) {
  if (cmd === "/ahli") {
    const a = await semua(env, "SELECT * FROM ahli WHERE tamat+?>=? ORDER BY tamat LIMIT 1000", TANGGUH, kini());
    const n = await semua(env, "SELECT nama,pesanan FROM bayaran WHERE tg_id IS NULL AND batal=0 AND MAX(dibayar,?)+hari*86400>? LIMIT 200", MULA_KELAS, kini());
    const garis = [`Ahli PRO aktif: ${a.length}`, ...a.map((x) => "• " + baris(x) + (x.dalam ? "" : ", belum masuk group")), ...(n.length ? ["", `Ada pas tapi belum START: ${n.length}`, ...n.map((x) => "• " + x.nama + " " + x.pesanan)] : [])];
    for (let i = 0, t = ""; i <= garis.length; i++) {
      if (i === garis.length || t.length + garis[i].length > 3500) { if (t) await dm(env, id, t); t = ""; }
      if (i < garis.length) t += (t ? "\n" : "") + garis[i];
    }
    return;
  }
  if (cmd === "/hadiah") return dm(env, id, "Link hadiah Kit MULA. Sama untuk semua ahli, tampal dalam group percuma:\n\n" + (await pautanHadiah(env)));
  if (cmd === "/ganti") return ganti(env, id, /^ya$/i.test(v[0] || ""));
  if (cmd === "/pas") {
    const h = /^\d{1,3}$/.test(v[v.length - 1] || "") ? Number(v.pop()) : 30, nama = v.join(" ").slice(0, 60);
    if (!nama || h < 1 || h > 366) return dm(env, id, "Tulis begini: /pas Ruzana 30");
    const pesanan = "MANUAL-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    await daftar(env, pesanan, { nama, dibayar: kini(), hari: h });
    return dm(env, id, `Pas untuk ${nama}, ${h} hari bermula ${kini() < MULA_KELAS ? tarikh(MULA_KELAS) : "hari ini"}. Hantar link ini kepada orang itu sahaja (sah untuk satu akaun):\n\nhttps://t.me/${await ambil(env, "bot")}?start=${await kodPas(env, pesanan)}\n\nRujukan: ${pesanan}`);
  }
  if (cmd === "/pindah" || cmd === "/batal") {
    const b = await q(env, "SELECT * FROM bayaran WHERE pesanan=?", String(v[0] || "").toUpperCase()).first();
    if (!b) return dm(env, id, "Tak jumpa pesanan itu. Tulis begini: " + cmd + " NO-PESANAN");
    if (cmd === "/batal") {
      if (b.tg_id) await kemasAhli(env, b.tg_id, "", b.pesanan);
      await q(env, "UPDATE bayaran SET batal=2 WHERE pesanan=?", b.pesanan).run();   // 2 = ditutup Adiel, tidak dibuka semula oleh BCL
    }
    else await q(env, "UPDATE bayaran SET tg_id=NULL, dituntut=NULL, diberitahu=0, dari=COALESCE(tg_id,dari) WHERE " + (b.tg_id ? "tg_id=?" : "pesanan=?"), b.tg_id || b.pesanan).run();
    if (b.tg_id) { await kemasAhli(env, b.tg_id, ""); await keluarkanTamat(env); }
    return dm(env, id, cmd === "/batal" ? `Pas ${b.pesanan} (${b.nama}) ditutup.` : `Pas ${b.nama} dilepaskan daripada akaun lama. Hantar link ini kepada akaun barunya:\n\nhttps://t.me/${await ambil(env, "bot")}?start=${b.kod}`);
  }
  return dm(env, id, BANTU);
}

// Kelas Jumaat terakhir yang masanya sudah berlalu (9.30 malam); 0 jika belum ada.
function kelasLepas(t) {
  const h = Math.floor((t + MYT) / HARI), undur = (new Date(h * HARI * 1000).getUTCDay() + 2) % 7;
  let k = (h - undur) * HARI - MYT + 21.5 * 3600;
  if (k > t) k -= 7 * HARI;
  return k >= MULA_KELAS ? k : 0;
}
// Beri 7 hari kepada semua ahli aktif, sekali untuk setiap kelas. Ahli yang tamat selepas kelas itu pun dapat, sebab kelas itu hak mereka.
// Yang sudah bayar tetapi belum START: hari ditambah pada pasnya; pas sambungan milik ahli sedia ada tidak ditambah dua kali.
async function ganti(env, id, buat) {
  const t = kini(), k = kelasLepas(t);
  if (!k) return dm(env, id, "Belum ada kelas untuk diganti. Kelas pertama: " + tarikh(MULA_KELAS) + ".");
  const kunci = "ganti:" + new Date((k + MYT) * 1000).toISOString().slice(0, 10), had = Math.min(k, t - TANGGUH), nama = "Jumaat, " + tarikh(k);
  const belum = `SELECT MAX(pesanan) FROM bayaran WHERE tg_id IS NULL AND batal=0 AND pesanan NOT LIKE 'MANUAL-GANTI-%'
    AND (emel='' OR emel NOT IN (SELECT emel FROM ahli WHERE tamat>=?)) GROUP BY COALESCE(dari,pesanan) HAVING MAX(MIN(dibayar),?)+SUM(hari)*86400>?`;
  const ahli = await semua(env, "SELECT tg_id,dalam,dikeluarkan FROM ahli WHERE tamat>0 AND tamat>=?", had);
  if (await ambil(env, kunci)) { await kiraSemula(env, kunci); return dm(env, id, `7 hari untuk kelas ${nama} sudah diberi. Tiada hari ditambah lagi.`); }
  const n = (await semua(env, belum, had, MULA_KELAS, t)).length;
  if (!buat) return dm(env, id, `Kelas ${nama} batal dan tak sempat diganti?\n\nSaya akan tambah 7 hari kepada ${ahli.length} ahli` + (n ? `, dan ${n} orang yang dah bayar tapi belum START` : "") + ".\n\nTak boleh diundur. Kalau betul, taip:\n/ganti YA");
  // Satu transaksi: semua jadi, atau tiada satu pun. Kunci mesti dimasukkan dahulu; dua arahan serentak = yang kedua gagal tanpa menambah apa-apa.
  try {
    await env.GENG.batch([
      q(env, "INSERT INTO tetapan (k,v) VALUES (?,?)", kunci, String(t)),
      q(env, "UPDATE bayaran SET hari=hari+7 WHERE pesanan IN (" + belum + ")", had, MULA_KELAS, t),
      q(env, "INSERT INTO bayaran (pesanan,kod,nama,dibayar,hari,tg_id,dituntut) SELECT ?||tg_id, lower(hex(randomblob(16))), nama, ?, 7, tg_id, ? FROM ahli WHERE tamat>0 AND tamat>=?", GANTI + kunci.slice(6) + "-", t, t, had),
    ]);
  } catch (e) { if (!(await ambil(env, kunci))) throw e; }
  await kiraSemula(env, kunci);
  const luar = ahli.filter((a) => !a.dalam && a.dikeluarkan).length;
  return dm(env, id, `Siap ✅ 7 hari ditambah kepada ${ahli.length} ahli` + (n ? ` dan ${n} orang yang belum START` : "") + ` untuk kelas ${nama}.` +
    (luar ? `\n\n${luar} orang sudah keluar dari group. Mereka boleh masuk semula: taip /status kepada bot ini.` : "") + "\n\nBeritahu ahli dalam group PRO.");
}
// Kira semula tarikh tamat semua ahli yang dapat 7 hari itu, dalam dua bacaan dan satu tulisan sahaja (had query Cloudflare).
async function kiraSemula(env, kunci) {
  const s = new Map(), awal = GANTI + kunci.slice(6) + "-";
  for (const b of await semua(env, "SELECT pesanan,dibayar,hari,batal,tg_id FROM bayaran WHERE tg_id IN (SELECT tg_id FROM bayaran WHERE substr(pesanan,1,?)=?) ORDER BY dibayar", awal.length, awal)) s.set(b.tg_id, [...(s.get(b.tg_id) || []), b]);
  const j = JSON.stringify(Object.fromEntries([...s].map(([i, b]) => [i, kiraTamat(b)])));
  await q(env, "UPDATE ahli SET tamat=(SELECT value FROM json_each(?) WHERE key=CAST(ahli.tg_id AS TEXT)) WHERE CAST(tg_id AS TEXT) IN (SELECT key FROM json_each(?))", j, j).run();
}

async function mintaMasuk(env, r) {
  if (String(r.chat.id) !== (await ambil(env, "kumpulan"))) return;
  const v = { chat_id: r.chat.id, user_id: r.from.id };
  let a = await cariAhli(env, r.from.id);
  if (a && !sah(a) && (await padanBayaran(env, a))) a = await cariAhli(env, r.from.id);   // dah bayar semula, lupa START
  const boleh = sah(a);
  try { await tg(env, boleh ? "approveChatJoinRequest" : "declineChatJoinRequest", v); }
  catch (e) {
    if (e.kod !== 400) throw e;
    if (!/already|requester_missing/i.test(e.message)) await lapor(env, `⚠️ Tak dapat jawab permintaan masuk ${boleh ? baris(a) : namaTg(r.from)}: ${e.message}`, "minta-" + r.from.id, HARI);
  }
  if (!boleh) await dm(env, r.user_chat_id || r.from.id, a ? TEKS.tamat : TEKS.tiada, butang(B_MASUK_PRO, B_PERCUMA, B_WA));
}

const didalam = (x) => ["creator", "administrator", "member"].includes(x.status) || (x.status === "restricted" && x.is_member);
async function ahliBerubah(env, c) {
  if (String(c.chat.id) !== (await ambil(env, "kumpulan"))) return;
  const x = c.new_chat_member, u = x.user;
  if (u.is_bot || x.status === "creator" || x.status === "administrator") return;
  if (!didalam(x)) { await q(env, "UPDATE ahli SET dalam=0 WHERE tg_id=?", u.id).run(); return; }
  let a = await cariAhli(env, u.id);
  if (!sah(a) && !didalam(c.old_chat_member) && String(c.from.id) === (await ambil(env, "pemilik")) && c.from.id !== u.id) {
    // Adiel sendiri yang tambah orang ini: beri pas 30 hari supaya tempohnya tetap dikira.
    const p = "MANUAL-TG" + u.id + "-" + kini();
    await daftar(env, p, { nama: namaTg(u), dibayar: kini(), hari: 30 });
    await tuntut(env, await kodPas(env, p), u.id, namaTg(u));
    a = await cariAhli(env, u.id);
    await lapor(env, `Anda tambah ${namaTg(u)} ke group PRO. Saya beri pas 30 hari, sampai ${tarikh(a.tamat)}. Rujukan: ${p}`);
  }
  if (sah(a)) { await q(env, "UPDATE ahli SET dalam=1, dikeluarkan=NULL WHERE tg_id=?", u.id).run(); return; }
  await buang(env, c.chat.id, u.id);
  await dm(env, u.id, TEKS.tiada, butang(B_MASUK_PRO, B_PERCUMA, B_WA));
  await lapor(env, `${namaTg(u)} masuk group PRO tanpa pas, jadi saya keluarkan.`);
}
async function buang(env, chat, id) {
  await tg(env, "banChatMember", { chat_id: Number(chat), user_id: id, until_date: kini() + 60 });
  await tg(env, "unbanChatMember", { chat_id: Number(chat), user_id: id, only_if_banned: true });   // supaya boleh masuk semula selepas bayar
}

async function botDitukar(env, c) {
  const g = await ambil(env, "kumpulan"), tuan = String(c.from.id) === (await ambil(env, "pemilik")), x = c.new_chat_member;
  if (c.chat.type === "private") return;
  if (g && g !== String(c.chat.id)) {
    if (tuan) { if (didalam(x)) await lapor(env, `Bot PRO sedang menjaga group lain, jadi "${c.chat.title}" tidak dijaga. Kalau ini group PRO yang betul, taip /jaga di situ.`); }
    else if (didalam(x)) await tg(env, "leaveChat", { chat_id: c.chat.id }).catch(() => {});
    return;
  }
  if (!g && !tuan) { if (didalam(x)) await lapor(env, `Bot PRO ditambah ke "${c.chat.title}" oleh akaun lain, jadi ia keluar.`); if (didalam(x)) await tg(env, "leaveChat", { chat_id: c.chat.id }).catch(() => {}); return; }
  if (x.status !== "administrator") {
    if (g) await letak(env, "pautan", "");   // link bot mati bila ia hilang kuasa; dibuat semula bila jadi admin
    if (g) await lapor(env, "⚠️ Bot PRO bukan lagi admin dalam group PRO. Pintu tidak dijaga. Jadikan bot admin semula.");
    return;
  }
  const kurang = [["can_invite_users", "Invite Users via Link"], ["can_restrict_members", "Ban Users"]].filter(([k]) => !x[k]).map(([, n]) => n);
  if (kurang.length) return lapor(env, "Bot dah masuk group, tapi kuasa ini belum dihidupkan: " + kurang.join(", ") + ".");
  if (!g) await tukarGroup(env, c.chat.id);
  await pautanMasuk(env);
  await lapor(env, `Bot PRO sudah menjaga group "${c.chat.title}" ✅\n\n${BANTU}`, "jaga", 60);
}

// ---------- cron (setiap 10 minit) ----------
export async function berkala(env) {
  if (!env.GENG) return;
  const langkah = env.GENG_BOT_TOKEN ? { pasang, segerakBCL, ingatkan, keluarkanTamat, belumMasuk, audit, mingguan, kemasLama } : { segerakBCL };
  for (const [n, f] of Object.entries(langkah)) {
    try { await f(env); }
    catch (e) { console.log("geng cron", n, e && e.stack || e); if (env.GENG_BOT_TOKEN) await lapor(env, `⚠️ Sistem PRO: langkah "${n}" gagal. ${String(e && e.message || e).slice(0, 200)}`, "ralat-" + n, 6 * 3600).catch(() => {}); }
  }
}

const NAMA_BOT = "Penjaga Pintu PRO";
// Pastikan webhook, nama bot dan menu betul. Token tidak pernah keluar dari Worker.
async function pasang(env) {
  const url = LAMAN + "/api/geng/bot", i = await tg(env, "getWebhookInfo"), versi = "3-" + (await hmac(env.KUNCI, "geng-versi")).slice(0, 8);   // KUNCI bertukar = pasang semula
  if (i.url !== url || JENIS.some((x) => !(i.allowed_updates || []).includes(x)) || (await ambil(env, "versi")) !== versi) {
    const saya = await tg(env, "getMe");
    await letak(env, "bot", saya.username);
    await tg(env, "setMyDescription", { description: "Penjaga pintu Geng AI Adiel PRO. Tekan START untuk masuk group atau semak tarikh tamat pas anda." });
    await tg(env, "setMyCommands", { commands: [{ command: "status", description: "Semak tarikh tamat pas PRO" }] });
    const p = await ambil(env, "pemilik");
    if (p) await tg(env, "setMyCommands", { scope: { type: "chat", chat_id: Number(p) }, commands: [["ahli", "Senarai ahli PRO"], ["pas", "Buat pas: /pas NAMA HARI"], ["pindah", "Ahli tukar akaun"], ["batal", "Tutup pas"], ["ganti", "Kelas batal: 7 hari untuk semua"], ["hadiah", "Link hadiah Kit MULA"], ["status", "Semak pas sendiri"]].map(([command, description]) => ({ command, description })) }).catch(() => {});
    await tg(env, "setWebhook", { url, secret_token: await rahsiaHook(env), allowed_updates: JENIS, max_connections: 10 });
    await letak(env, "versi", versi);
  }
  // Nama bot lain daripada nama group, supaya dua chat tidak nampak sama (Adiel, 27 Dis). Gagal = cuba lagi pusingan seterusnya.
  if ((await ambil(env, "nama")) !== NAMA_BOT) await tg(env, "setMyName", { name: NAMA_BOT }).then(() => letak(env, "nama", NAMA_BOT)).catch((e) => console.log("geng nama", e && e.message));
  if (!(await ambil(env, "kumpulan"))) await lapor(env, "⚠️ Bot PRO belum kenal group PRO, jadi pembeli belum boleh masuk. Taip /jaga dalam group PRO.", "tiada-group", HARI);
  else if (!(await ambil(env, "pautan"))) await pautanMasuk(env);
  if (i.pending_update_count > 50 || kini() - (i.last_error_date || 0) < 1200) await lapor(env, `⚠️ Bot PRO: ${i.pending_update_count} mesej tersangkut. ${i.last_error_message || ""}`, "webhook", 6 * 3600);
}

// BCL hanya beri tarikh pesanan DIBUAT. Pesanan yang dibuat awal tetapi baru dibayar (kita semak setiap 10 minit) dikira dari sekarang,
// supaya pembeli tidak hilang hari. Lebih 14 hari = pesanan lama yang didaftar semula, guna tarikh asal.
function bilaBayar(dibuat, t, segar) { const beza = t - dibuat; return segar && beza > HARI / 2 && beza < 14 * HARI ? t : dibuat; }

// Baca pesanan terbaru BCL supaya pembeli yang tutup halaman selepas bayar tetap dapat pas, dan pesanan yang dibatalkan ditutup.
async function segerakBCL(env) {
  if (!env.BCL_TOKEN || !env.KUNCI) return;
  const asas = (env.BCL_API || "https://api.bcl.my/v1").replace(/\/$/, "");
  const baca = async (l) => {
    const r = await fetch(asas + l, { headers: { Authorization: "Bearer " + env.BCL_TOKEN, Accept: "application/json", "User-Agent": "AdielZainalLaman/1.0 (+https://adielzainal.com)" }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error("BCL " + r.status);
    return (await r.json()).data;
  };
  const pro = ((await baca("/transactions?per_page=100&page=1")) || []).filter((x) => NAMA_PRO.test(JSON.stringify(x.items || "")));
  const t = kini(), ada = new Map((await semua(env, "SELECT pesanan,batal,tg_id,nama FROM bayaran")).map((x) => [x.pesanan, x]));
  const nota = new Map((await semua(env, "SELECT k,v FROM tetapan WHERE k LIKE 'tolak:%' OR k LIKE 'ragu:%'")).map((x) => [x.k, Number(x.v)]));
  const segar = t - (Number(await ambil(env, "bcl_ok")) || 0) < 3600;
  const kerja = pro.map((x) => ({ no: String(x.order_number || "").toUpperCase(), jaya: x.status === "success" || Number(x.status) === 3 }))
    .filter(({ no, jaya }) => { const b = ada.get(no); return no && !nota.has("tolak:" + no) && (b ? b.batal !== 2 && jaya !== !b.batal : jaya); });
  // Pesanan yang sudah hilang daripada 100 terbaru: semak dua pas aktif setiap larian, bergilir.
  const nampak = new Set(pro.map((x) => String(x.order_number || "").toUpperCase()));
  const aktif = (await semua(env, "SELECT pesanan FROM bayaran WHERE batal=0 AND pesanan NOT LIKE 'MANUAL-%' AND MAX(dibayar,?)+hari*86400>? ORDER BY pesanan", MULA_KELAS, t)).map((x) => x.pesanan).filter((x) => !nampak.has(x));
  for (let i = 0; i < Math.min(2, aktif.length); i++) kerja.push({ no: aktif[(Math.floor(t / 600) * 2 + i) % aktif.length], ulang: true });
  let baki = LARIAN, habis = true;
  const tutup = [];
  for (const { no, ulang } of kerja) {
    if (baki-- <= 0) { habis = habis && !!ulang; continue; }
    const b = ada.get(no);
    let m;
    try { m = ((await baca("/transactions/" + encodeURIComponent(no))) || {}).main_data; } catch (e) { console.log("BCL butiran", e && e.message); }
    if (!m) {   // butiran tak dapat dibaca: tahan pembuangan ahli sampai 24 jam, selepas itu jangan biar satu pesanan rosak menghentikan semuanya
      if (ulang) continue;
      const mula = nota.get("ragu:" + no) || t;
      if (!nota.has("ragu:" + no)) await letak(env, "ragu:" + no, t);
      if (t - mula < HARI) habis = false;
      await lapor(env, `⚠️ Butiran pesanan ${no} tak dapat dibaca daripada BCL. Semak dalam BCL.`, "ragu-" + no, HARI);
      continue;
    }
    const lunas = (m.is_paid === true || m.is_paid === 1) && Number(m.status) === 3, live = (m.transaction_type || "live") === "live", g = dariBCL(m);
    if (!b) {
      if (!live || !g || g.dibayar + g.hari * HARI <= t - 30 * HARI) await letak(env, "tolak:" + no, t);   // ujian, bukan PRO atau lama: jangan semak lagi
      else if (lunas) await daftar(env, no, { ...g, dibayar: bilaBayar(g.dibayar, t, segar), emel: String(m.payer_email || "").trim().toLowerCase(), nama: String(m.payer_name || "").trim().slice(0, 80) });
    } else if (b.batal && lunas) {
      await q(env, "UPDATE bayaran SET batal=0 WHERE pesanan=?", no).run();
      if (b.tg_id) await kemasAhli(env, b.tg_id, "");
      await lapor(env, `Pesanan ${no} (${b.nama}) dibayar semula di BCL, jadi pas PRO dibuka semula.`);
    } else if (!b.batal && !lunas) tutup.push(b);
  }
  // Lebih 3 pesanan "batal" serentak lebih mungkin bermaksud BCL menukar formatnya: jangan tutup apa-apa, tanya Adiel.
  if (tutup.length > 3) await lapor(env, `⚠️ BCL kata ${tutup.length} pesanan PRO dibatalkan serentak. Saya tak tutup apa-apa. Semak BCL; guna /batal kalau betul.`, "banyak-batal", HARI / 2);
  else for (const b of tutup) {
    if (b.tg_id) await kemasAhli(env, b.tg_id, "", b.pesanan);
    await q(env, "UPDATE bayaran SET batal=1 WHERE pesanan=?", b.pesanan).run();
    await lapor(env, `Pesanan ${b.pesanan} (${b.nama}) dibatalkan di BCL, jadi pas PRO ditutup.`);
  }
  if (habis) await letak(env, "bcl_ok", kini());
}

async function ingatkan(env) {
  const t = kini(), j = jamMYT(t);
  if (j < 9 || j >= 21) return;      // tiada mesej lewat malam
  for (const a of await semua(env, "SELECT * FROM ahli WHERE tamat>0 AND tamat-?<? AND ingat0<>tamat AND (tamat-?<? OR ingat3<>tamat) ORDER BY tamat LIMIT ?", t, INGAT, t, HARI, LARIAN)) {
    if (await padanBayaran(env, a)) continue;
    const akhir = a.tamat - t < HARI;
    const sampai = await dm(env, a.tg_id, (akhir ? TEKS.h0 : TEKS.h3)(a.tamat), butang(B_SAMBUNG));
    await q(env, akhir ? "UPDATE ahli SET ingat3=tamat, ingat0=tamat, ingat0_masa=? WHERE tg_id=?" : "UPDATE ahli SET ingat3=tamat WHERE ?>0 AND tg_id=?", t, a.tg_id).run();
    if (!sampai) await lapor(env, `${baris(a)} sekat bot, jadi peringatan tak sampai. Kalau perlu, mesej sendiri.`, "sekat-" + a.tg_id, 5 * HARI);
  }
}

// Keluar hanya jika: tamat + 2 hari, DAN peringatan akhir sudah dihantar sekurang-kurangnya 24 jam lalu (cron pernah terhenti = ahli tetap diberi masa).
// BCL tak dapat dibaca lebih 3 jam: tiada siapa dikeluarkan, sebab mungkin ada yang sudah bayar semula.
// tamat = 0 (pesanan dibatalkan atau dipindah): keluar terus.
async function keluarkanTamat(env) {
  const t = kini(), g = await ambil(env, "kumpulan");
  if (!g) return;
  const bclOk = t - (Number(await ambil(env, "bcl_ok")) || 0) < 3 * 3600;
  if (!bclOk) await lapor(env, "⚠️ BCL tak dapat dibaca lebih 3 jam. Ahli yang tamat belum dikeluarkan sampai ia pulih.", "bcl-lama", HARI / 2);
  for (const a of await semua(env, "SELECT * FROM ahli WHERE (dikeluarkan IS NULL OR dikeluarkan<tamat) AND (tamat=0 OR (tamat+?<? AND ingat0=tamat AND ingat0_masa+?<?)) LIMIT ?", TANGGUH, t, HARI, t, LARIAN)) {
    if (a.tamat ? !bclOk || (await padanBayaran(env, a)) : (await kemasAhli(env, a.tg_id, "")) > 0) continue;
    const x = await tg(env, "getChatMember", { chat_id: Number(g), user_id: a.tg_id }).catch((e) => { if (e.kod === 400 && /user not found|participant/i.test(e.message)) return { status: "left" }; throw e; });
    if (x.status === "creator" || x.status === "administrator") { await q(env, "UPDATE ahli SET dikeluarkan=? WHERE tg_id=?", t, a.tg_id).run(); continue; }   // Adiel atau admin: jangan sentuh
    try { if (didalam(x)) await buang(env, g, a.tg_id); }
    catch (e) {
      { await lapor(env, `⚠️ Tak dapat keluarkan ${baris(a)}: ${e.message}`, "buang-" + a.tg_id, HARI); continue; }
    }
    await dm(env, a.tg_id, a.tamat ? TEKS.keluar : TEKS.batal, a.tamat ? butang(B_MASUK_PRO, B_PERCUMA) : butang(B_WA));   // gagal sementara: larian seterusnya hantar semula
    await q(env, "UPDATE ahli SET dalam=0, dikeluarkan=? WHERE tg_id=?", t, a.tg_id).run();
    await lapor(env, `Keluar dari PRO: ${baris(a)}`);
  }
}

// Dah bayar tetapi 24 jam belum masuk: Adiel boleh terus WhatsApp.
async function belumMasuk(env) {
  const t = kini(), j = jamMYT(t);
  if (j < 9 || j >= 21) return;
  for (const b of await semua(env, "SELECT * FROM bayaran WHERE tg_id IS NULL AND batal=0 AND diberitahu=0 AND dibayar+?<? AND dibayar+hari*86400>? LIMIT 3", HARI, t, t)) {
    // Ahli sedia ada yang bayar awal: disambung sendiri bila hampir tamat, tak perlu kacau.
    const a = b.emel ? await q(env, "SELECT * FROM ahli WHERE emel=?", b.emel).first() : null;
    if (!sah(a)) await lapor(env, `${b.nama || "Pembeli"} dah bayar PRO (${b.pesanan}) tapi belum masuk group.` + (b.tel ? `\nWhatsApp: https://wa.me/${b.tel}` : "") + `\nLink pas: https://t.me/${await ambil(env, "bot")}?start=${b.kod}`);
    await q(env, "UPDATE bayaran SET diberitahu=1 WHERE pesanan=?", b.pesanan).run();
  }
}

// Sekali sehari: kepala dalam group mesti sama dengan pas sah + admin.
async function audit(env) {
  const g = await ambil(env, "kumpulan"), hari = tarikh(kini());
  if (!g || jamMYT(kini()) < 10 || (await ambil(env, "audit")) === hari) return;
  const n = await tg(env, "getChatMemberCount", { chat_id: Number(g) }), adm = await tg(env, "getChatAdministrators", { chat_id: Number(g) });
  const ada = Number((await q(env, "SELECT COUNT(*) n FROM ahli WHERE dalam=1").first()).n);
  const botAdmin = adm.some((x) => x.user.is_bot), lebih = n - ada - adm.length - (botAdmin ? 0 : 1);
  await letak(env, "audit", hari);
  if (lebih > 0) await lapor(env, `⚠️ Ada ${lebih} orang dalam group PRO yang tiada dalam rekod pas. Buka senarai ahli dan semak dengan /ahli.`, "audit", HARI / 2);
}

async function mingguan(env) {
  const t = kini(), d = new Date((t + MYT) * 1000), hari = tarikh(t);
  if (d.getUTCDay() !== 1 || d.getUTCHours() < 9 || (await ambil(env, "mingguan")) === hari) return;
  const n = async (s, ...v) => Number((await q(env, "SELECT COUNT(*) n FROM " + s, ...v).first()).n);
  const aktif = await n("ahli WHERE tamat>?", t), baru = await n("bayaran WHERE batal=0 AND pesanan NOT LIKE 'MANUAL-GANTI-%' AND dibayar>?", t - 7 * HARI), tamat = await n("ahli WHERE tamat>? AND tamat<?", t, t + 7 * HARI), keluar = await n("ahli WHERE dikeluarkan>?", t - 7 * HARI);
  await letak(env, "mingguan", hari);
  await lapor(env, `Geng PRO minggu ini\n• Ahli aktif: ${aktif}\n• Bayaran 7 hari lepas: ${baru}\n• Tamat dalam 7 hari: ${tamat}\n• Keluar 7 hari lepas: ${keluar}`);
}

// Rekod dipadam 12 bulan selepas tamat (sama seperti privasi.html).
async function kemasLama(env) {
  const had = kini() - 365 * HARI;
  await q(env, "DELETE FROM bayaran WHERE dibayar+hari*86400<? AND (tg_id IS NULL OR tg_id IN (SELECT tg_id FROM ahli WHERE tamat<?))", had, had).run();
  await q(env, "DELETE FROM tetapan WHERE (k LIKE 'lapor:%' OR k LIKE 'ragu:%' OR k LIKE 'tolak:%') AND CAST(v AS INTEGER)<?", kini() - 60 * HARI).run();
  await q(env, "DELETE FROM ahli WHERE tamat<? AND dikeluarkan IS NOT NULL AND dikeluarkan<?", had, had).run();
}
