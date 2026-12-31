// Kombo RM39 (item BCL "Kit KOMBO5", Adiel 1 Jan 2027): 5 kit siap pakai pilihan pembeli + 31 kit asas.
// Pilihan dikunci pada no. pesanan dalam D1 (tetapan "kombo:<no. pesanan>"). INSERT OR IGNORE: yang pertama menang,
// jadi dua tab serentak atau notifikasi berulang tidak boleh memberi lebih daripada 5 kit. Jangan padam baris ini: ia akses pembeli.
export const HAD_KOMBO = 5;

// boleh = kit siap pakai yang belum dibeli asing dalam pesanan yang sama.
export const hadPilih = (boleh) => Math.min(HAD_KOMBO, boleh.length);

export async function pilihanKombo(env, pesanan) {
  const r = await env.GENG.prepare("SELECT v FROM tetapan WHERE k=?").bind("kombo:" + pesanan).first();
  return r ? r.v.split(",").filter(Boolean) : null;
}

// Pulang senarai yang tersimpan (mungkin pilihan terdahulu), atau null jika pilihan tidak sah.
export async function simpanKombo(env, pesanan, pilihan, boleh) {
  const p = Array.isArray(pilihan) ? [...new Set(pilihan.map(String))] : [];
  if (p.length !== hadPilih(boleh) || p.length !== pilihan.length || !p.every((x) => boleh.includes(x))) return null;
  await env.GENG.prepare("INSERT OR IGNORE INTO tetapan (k,v) VALUES (?,?)").bind("kombo:" + pesanan, p.join(",")).run();
  return pilihanKombo(env, pesanan);
}
