#!/usr/bin/env bash
# Salin fail awam sahaja ke dist/ (README, KEPUTUSAN dan alat/ tak diterbitkan).
# Dijalankan oleh Cloudflare Workers Builds pada setiap push (hanya cp, tiada Python).
# Fail produk (PDF, ZIP) TIDAK di sini: ia dalam KV PRODUK, dimuat naik oleh alat/terbit_produk.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist && mkdir -p dist
cp index.html pakej.html geng.html links.html kit.html privasi.html terima-kasih.html terma.html kit-penuh.html hadiah-mula.html tempah-sesi.html config.js app.js akses.js kit-isi.js kit-penuh.js style.css kecil.css _redirects _headers robots.txt sitemap.xml gaya-a.css gaya-a.js hero-a.css cahaya.css cahaya.js pratonton.css intip.js dist/
cp -r aset akses dist/

# SSM + "Hubungi Kami" di footer SEMUA halaman (syarat KYC Bayarcash, 2 Dis 2026).
# Satu sumber: nilai dari config.js, disuntik sebagai HTML statik (nampak walaupun tanpa JS / dengan curl).
#   <!--KAKI-SAH-->  = baris SSM + Hubungi Kami (setiap halaman WAJIB ada; bina gagal kalau tertinggal)
#   <!--HUBUNGI-->   = senarai Hubungi Kami sahaja (badan halaman Terma)
nilai() { sed -n "s/^ *$1: *\"\([^\"]*\)\".*/\1/p" config.js | head -1; }
SYARIKAT=$(nilai syarikat); SSM=$(nilai ssm); EMEL=$(nilai emel); ALAMAT=$(nilai alamat); WA=$(nilai whatsapp)
for v in SYARIKAT SSM EMEL ALAMAT WA; do [ -n "${!v}" ] || { echo "config.js: '$v' kosong (perlu untuk footer KYC)" >&2; exit 1; }; done
n="0${WA#60}"; WA_PAPAR="${n:0:3}-${n:3:4} ${n:7}"
HUB="<p style=\"margin:0\">E-mel: <a href=\"mailto:$EMEL\">$EMEL</a></p><p style=\"margin:0\">WhatsApp: <a href=\"https://wa.me/$WA\" target=\"_blank\" rel=\"noopener\">$WA_PAPAR</a></p><p style=\"margin:0\">Alamat: $ALAMAT</p>"
KAKI="<div class=\"kaki-sah\" style=\"flex-basis:100%;width:100%;font-size:.82rem;line-height:1.6;margin:12px 0 0\"><p style=\"margin:0\">$SYARIKAT · No. Pendaftaran SSM: $SSM</p><p style=\"margin:8px 0 0\"><b>Hubungi Kami</b></p>$HUB</div>"
printf '%s\n' "$KAKI" > dist/.kaki; printf '%s\n' "$HUB" > dist/.hub
for f in dist/*.html dist/akses/*/index.html; do
  grep -q '<!--KAKI-SAH-->' "$f" || { echo "$f: tiada <!--KAKI-SAH--> (footer SSM wajib)" >&2; exit 1; }
  awk 'index($0,"<!--KAKI-SAH-->"){while((getline l < "dist/.kaki")>0) print l; close("dist/.kaki"); next}
       index($0,"<!--HUBUNGI-->"){while((getline l < "dist/.hub")>0) print l; close("dist/.hub"); next} {print}' "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done
rm dist/.kaki dist/.hub
echo "dist/ siap: $(find dist -type f | wc -l) fail"
