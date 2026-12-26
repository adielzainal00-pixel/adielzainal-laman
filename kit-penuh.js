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
    sistem: "Sistem tak dapat semak pesanan sekarang. Cuba lagi dalam beberapa minit."
  };
  if (kit && !/^[a-z0-9-]{2,30}$/.test(kit)) kit = "";
  document.getElementById("kit-kicker").textContent = kit ? "Kit " + kit.toUpperCase() : "Kit anda";

  var pq = (q.get("pesanan") || "").trim(), eq = (q.get("e") || "").trim();
  if (/^[A-Za-z0-9][A-Za-z0-9_-]{2,40}$/.test(pq)) f.pesanan.value = pq.toUpperCase();
  if (eq.indexOf("@") > 0) f.emel.value = eq;

  function el(tag, cls, teks) { var e = document.createElement(tag); if (cls) e.className = cls; if (teks != null) e.textContent = teks; return e; }

  function papar(j) {
    isi.textContent = "";
    paparGeng(j.geng || {});
    var senarai = j.kits && j.kits.length ? j.kits.map(function (x) { return x.kit; }) : [j.kit || {}];
    senarai.forEach(function (k, i) { if (i) isi.appendChild(el("hr", "")); paparSatu(k); });
    f.hidden = true;
    isi.hidden = false;
  }

  // Selepas bayar: ahli PRO dapat pautan group PRO, pembeli kit lain diajak masuk group percuma.
  function paparGeng(g) {
    if (g.pas) return paparPas(g);
    var w = el("div", "geng" + (g.pro ? " pro" : "")), sah = /^https:\/\/t\.me\//.test(g.pautan || "");
    w.appendChild(el("b", "", g.pro ? "Selamat datang ke Geng AI Adiel PRO" : "Tersangkut? Tanya dalam Geng AI Adiel"));
    w.appendChild(el("p", "", g.pro ? (sah ? "Masuk group PRO dahulu. Kit asas anda ada di bawah." : "Mesej saya di WhatsApp 011-2820 9209 dengan no. pesanan untuk masuk group. Kit asas anda ada di bawah.") : "Group Telegram percuma. Satu prompt siap guna setiap Selasa, mulai 5 Januari."));
    if (!g.pro || sah) { var a = el("a", "btn", g.pro ? "Masuk group PRO →" : "Masuk percuma →"); a.href = g.pro ? g.pautan : "/kelas"; a.target = "_blank"; a.rel = "noopener"; w.appendChild(a); }
    isi.appendChild(w);
  }

  // Pas PRO: satu bayaran untuk satu akaun Telegram. Bot @ yang beri pautan group.
  function paparPas(g) {
    var w = el("div", "geng pro"), T = {
      baru: ["Satu langkah lagi untuk masuk group PRO", "Pas anda sah sehingga " + g.tamat + ".", "Buka Telegram →", g.pautan],
      aktif: ["Pas PRO anda aktif", "Sah sehingga " + g.tamat + ". Kit asas anda ada di bawah.", "Buka Telegram →", g.pautan],
      tamat: ["Pas PRO anda sudah tamat", "Kit asas di bawah kekal milik anda. Mahu ikut kelas Jumaat semula?", "Sambung RM49 →", "/sambung"],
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

  function paparSatu(k) {
    if (k.tajuk) isi.appendChild(el("h2", "", k.tajuk));
    if (k.ringkas) isi.appendChild(el("p", "lead", k.ringkas));
    (k.bahagian || []).forEach(function (b) {
      if (b.tajuk) isi.appendChild(el("h2", "", b.tajuk));
      if (b.teks) isi.appendChild(el("p", "", b.teks));
      if (b.langkah && b.langkah.length) {
        var ol = el("ol", "langkah");
        b.langkah.forEach(function (x) { ol.appendChild(el("li", "", x)); });
        isi.appendChild(ol);
      }
      if (b.kod) {
        isi.appendChild(el("pre", "", b.kod));
        var s = el("button", "salin", b.salinLabel || "Salin");
        s.type = "button";
        s.addEventListener("click", function () {
          (navigator.clipboard ? navigator.clipboard.writeText(b.kod) : Promise.reject()).then(
            function () { s.textContent = "Disalin ✓"; }, function () { s.textContent = "Salin manual dari kotak atas"; });
        });
        isi.appendChild(s);
      }
      if (b.tip) isi.appendChild(el("p", "nota", "💡 " + b.tip));
      (b.pautan || []).forEach(function (p) {
        if (!/^https:\/\//.test(p.url || "")) return;
        var a = el("a", "btn", (p.label || p.url) + " →");
        a.href = p.url; a.target = "_blank"; a.rel = "noopener";
        var w = el("p", ""); w.appendChild(a); isi.appendChild(w);
      });
    });
  }

  var cubaan = 0, jadual = 0;
  function hantar() {
    clearTimeout(jadual);   // pembeli tekan butang semasa menunggu: jangan hantar dua kali
    mesej.textContent = "";
    butang.disabled = true;
    tunggu.hidden = false;
    fetch("/api/kit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kit: kit, pesanan: f.pesanan.value, emel: f.emel.value })
    }).then(function (r) { return r.json(); }).then(function (j) {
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
