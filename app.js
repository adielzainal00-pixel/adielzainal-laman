(function () {
  "use strict";
  var C = window.LAMAN || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rm = function (n) { return "RM" + Number(n).toLocaleString("en-MY"); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  // ---------- 0. Pemuat pendek: sekali setiap sesi, ±1 saat, boleh langkau ----------
  (function () {
    var p = $("#pemuat");
    if (!p) return;
    // Skrip kecil selepas #pemuat dalam index.html dah putuskan sama ada pemuat dipapar (tiada kelipan)
    if (p.hidden) { p.remove(); return; }
    try { sessionStorage.setItem("pemuat", "1"); } catch (e) {}
    var nilai = $("#pemuat-nilai"), mula = performance.now(), TEMPOH = 1000, habis = false;
    var tutup = function () {
      if (habis) return; habis = true;
      p.classList.add("keluar");
      document.documentElement.classList.remove("memuat");
      setTimeout(function () { p.remove(); }, 600);
    };
    p.addEventListener("click", tutup);
    setTimeout(tutup, TEMPOH + 400);   // tetap tutup walaupun requestAnimationFrame diperlahankan (tab latar)
    (function detik(t) {
      var k = Math.min(1, (t - mula) / TEMPOH);
      nilai.textContent = Math.round(k * 100);
      if (k < 1 && !habis) requestAnimationFrame(detik); else setTimeout(tutup, 150);
    })(mula);
  })();

  // ---------- 1. Platform asal pelawat (?dari=tiktok, /tt, utm_source) ----------
  var NAMA_PLATFORM = { t: "Threads", threads: "Threads", ig: "Instagram", instagram: "Instagram",
    tt: "TikTok", tiktok: "TikTok", fb: "Facebook", facebook: "Facebook", wa: "WhatsApp", yt: "YouTube" };
  var dari = "";
  try {
    var q = new URLSearchParams(location.search);
    var mentah = (q.get("dari") || q.get("utm_source") || "").toLowerCase().trim();
    if (mentah) {
      dari = NAMA_PLATFORM[mentah] || mentah.charAt(0).toUpperCase() + mentah.slice(1, 20);
      try { sessionStorage.setItem("dari", dari); } catch (e) {}
    } else {
      try { dari = sessionStorage.getItem("dari") || ""; } catch (e) {}
    }
  } catch (e) {}
  if (dari && $("#dari")) {
    var chip = $("#dari");
    chip.textContent = "Salam Kejayaan 😊";
    chip.hidden = false;
  }

  // ---------- 2. Pautan WhatsApp (nombor dari config, asal pelawat dilampirkan) ----------
  var H = C.hubungi || { jenis: "whatsapp" };
  var viaIG = H.jenis === "instagram" && H.pautan;
  function waLink(teks) {
    if (viaIG) return H.pautan;
    var t = teks + (dari ? "\n\n(dari " + dari + ")" : "");
    var no = String(C.whatsapp || "").replace(/\D/g, "");
    return "https://wa.me/" + no + "?text=" + encodeURIComponent(t);
  }
  function luar(a) { a.target = "_blank"; a.rel = "noopener"; }
  function pasangWa(root) {
    $$("[data-wa]", root).forEach(function (a) { a.href = waLink(a.getAttribute("data-wa")); luar(a); });
  }

  // ---------- 3. Teks umum & sosial ----------
  $$("[data-isi]").forEach(function (el) { var k = el.getAttribute("data-isi"); if (C[k]) el.textContent = C[k]; });
  var S = C.sosial || {};
  var ctaThreads = $("#cta-threads");
  if (ctaThreads) { if (S.threads) { ctaThreads.href = S.threads; luar(ctaThreads); } else { ctaThreads.remove(); } }
  $("#sosial").innerHTML = [["Threads", S.threads], ["Instagram", S.instagram], ["TikTok", S.tiktok]]
    .filter(function (x) { return x[1]; })
    .map(function (x) { return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + x[0] + "</a>"; })
    .join("");
  $("#tahun").textContent = new Date().getFullYear();
  // SSM + Hubungi Kami: disuntik sebagai HTML statik oleh alat/bina.sh (<!--KAKI-SAH-->), bukan JS.

  // ---------- 4. Produk ----------
  var PRODUK = (C.produk || []).filter(function (p) { return p.aktif !== false && p.paparan_grid !== false; });
  // cari dalam semua produk aktif (termasuk yang tiada dalam grid, cth. ebook Claude jadi jalur sejak 12.12), untuk kuiz dan jalur
  var cariProduk = function (id) { return (C.produk || []).filter(function (p) { return p.id === id && p.aktif !== false; })[0]; };

  var belum = function (p) { return p.status === "akan_datang"; };
  var PROMO = C.promo || {};
  var promoTamat = Date.parse(PROMO.tamat || "");
  var promoAktif = function () { return !isNaN(promoTamat) && Date.now() < promoTamat; };
  var promoProduk = function (p) { var t = Date.parse(p.promo_tamat || ""); return isNaN(t) ? promoAktif() : Date.now() < t; };
  var adaPromo = function (p) { return promoProduk(p) && p.harga_biasa && p.harga_biasa > p.harga; };
  var hargaKini = function (p) { return adaPromo(p) || !p.harga_biasa ? p.harga : p.harga_biasa; };
  // Kad = 4 pakej servis (Adiel 17 Dis 2026, ganti kad Autopilot, Terus Jalan dan Coaching). Isi dan harga: pakej4 dalam config.js, sama seperti /pakej.
  var P4 = C.pakej4 || { senarai: [] };
  P4.senarai.forEach(function (p) { p.promo_tamat = P4.promo_tamat; });
  // Sama seperti /pakej: butang Bayar hanya bila borang BCL ada dan harganya sama dengan harga di laman.
  var butangPakej = function (p) {
    var b = p.bayar || {}, boleh = b.pautan && b.harga === hargaKini(p);
    return (boleh ? '<a class="btn btn-penuh" data-bayar href="' + esc(b.pautan) + '">Bayar ' + rm(b.harga) + "</a>" : "") +
      '<a class="btn btn-penuh' + (boleh ? " btn-tanya" : "") + '" href="' + esc(waLink("Hi Adiel, saya nak tanya tentang Pakej " + p.nama + " (" + rm(hargaKini(p)) + "). Perniagaan saya: ")) + '" target="_blank" rel="noopener">' + (boleh ? "Tanya" : "Tempah") + " di WhatsApp</a>";
  };
  $("#senarai-produk").innerHTML = P4.senarai.map(function (p) {
    return '<article class="produk' + (p.utama ? " utama" : "") + '" id="p-' + esc(p.id) + '">' +
      (p.label ? '<span class="label">' + esc(p.label) + "</span>" : "") +
      '<div class="kad-logam" data-kad3d="' + esc(p.id) + '"><img src="aset/kad-' + esc(p.id) + '.webp" width="560" height="400" alt="" loading="lazy" decoding="async"></div>' +
      '<p class="jenis">' + esc(p.nama) + "</p><h3>" + esc(p.tajuk) + "</h3>" +
      '<p class="hasil4">' + esc(p.hasil) + "</p>" +
      '<p class="harga"><span class="nilai">' + rm(hargaKini(p)) + "</span>" + (adaPromo(p) ? ' <s class="asal">' + rm(p.harga_biasa) + "</s>" : "") + "<small>bulan pertama, kemudian " + rm(p.sambung) + "</small></p>" +
      (p.asas ? '<p class="asas">' + esc(p.asas) + "</p>" : "") +
      "<ul>" + p.isi.concat(P4.bonus_semua || []).map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>" +
      '<div class="bawah"><p class="hadiah"><span class="hadiah-h">🎁 Percuma (harga biasa ' + rm(p.bonus.nilai) + ")</span><b>" + esc(p.bonus.tajuk) + "</b><br>" + esc(p.bonus.teks) + "</p>" +
      butangPakej(p) + "</div></article>";
  }).join("");

  // Kad logam 3D: dimuat hanya bila pelawat hampir sampai ke bahagian pakej. Gambar .webp kekal jika 3D tiada,
  // jika pelawat pilih kurang gerakan atau jimat data. Sumber: alat/kad3d/.
  (function () {
    var bekas = $("#senarai-produk"), jimat = navigator.connection && navigator.connection.saveData;
    if (!bekas || jimat || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var io = new IntersectionObserver(function (e) {
      if (!e.some(function (x) { return x.isIntersecting; })) return;
      io.disconnect();
      import("/aset/kad3d.js?v=1").then(function (m) { return m.mula(bekas); }).catch(function () {});
    }, { rootMargin: "900px" });
    io.observe(bekas);
  })();

  // Jalur Setup Siap: harga ikut config (selepas promosi, harga biasa sahaja)
  (function () {
    var ps = (C.produk || []).filter(function (p) { return p.id === "setup" && p.aktif !== false; })[0];
    var jalur = $("#jalur-setup");
    if (!jalur) return;
    if (!ps) { jalur.remove(); return; }
    var h = $("[data-setup-harga]", jalur), a = $("[data-setup-asal]", jalur);
    h.textContent = rm(hargaKini(ps));
    if (adaPromo(ps)) a.textContent = rm(ps.harga_biasa); else a.remove();
  })();

  // Jalur ebook Claude (bawah kad pakej)
  (function () {
    var pc = cariProduk("claude"), jalur = $("#jalur-claude");
    if (!jalur) return;
    if (!pc || pc.paparan_grid !== false || !pc.bcl) { jalur.remove(); return; }
    jalur.href = pc.bcl;
    $("[data-claude-harga]", jalur).textContent = rm(hargaKini(pc));
    var a = $("[data-claude-asal]", jalur);
    if (adaPromo(pc)) a.textContent = rm(pc.harga_biasa); else a.remove();
  })();

  // ---------- 4b. Kiraan masa promosi ----------
  (function () {
    var bar = $("#promo-bar"), kotak = $("#promo-kira");
    var kilat = PRODUK.filter(function (p) { return p.kilat && adaPromo(p); })[0];
    var sasaran = kilat ? Date.parse(kilat.promo_tamat) : promoTamat;
    // kotak kiraan hanya untuk harga promosi pada kad 4 pakej; tanpa harga_biasa dalam pakej4, kotak tidak dipaparkan
    var adaKad = P4.senarai.some(adaPromo);
    if (!kilat && adaKad) sasaran = Date.parse(P4.promo_tamat);
    if (!kilat && !adaKad) { if (kotak) kotak.remove(); kotak = null; if (bar) bar.href = "/links"; }
    if (!kilat && !adaKad && !promoAktif()) { if (bar) bar.remove(); if (kotak) kotak.remove(); return; }
    var tarikh = new Date(sasaran).toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
    $$("[data-promo-tajuk]").forEach(function (el) { el.textContent = kilat ? "12.12 Flash Sale: " + kilat.nama + " " + rm(kilat.harga) : ((adaKad && P4.promo_tajuk) || PROMO.tajuk || "Promosi"); });
    $$("[data-promo-tarikh]").forEach(function (el) { el.textContent = tarikh; });
    if (kilat && kotak) {
      kotak.classList.add("kilat");
      var tj = $(".promo-kira-tajuk", kotak);
      if (tj) tj.innerHTML = '<span class="kicker">12.12 FLASH SALE</span><span class="kilat-h">' + esc(kilat.kilat_tajuk || kilat.nama) + "</span>";
      bar && (bar.href = "#promo-kira");
      var nota = $(".promo-kira-nota", kotak);
      if (nota) nota.textContent = "Harga 12.12 tamat " + tarikh + ", 11:59 malam. Selepas itu " + rm(kilat.harga_biasa) + ".";
    }
    if (bar) bar.hidden = false;
    if (kotak) kotak.hidden = false;
    var dua = function (n) { return (n < 10 ? "0" : "") + n; };
    var detik = function () {
      var baki = Math.max(0, sasaran - Date.now());
      if (!baki) { location.reload(); return; }
      var h = Math.floor(baki / 864e5), j = Math.floor(baki / 36e5) % 24, m = Math.floor(baki / 6e4) % 60, d = Math.floor(baki / 1e3) % 60;
      $$("[data-kira=h]").forEach(function (el) { el.textContent = h; });
      $$("[data-kira=j]").forEach(function (el) { el.textContent = dua(j); });
      $$("[data-kira=m]").forEach(function (el) { el.textContent = dua(m); });
      $$("[data-kira=d]").forEach(function (el) { el.textContent = dua(d); });
    };
    detik();
    setInterval(detik, 1000);
  })();

  // ---------- 5. Bukti (tersorok kalau kosong) ----------
  var B = C.bukti || {};
  var angka = B.angka || [], testi = B.testimoni || [], kes = B.kes || [];
  if (angka.length || testi.length || kes.length) {
    $("#bukti").hidden = false;
    if (B.tajuk) $("#bukti-tajuk").textContent = B.tajuk;
    if (kes.length) {
      var galeri = $("#bukti-kes"), pad = function (n) { return (n < 10 ? "0" : "") + n; };
      galeri.hidden = $("#galeri-kepala").hidden = $("#galeri-nota").hidden = false;
      galeri.innerHTML = kes.map(function (k, i) {
        return '<article class="kes-kad' + (k.amaran ? " amaran" : "") + '">' +
          '<p class="kes-no">' + pad(i + 1) + "</p>" +
          '<p class="kes-industri">' + esc(k.industri) + "</p>" +
          '<p class="kes-kos">' + esc(k.kos) + "</p>" +
          '<p class="kes-label">setiap perbualan WhatsApp</p>' +
          '<p class="kes-kaki"><span>' + esc(k.perbualan) + " perbualan</span><span>90 hari</span></p>" +
          (k.amaran ? '<p class="kes-amaran">Boost post teks. Bisnes sama, kos 6–12× lebih tinggi.</p>' : "") +
          "</article>";
      }).join("");
      var kad = $$(".kes-kad", galeri), kiraanEl = $("#galeri-kiraan");
      var semasa = function () {
        var x = galeri.scrollLeft, best = 0, d = 1e9;
        kad.forEach(function (c, i) { var dd = Math.abs(c.offsetLeft - galeri.offsetLeft - x); if (dd < d) { d = dd; best = i; } });
        return best;
      };
      var kemas = function () { kiraanEl.textContent = pad(semasa() + 1) + " / " + pad(kad.length); };
      var pergi = function (arah) {
        var i = Math.max(0, Math.min(kad.length - 1, semasa() + arah));
        galeri.scrollTo({ left: kad[i].offsetLeft - galeri.offsetLeft, behavior: "smooth" });
      };
      galeri.addEventListener("scroll", function () { window.requestAnimationFrame(kemas); }, { passive: true });
      $("#galeri-kiri").addEventListener("click", function () { pergi(-1); });
      $("#galeri-kanan").addEventListener("click", function () { pergi(1); });
      galeri.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); pergi(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); pergi(-1); }
      });
      kemas();
    }
    $("#bukti-angka").innerHTML = angka.map(function (a) {
      return "<div><b>" + esc(a.nilai) + "</b><span>" + esc(a.label) + "</span></div>";
    }).join("");
    $("#bukti-testimoni").innerHTML = testi.map(function (t) {
      return "<figure><blockquote>“" + esc(t.teks) + "”</blockquote><figcaption><b>" + esc(t.nama) + "</b>" +
        (t.peranan ? " · " + esc(t.peranan) : "") +
        (t.sumber ? ' · <a href="' + esc(t.sumber) + '" target="_blank" rel="noopener">sumber</a>' : "") +
        "</figcaption></figure>";
    }).join("");
  }

  // ---------- 6. Kuiz ----------
  // Cadangan = satu daripada 4 pakej servis (pakej4 dalam config.js). Tiada jualan ebook atau coaching di sini.
  var SOALAN = [
    { id: "masalah", tanya: "Apakah masalah paling besar perniagaan anda sekarang?", pilihan: [
      { v: "cari", ikon: "📣", t: "Tidak cukup orang bertanya", s: "Pelanggan susah menjumpai perniagaan anda di internet" },
      { v: "komen", ikon: "💬", t: "Yang komen lambat dibalas", s: "Orang bertanya di bawah pos atau iklan, kemudian senyap" },
      { v: "wasap", ikon: "📱", t: "Soalan WhatsApp yang sama setiap hari", s: "Harga, lokasi dan waktu, semuanya dijawab satu per satu" },
      { v: "susul", ikon: "🗓️", t: "Tempahan atau susulan terlepas", s: "Pelanggan sudah berminat, tetapi tiada yang mengingatkan" } ] },
    { id: "mesej", tanya: "Berapa mesej pelanggan yang anda terima sehari?", pilihan: [
      { v: "sikit", ikon: "🌱", t: "Kurang daripada 10", s: "" },
      { v: "sedang", ikon: "🌿", t: "10 hingga 30", s: "" },
      { v: "banyak", ikon: "🌳", t: "Lebih daripada 30", s: "" } ] },
    { id: "iklan", tanya: "Adakah anda menjalankan iklan Facebook atau Instagram?", pilihan: [
      { v: "ya", ikon: "✅", t: "Ya, setiap bulan", s: "" },
      { v: "kadang", ikon: "〰️", t: "Kadang-kadang", s: "" },
      { v: "tidak", ikon: "➖", t: "Belum pernah", s: "" } ] }
  ];
  var jawapan = {}, langkah = 0;
  var kotak = $("#kuiz-kotak");

  function teksPilihan(sid, v) {
    var s = SOALAN.filter(function (x) { return x.id === sid; })[0];
    var p = s.pilihan.filter(function (x) { return x.v === v; })[0];
    return p ? p.t : "";
  }

  // Pakej paling kecil yang menyelesaikan masalah itu. Mesej masih sedikit = jangan cadangkan AI penuh dahulu.
  function cadangan(j) {
    var id = { cari: "silver", komen: "gold", wasap: "platinum", susul: "super" }[j.masalah], sebab = "";
    if (j.mesej === "sikit" && id === "super") { id = "platinum"; sebab = "Mesej anda masih sedikit, jadi autopilot penuh belum diperlukan. AI menjawab soalan biasa, dan setiap pelanggan direkod dalam Google Sheet supaya mudah disusul."; }
    else if (j.mesej === "sikit" && id === "platinum") { id = "gold"; sebab = "Mesej anda masih di bawah 10 sehari, jadi AI WhatsApp belum diperlukan. Tambah pelanggan dahulu, dan pastikan yang komen terus dibalas."; }
    else if (j.mesej === "sikit" && id === "gold" && j.iklan === "tidak") { id = "silver"; sebab = "Anda belum beriklan dan mesej masih sedikit. Mulakan dengan halaman web dan satu iklan supaya lebih ramai orang menjumpai anda."; }
    else if (j.mesej === "banyak" && (id === "silver" || id === "gold")) { id = "platinum"; sebab = "Lebih 30 mesej sehari sukar dijawab seorang diri. AI menjawab soalan biasa, dan anda fokus kepada yang hendak membeli."; }
    if (!sebab) sebab = {
      silver: "Langkah pertama ialah mudah dijumpai: halaman web, satu iklan dan video yang membawa orang terus ke WhatsApp anda.",
      gold: "Orang yang komen sudah berminat. Mesej automatik sampai kepada mereka serta-merta, sebelum mereka beralih ke kedai lain.",
      platinum: "AI menjawab soalan yang berulang, 24 jam. Anda hanya masuk apabila pelanggan memerlukan anda.",
      "super": "AI mengambil pesanan atau temujanji, dan mengingatkan pelanggan yang senyap, supaya tiada yang tercicir."
    }[id];
    return { id: id, kenapa: sebab };
  }

  function lukisSoalan() {
    var s = SOALAN[langkah];
    kotak.innerHTML =
      '<p class="kuiz-langkah">Soalan ' + (langkah + 1) + " / " + SOALAN.length + "</p>" +
      '<div class="kuiz-bar"><span style="width:' + ((langkah) / SOALAN.length * 100) + '%"></span></div>' +
      "<h3>" + esc(s.tanya) + '</h3><div class="pilihan">' +
      s.pilihan.map(function (p) {
        return '<button type="button" data-v="' + p.v + '"><span class="ikon" aria-hidden="true">' + p.ikon +
          "</span><span><b>" + esc(p.t) + "</b>" + (p.s ? "<small>" + esc(p.s) + "</small>" : "") + "</span></button>";
      }).join("") + "</div>" +
      (langkah > 0 ? '<button type="button" class="kuiz-balik">← Balik</button>' : "");
    $$(".pilihan button", kotak).forEach(function (b) {
      b.addEventListener("click", function () {
        jawapan[s.id] = b.getAttribute("data-v");
        langkah++;
        if (langkah < SOALAN.length) lukisSoalan(); else lukisHasil();
        kotak.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
    var balik = $(".kuiz-balik", kotak);
    if (balik) balik.addEventListener("click", function () { langkah--; lukisSoalan(); });
  }

  function lukisHasil() {
    var c = cadangan(jawapan), p = P4.senarai.filter(function (x) { return x.id === c.id; })[0];
    if (!p) { lukisSoalan(); return; }
    var ringkasan = "Hi Adiel, saya dah buat kuiz.\n" +
      "Masalah: " + teksPilihan("masalah", jawapan.masalah) + "\n" +
      "Mesej sehari: " + teksPilihan("mesej", jawapan.mesej) + "\n" +
      "Iklan: " + teksPilihan("iklan", jawapan.iklan) + "\n" +
      "Cadangan: Pakej " + p.nama + " (" + rm(hargaKini(p)) + "). Perniagaan saya: ";
    kotak.innerHTML =
      '<div class="kuiz-bar"><span style="width:100%"></span></div>' +
      '<div class="hasil"><span class="hasil-tag">Cadangan untuk anda</span>' +
      "<h3>Pakej " + esc(p.nama) + "</h3>" +
      '<p class="harga"><span class="nilai">' + rm(hargaKini(p)) + "</span>" + (adaPromo(p) ? ' <s class="asal">' + rm(p.harga_biasa) + "</s>" : "") + "<small>bulan pertama, kemudian " + rm(p.sambung) + "</small></p>" +
      '<p class="kenapa">' + esc(c.kenapa) + "</p>" +
      '<div class="hasil-cta"><a class="btn" href="' + esc(waLink(ringkasan)) + '" target="_blank" rel="noopener">' + (viaIG ? "Tanya di DM Instagram" : "Tanya di WhatsApp") + "</a>" +
      '<a class="btn btn-garis" href="/pakej#p-' + esc(p.id) + '">Lihat isi pakej</a></div>' +
      '<button type="button" class="kuiz-balik" id="ulang">Ulang kuiz</button></div>';
    $("#ulang").addEventListener("click", function () { jawapan = {}; langkah = 0; lukisSoalan(); });
  }
  if (kotak) lukisSoalan();   // laman tanpa kuiz: langkau

  // ---------- 7. Kalkulator jam terbuang ----------
  var iLead = $("#i-lead"), iAdmin = $("#i-admin"), iKadar = $("#i-kadar");
  function kira() {
    var jam = (Number(iLead.value) + Number(iAdmin.value)) * 52 / 12;
    $("#o-lead").textContent = iLead.value + " jam";
    $("#o-admin").textContent = iAdmin.value + " jam";
    $("#o-kadar").textContent = rm(iKadar.value);
    $("#h-jam").textContent = Math.round(jam);
    $("#h-rm").textContent = Math.round(jam * Number(iKadar.value)).toLocaleString("en-MY");
    $("#h-separuh").textContent = Math.round(jam / 2) + " jam";
  }
  if (iLead && iAdmin && iKadar) {   // laman tanpa kalkulator: langkau
    [iLead, iAdmin, iKadar].forEach(function (i) { i.addEventListener("input", kira); });
    kira();
  }

  // ---------- 8. WhatsApp statik, bar bawah, analitik, SEO ----------
  pasangWa(document);
  // label butang hubungi ikut saluran (DM Instagram semasa nombor WhatsApp tiada)
  if (viaIG) {
    $$("[data-wa]").forEach(function (a) { a.textContent = a.textContent.replace(/WhatsApp/g, H.label || "DM Instagram"); });
    $$("[data-ikut-saluran]").forEach(function (el) { el.textContent = el.getAttribute("data-ikut-saluran"); });
  }
  // bila sekurang-kurangnya satu produk dijual melalui BCL, teks "cara beli" ikut aliran bayar terus
  if (PRODUK.some(function (p) { return p.bcl && !belum(p); })) {
    $$("[data-bila-bcl]").forEach(function (el) { el.textContent = el.getAttribute("data-bila-bcl"); });
  }

  var bar = $("#bar-bawah"), hero = $(".hero");
  if ("IntersectionObserver" in window && bar && hero) {
    new IntersectionObserver(function (e) { bar.classList.toggle("nampak", !e[0].isIntersecting); }).observe(hero);
  }

  if (C.analitik_cloudflare) {
    var sc = document.createElement("script");
    sc.defer = true;
    sc.src = "https://static.cloudflareinsights.com/beacon.min.js";
    sc.setAttribute("data-cf-beacon", JSON.stringify({ token: C.analitik_cloudflare }));
    document.body.appendChild(sc);
  }

  var ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org", "@type": "ProfessionalService", name: C.syarikat || C.nama, alternateName: C.nama,
    url: C.domain || "https://adielzainal.com/", image: "https://adielzainal.com/aset/og.png",
    telephone: C.whatsapp ? "+" + C.whatsapp : undefined, email: C.emel, address: C.alamat, areaServed: "MY",
    founder: { "@type": "Person", name: C.nama, sameAs: [S.threads, S.instagram, S.tiktok].filter(Boolean) },
    makesOffer: P4.senarai.map(function (p) {
      return { "@type": "Offer", name: "Pakej " + p.nama + ": " + p.tajuk, price: hargaKini(p), priceCurrency: "MYR", url: "https://adielzainal.com/pakej#p-" + p.id };
    })
  });
  document.head.appendChild(ld);
})();
