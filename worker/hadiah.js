// Hadiah masuk group percuma Geng AI Adiel: Kit MULA penuh, satu tap, tanpa bayar atau e-mel (Adiel, 26 Dis 2026).
// Satu pautan yang sama untuk semua ahli: https://adielzainal.com/hadiah-mula?g=<kod>
// Kod = HMAC(KUNCI, LABEL), 16 aksara hex. Ia tidak disimpan di mana-mana dan tidak ada dalam repo ini (repo awam).
// Tutup pautan lama: tukar LABEL, deploy, kemudian ambil pautan baru.
//
// CARA AMBIL PAUTAN (KUNCI tidak pernah keluar dari Worker): arahan bot untuk pemilik sahaja, dalam worker/geng.js fungsi pemilik():
//   import { pautanHadiah } from "./hadiah.js";
//   if (cmd === "/hadiah") return dm(env, id, "Pautan hadiah Kit MULA:\n\n" + await pautanHadiah(env));
const LABEL = "hadiah-mula-2027";
const KIT = "kit/mula.json";      // tetap: tiada input pengguna boleh memilih kit lain

async function kodHadiah(env) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.KUNCI), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(LABEL));
  return [...new Uint8Array(s)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
}
export const pautanHadiah = async (env) => "https://adielzainal.com/hadiah-mula?g=" + (await kodHadiah(env));

// Pulang { kit } jika kod betul, atau { ralat, status }.
export async function ambilHadiah(env, kod) {
  if (!env.KUNCI || !env.PRODUK) return { ralat: "belum_aktif", status: 503 };
  const betul = await kodHadiah(env), k = String(kod || "").trim().toLowerCase();
  let beza = k.length ^ betul.length;
  for (let i = 0; i < betul.length; i++) beza |= betul.charCodeAt(i) ^ k.charCodeAt(i);   // masa sama walaupun aksara pertama salah
  if (beza) return { ralat: "kod", status: 403 };
  const kit = await env.PRODUK.get(KIT, "json");
  return kit ? { kit } : { ralat: "belum_aktif", status: 503 };
}
