// Halaman kit berbayar: ?k=<kit>&pesanan=<no. pesanan>&e=<e-mel> (Success URL BCL) -> POST /api/kit -> papar isi kit.
// Semua teks kit dipapar dengan textContent (tiada HTML dari pelayan).
(function () {
  var q = new URLSearchParams(location.search);
  var kit = (q.get("k") || "").toLowerCase();
  var f = document.getElementById("borang-kit");
  var mesej = document.getElementById("mesej-kit");
  var tunggu = document.getElementById("kit-tunggu");
  var isi = document.getElementById("kit-isi");
  var butang = f.querySelector("button[type=submit]");
  var RALAT = {
    format: "Semak semula no. pesanan dan e-mel anda.",
    tak_jumpa: "Tak jumpa pesanan dengan no. pesanan dan e-mel ini. Kalau anda baru bayar, tunggu 1 minit dan cuba lagi.",
    belum_bayar: "Bayaran anda sedang disahkan oleh bank. Halaman ini akan cuba semula sendiri; jika masih tiada, tekan butang dalam 1 minit.",
    produk_lain: "Pesanan ini untuk produk lain. Buka pautan dalam e-mel kit yang anda beli.",
    disekat: "Akses untuk pesanan ini telah ditutup. Mesej saya jika ini satu kesilapan.",
    belum_aktif: "Kit ini sedang disediakan. Cuba lagi sebentar, atau mesej saya dengan no. pesanan anda.",
    terlalu_kerap: "Terlalu banyak cubaan. Tunggu 1 minit, kemudian cuba lagi.",
    pilihan: "Pilihan kit tidak lengkap. Pilih semula, kemudian cuba lagi.",
    sistem: "Sistem tak dapat semak pesanan sekarang. Cuba lagi dalam beberapa minit."
  };
  if (kit && !/^[a-z0-9-]{2,30}$/.test(kit)) kit = "";
  document.getElementById("kit-kicker").textContent = kit ? "Kit " + kit.toUpperCase() : "Kit anda";

  var pq = (q.get("pesanan") || "").trim(), eq = (q.get("e") || "").trim();
  if (/^[A-Za-z0-9][A-Za-z0-9_-]{2,40}$/.test(pq)) f.pesanan.value = pq.toUpperCase();
  if (eq.indexOf("@") > 0) f.emel.value = eq;

  var el = window.KitIsi.el, paparSatu = function (k) { window.KitIsi.papar(isi, k); };   // kit-isi.js

  function papar(j) {
    isi.textContent = "";
    if (j.kombo) paparPilih(j.kombo);
    paparGeng(j.geng || {});
    var senarai = j.kits && j.kits.length ? j.kits.map(function (x) { return x.kit; }) : [j.kit || {}];
    senarai.forEach(function (k, i) { if (i) isi.appendChild(el("hr", "")); paparSatu(k); });
    f.hidden = true;
    isi.hidden = false;
  }

  // Kombo RM39: sahkan 5 kit siap pakai, sekali sahaja. Pilihan sebelum bayar (kit.html) terus ditanda.
  function paparPilih(c) {
    var w = el("form", "geng"), lama = [];
    try { lama = JSON.parse(localStorage.getItem("pilihan_kombo") || "[]"); } catch (e) {}
    if (!Array.isArray(lama)) lama = [];
    lama = lama.filter(function (id) { return c.senarai.some(function (x) { return x.id === id; }); }).slice(0, c.had);
    w.appendChild(el("b", "", "Satu langkah lagi: sahkan " + c.had + " kit pilihan anda"));
    w.appendChild(el("p", "", "Selepas disahkan, pilihan tidak boleh ditukar. 31 kit asas anda sudah dibuka di bawah."));
    c.senarai.forEach(function (x) {
      var l = el("label", "pilih"), i = el("input", ""), t = el("span", "");
      i.type = "checkbox"; i.value = x.id; i.checked = lama.indexOf(x.id) >= 0;
      t.appendChild(el("b", "", x.id.toUpperCase())); t.appendChild(document.createTextNode(" " + x.tajuk));
      l.appendChild(i); l.appendChild(t); w.appendChild(l);
    });
    var bt = el("button", "btn", ""), r = el("p", "ralat", ""); bt.type = "submit"; r.setAttribute("role", "alert");
    w.appendChild(bt); w.appendChild(r);
    var tanda = function () { return Array.prototype.filter.call(w.querySelectorAll("input"), function (i) { return i.checked; }); };
    var kira = function () {
      var n = tanda().length;
      Array.prototype.forEach.call(w.querySelectorAll("input"), function (i) { i.disabled = n >= c.had && !i.checked; });
      bt.disabled = n !== c.had; bt.textContent = n < c.had ? "Pilih " + (c.had - n) + " kit lagi" : "Sahkan dan buka kit";
    };
    w.addEventListener("change", kira); kira();
    w.addEventListener("submit", function (ev) {
      ev.preventDefault(); bt.disabled = true; r.textContent = "";
      minta({ kit: "", pesanan: f.pesanan.value, emel: f.emel.value, pilihan: tanda().map(function (i) { return i.value; }) }).then(function (j) {
        if (!j.ok) { r.textContent = RALAT[j.ralat] || RALAT.sistem; bt.disabled = false; return; }
        try { localStorage.removeItem("pilihan_kombo"); } catch (e) {}
        papar(j); window.scrollTo(0, 0);
      }).catch(function () { r.textContent = RALAT.sistem; bt.disabled = false; });
    });
    isi.appendChild(w);
  }

  // Selepas bayar: ahli PRO dapat pautan group PRO, pembeli kit lain diajak masuk group percuma.
  function paparGeng(g) {
    if (g.pas) return paparPas(g);
    var w = el("div", "geng" + (g.pro ? " pro" : "")), sah = /^https:\/\/t\.me\//.test(g.pautan || "");
    w.appendChild(el("b", "", g.pro ? "Selamat datang ke Geng AI Adiel PRO" : "Kit anda dah sedia. Jom sertai Geng AI Adiel, percuma"));
    w.appendChild(el("p", "", g.pro ? (sah ? "Masuk group PRO dahulu. Kit asas anda ada di bawah." : "Mesej saya di WhatsApp 011-2820 9209 dengan no. pesanan untuk masuk group. Kit asas anda ada di bawah.") : "Setiap Jumaat, 9.00 malam, kita belajar guna AI bersama-sama di Telegram, mulai 8 Januari."));
    if (!g.pro || sah) { var a = el("a", "btn", g.pro ? "Masuk group PRO →" : "Masuk percuma →"); a.href = g.pro ? g.pautan : "/kelas"; a.target = "_blank"; a.rel = "noopener"; w.appendChild(a); }
    isi.appendChild(w);
  }

  // Pas PRO: satu bayaran untuk satu akaun Telegram. Bot @ yang beri pautan group.
  function paparPas(g) {
    var w = el("div", "geng pro"), T = {
      baru: ["Satu langkah lagi untuk masuk group PRO", "Pas anda sah sehingga " + g.tamat + ".", "Buka Telegram →", g.pautan],
      aktif: ["Pas PRO anda aktif", "Sah sehingga " + g.tamat + ". Kit asas anda ada di bawah.", "Buka Telegram →", g.pautan],
      tamat: ["Pas PRO anda sudah tamat", "Kit asas di bawah kekal milik anda. Kelas Jumaat kini percuma dalam group Geng AI Adiel.", "Masuk percuma →", "/kelas"],
      batal: ["Pas PRO ini telah ditutup", "Kalau ini satu kesilapan, mesej saya dengan no. pesanan anda.", "WhatsApp →", "https://wa.me/601128209209"]
    }[g.pas];
    if (!T) return;
    w.appendChild(el("b", "", T[0]));
    w.appendChild(el("p", "", T[1]));
    if (g.pas === "baru") {
      var ol = el("ol", "");
      ["Tekan Buka Telegram.", "Tekan START dalam Telegram.", "Tekan Masuk group PRO. Anda terus diluluskan."].forEach(function (x) { ol.appendChild(el("li", "", x)); });
      w.appendChild(ol);
    }
    var a = el("a", "btn", T[2]); a.href = T[3]; a.target = "_blank"; a.rel = "noopener"; w.appendChild(a);
    if (g.pas === "baru") w.appendChild(el("p", "nota", "Guna akaun Telegram anda sendiri. Satu bayaran untuk satu akaun."));
    isi.appendChild(w);
  }

  function minta(badan) {
    return fetch("/api/kit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(badan) }).then(function (r) { return r.json(); });
  }

  var cubaan = 0, jadual = 0;
  function hantar() {
    clearTimeout(jadual);   // pembeli tekan butang semasa menunggu: jangan hantar dua kali
    mesej.textContent = "";
    butang.disabled = true;
    tunggu.hidden = false;
    minta({ kit: kit, pesanan: f.pesanan.value, emel: f.emel.value }).then(function (j) {
      if (!j.ok) {
        mesej.textContent = RALAT[j.ralat] || RALAT.sistem;
        // Baru pulang dari BCL: bayaran mungkin belum direkod. Cuba semula sendiri (3 kali, 20 saat).
        if ((j.ralat === "belum_bayar" || j.ralat === "tak_jumpa") && cubaan < 3) { cubaan++; jadual = setTimeout(hantar, 20000); }
        return;
      }
      papar(j);
      // simpan nama + e-mel supaya borang kit seterusnya terus terisi (kit.html, localStorage "pembeli_kit")
      try { var lama = JSON.parse(localStorage.getItem("pembeli_kit") || "{}"); localStorage.setItem("pembeli_kit", JSON.stringify({ nama: j.nama || lama.nama || "", emel: f.emel.value.trim(), tel: lama.tel || "" })); } catch (e) {}
    }).catch(function () { mesej.textContent = RALAT.sistem; })
      .then(function () { butang.disabled = false; tunggu.hidden = true; });
  }

  f.addEventListener("submit", function (ev) { ev.preventDefault(); cubaan = 0; hantar(); });
  // Datang terus dari BCL selepas bayar: buka kit tanpa taip apa-apa.
  if (f.pesanan.value && f.emel.value) hantar();
})();
