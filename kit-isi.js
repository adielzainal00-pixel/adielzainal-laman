// Papar isi satu kit (tajuk, langkah, prompt dengan butang salin, tip, pautan) ke dalam elemen "isi".
// Dikongsi oleh kit-penuh.js (pembeli) dan hadiah-mula.html (hadiah group). Semua teks dipapar dengan textContent (tiada HTML dari pelayan).
window.KitIsi = (function () {
  function el(tag, cls, teks) { var e = document.createElement(tag); if (cls) e.className = cls; if (teks != null) e.textContent = teks; return e; }

  function papar(isi, k) {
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

  return { el: el, papar: papar };
})();
