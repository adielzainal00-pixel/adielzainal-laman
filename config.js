// SATU-SATUNYA fail yang perlu diubah untuk tukar harga, pautan, bukti atau nombor WhatsApp.
// Ubah melalui PR ke main; GitHub Actions terbit semula sendiri.
// Peraturan: jangan reka angka. Kalau bukti belum ada, biar senarai kosong; bahagian tu tersorok sendiri.

window.LAMAN = {
  nama: "Adiel Zainal",
  peranan: "Automasi AI untuk perniagaan · Pengasas SASS ONE",
  domain: "https://adielzainal.com", // dibeli 21 Nov 2026, DNS di Cloudflare
  emel: "sassoneworldwide@gmail.com", // e-mel rasmi (KYC Bayarcash 2 Dis 2026). Dipapar dalam "Hubungi Kami" di footer semua halaman (alat/bina.sh)
  alamat: "A-13A-15, D'Quince, Petaling Jaya, Selangor", // alamat perniagaan (KYC Bayarcash). Dipapar dalam "Hubungi Kami"
  syarikat: "SASS ONE WORLDWIDE",     // nama berdaftar (Akta Pendaftaran Perniagaan 1956), ikut company profile v3
  ssm: "202603017072 (JR0186691-K)",                          // nombor pendaftaran SSM (Adiel isi sendiri, salin dari company profile hlm 2). Kosong = tak dipapar. Isi = nampak sah macam laman Zakwan
  foto_bio: "aset/pantai-muka.webp",   // avatar (potret profesional dari rakaman ep007)

  // Nombor WhatsApp jualan, format 60xxxxxxxxx tanpa + atau sengkang.
  // Kosong = butang WhatsApp buka WhatsApp tanpa penerima (pelawat pilih sendiri). WAJIB isi sebelum live.
  // Saluran hubungi. jenis "instagram" = semua butang buka DM Instagram (tiada mesej siap ditaip).
  // jenis "whatsapp" = guna nombor di bawah.
  // Untuk DM Instagram: { jenis: "instagram", pautan: "https://ig.me/m/adielzainal._", label: "DM Instagram" }
  hubungi: { jenis: "whatsapp", label: "WhatsApp" },
  whatsapp: "601128209209",          // nombor jualan WhatsApp

  // Coaching: pembeli bayar dulu di BCL, kemudian pilih slot di /tempah-sesi (Calendly).
  // Isi pautan acara Calendly Adiel di sini, contoh "https://calendly.com/adielzainal/coaching".
  // Kosong = /tempah-sesi tunjuk butang WhatsApp untuk atur slot.
  calendly: "https://calendly.com/adielzainal00/coaching",

  sosial: {
    threads: "https://www.threads.com/@adielzainal._",
    instagram: "https://www.instagram.com/adielzainal._/",
    tiktok: ""                      // contoh "https://www.tiktok.com/@nama"
  },

  // status: "akan_datang" = harga disorok, butang jadi "Maklumkan saya bila dibuka" (WhatsApp).
  // Bila produk dah siap: PADAM baris status itu, betulkan harga, dan isi pautan bcl.
  // Produk. "bcl" = pautan borang BCL.my. Kosong = butang beli buka WhatsApp dengan mesej pesanan siap ditaip.
  // PROMOSI. "harga" = harga promo sekarang, "harga_biasa" = harga selepas promo tamat.
  // Selepas "tamat", laman terus tunjuk harga_biasa sahaja (kiraan masa dan harga potong hilang sendiri).
  // Produk boleh ada "promo_tamat" sendiri (contoh Setup Siap); ia mengatasi tarikh umum ini untuk produk itu.
  promo: {
    tajuk: "Promosi hujung tahun",
    tamat: "2026-12-31T23:59:00+08:00"   // 31 Dis 2026, 11:59 malam waktu Malaysia
  },

  produk: [
    {
      id: "claude",
      jenis: "Ebook + video",
      nama: "Claude Untuk Pemula",
      harga: 97,
      harga_biasa: 169,
      nota: "sekali bayar",
      ringkas: "Mula guna Claude dari kosong untuk kerja perniagaan: tulis iklan, balas pelanggan, sunting video dan urus Meta Ads. Langkah demi langkah, dengan video pendek untuk setiap bab.",
      isi: [
        "Asas Claude dari kosong: Projects, memori dan cara memberi arahan yang tepat",
        "Prompt siap guna untuk iklan, jualan, khidmat pelanggan dan SOP",
        "Sunting video TikTok dan Reels dengan Claude, tanpa kemahiran menyunting",
        "Claude urus Meta Ads: laporan mingguan dan draf iklan, anda yang meluluskan",
        "Pelan 7 hari: satu tugasan kecil setiap hari",
        "Video pendek setiap bab dan kemas kini percuma"
      ],
      bcl: "https://sassoneworldwide.bcl.my/form/meta-ads-automation",
      bcl_tambahan: "",
      label: "Mula di sini",
      paparan_grid: false             // 12.12 (Adiel 11 Dis): tangga 3 kad; ebook Claude jadi jalur "Baru nak mula?" bawah kad
    },
    {
      id: "autopilot",
      jenis: "2 ebook + video",
      untuk: "Nak belajar sendiri",   // tangga "Pilih cara anda" (Adiel 11 Dis)
      nama: "Pakej Bisnes Autopilot",
      harga: 177,
      harga_biasa: 338,
      nota: "sekali bayar · 2 ebook",
      ringkas: "Dua ebook untuk anda bina sendiri, langkah demi langkah.",
      isi: [
        "Ebook Claude Untuk Pemula",
        "Ebook Hermes: Pekerja AI 24 Jam",
        "Semua 20 kit keyword",
        "Video setiap bab"
      ],
      bcl: "https://sassoneworldwide.bcl.my/form/hermes",
      bcl_tambahan: ""
    },
    {
      // Flash sale 12.12 (keputusan Adiel 11 Dis 2026): RM199 dibuka sekarang hingga 12 Dis 11:59 malam, kemudian RM299. Tiada kupon.
      // Penghantaran: worker/produk.json "terusjalan" (2 ebook + 3 template; template Urus Iklan untuk 50 pembeli terawal).
      id: "terusjalan",
      jenis: "2 ebook + 3 template",
      untuk: "Nak terus jalan",
      nama: "Pakej Terus Jalan",
      harga: 199,
      harga_biasa: 299,
      promo_tamat: "2026-12-12T23:59:00+08:00",
      kilat: true,                    // kiraan masa atas grid ikut tarikh produk ini semasa promo
      kilat_tajuk: "Malas setup AI? Ni untuk anda.",
      label_promo: "12.12 sahaja",    // ganti harga potong semasa promo
      nota: "sekali bayar",
      nota_promo: "Selepas 12.12: RM299",
      nilai_senarai: [
        ["Ebook Claude Untuk Pemula", "RM169"],
        ["Ebook Hermes: Pekerja AI 24 Jam", "RM169"],
        ["3 template siap pasang", "RM141"],
        ["Semua 20 kit keyword", "RM60"],
        ["Nilai", "RM539"]
      ],
      ringkas: "Semua dalam Autopilot, ditambah 3 template. Beri template kepada Claude, dan Claude pasangkan untuk anda.",
      isi_tebal: true,                // "Nama: teks" -> nama ditebalkan
      isi: [
        "Edit Video: hantar footage, Claude potong dan letak sari kata",
        "Cari Leads: senarai bakal pelanggan, siap gred A/B/C",
        "Admin AI: WhatsApp balas sendiri, buat sebut harga dan invois"
      ],
      bonus: { tajuk: "50 pembeli terawal:", teks: "+ template Urus Iklan. Sambung Claude ke Meta Ads, kemudian tanya tentang iklan anda." },
      terus: "Ebook dan template terus dihantar ke e-mel selepas bayar",
      butang_promo: "Ambil harga 12.12 →",
      bcl: "https://sassoneworldwide.bcl.my/form/terus-jalan",
      label: "⭐ Paling popular",
      utama: true
    },
    {
      id: "meta",
      aktif: false,                   // diganti oleh "claude" (Adiel 25 Nov 2026); kekal untuk rujukan pembeli lama
      status: "akan_datang",          // buang baris ini bila borang BCL dibuka (alat/buka_jualan.py)
      jenis: "Ebook + kit",
      nama: "Meta Ads Automation",
      harga: 97,
      harga_biasa: 169,
      nota: "sekali bayar",
      ringkas: "Sambungkan Meta Ads kepada Claude, terima laporan iklan mingguan secara automatik, dan masukkan lead WhatsApp terus ke Google Sheet. Anda bina sendiri, langkah demi langkah.",
      isi: [
        "Sambung Meta Ads ke Claude melalui MCP rasmi Meta, langkah demi langkah",
        "10 aliran kerja siap guna dengan prompt, dan kunci keselamatan di sisi Meta",
        "Laporan iklan mingguan, 17 semakan sebelum dihantar",
        "Mesej WhatsApp jadi CRM dalam Google Sheet",
        "Autopilot pilihan: cadangan bajet & pause, anda yang lulus",
        "Kit siap pasang (VPS + Docker), dengan amaran polisi WhatsApp"
      ],
      tambahan: { nama: "Sesi Pasang Bersama 1 jam", harga: 150 },
      bcl: "",
      bcl_tambahan: "",               // biar kosong bila guna BCL: tambahan sokongan dipilih dalam borang BCL yang sama
      label: "Ebook"
    },
    {
      id: "hermes",
      aktif: false,                   // kini dalam Pakej Bisnes Autopilot sahaja (Adiel 25 Nov 2026)
      status: "akan_datang",
      jenis: "Ebook",
      nama: "Hermes: Pekerja AI 24 Jam",
      harga: 97,
      harga_biasa: 169,
      nota: "sekali bayar",
      ringkas: "Pasang Hermes dengan Claude sebagai otaknya: kerja berjadual, laporan ke Telegram dan AI yang membalas WhatsApp 24 jam. Anda bina sendiri, langkah demi langkah.",
      isi: [
        "Claude Code pasang Hermes di VPS untuk anda, Claude sebagai otak",
        "Beri arahan dan terima laporan pagi melalui Telegram",
        "Gmail dan Google Sheet: resit masuk sendiri, laporan jualan 9 malam",
        "Bot jaga group komuniti anda, diam kecuali dipanggil",
        "AI balas WhatsApp 24 jam cara rasmi, mod draf 7 hari dan suis henti",
        "8 shortcut mahal dan 12 kerja sebenar dari 5 bulan kami"
      ],
      tambahan: { nama: "Sesi Pasang Bersama 1 jam", harga: 150 },
      bcl: "",
      bcl_tambahan: "",
      label: "Pekerja 24 jam"
    },
    {
      id: "coaching",
      aktif: false,                   // ditutup, diganti 4 pakej servis (Adiel 26 Dis 2026); kekal untuk rujukan pembeli lama
      jenis: "1-to-1",
      untuk: "Nak orang pasangkan",
      nama: "Coaching Automasi 1-to-1",
      harga: 977,                     // satu harga: Google Meet atau bersemuka
      harga_biasa: 1499,
      nota: "sesi sehingga 3 jam · Google Meet atau bersemuka (KL dan Selangor)",
      // Satu coaching (keputusan Adiel 28 Nov 2026): edit video dengan Claude ialah salah satu automasi yang boleh dipilih.
      // Bayar di borang BCL coaching-automasi, kemudian pilih slot di /tempah-sesi (Calendly).
      ringkas: "Kita pasang pekerja AI dalam perniagaan anda bersama-sama.",
      isi: [
        "Sesi sehingga 3 jam, Google Meet atau bersemuka (KL & Selangor)",
        "Pekerja AI anda berjalan sebelum sesi tamat",
        "Percuma: Pakej Autopilot + semua kit"
      ],
      bcl: "https://sassoneworldwide.bcl.my/form/coaching-automasi"
    },
    {
      id: "setup",
      aktif: false,                   // ditutup, diganti 4 pakej servis (Adiel 26 Dis 2026); kekal untuk rujukan pembeli lama
      paparan_grid: false,            // tidak dalam grid produk utama; ada jalur sendiri + halaman /setup-siap
      jenis: "Setup siap",
      nama: "Setup Siap Meta Ads + AI",
      harga: 297,                     // satu harga: Google Meet atau bersemuka (The Curve)
      harga_biasa: 497,
      promo_tamat: "2027-02-28T23:59:00+08:00",  // Adiel 7 Dis: promosi Setup Siap dilanjut sampai sebelum Raya (28 Feb 2027, 11:59 malam)
      nota: "sesi 30 hingga 45 minit · Google Meet atau bersemuka (The Curve, Mutiara Damansara)",
      // Keputusan Adiel 1 Dis 2026: RM497 asal, RM297 promosi hingga 31 Dis. Bayar + pilih slot dalam borang tempahan BCL setup-siap.
      ringkas: "Saya setupkan Claude bersama connector rasmi Meta Ads dalam akaun anda. Selepas siap, anda tidak perlu membuka Ads Manager lagi: tanya sahaja kepada Claude tentang prestasi iklan anda.",
      isi: [
        "Claude disambung ke akaun iklan Meta anda melalui connector rasmi Meta",
        "Uji tiga soalan bersama: belanja semalam, iklan paling jimat, satu cadangan",
        "Prompt laporan harian atau mingguan disimpan, siap untuk digunakan",
        "Tiada kata laluan disimpan; anda log masuk dan tekan Allow sendiri",
        "Google Meet, atau bersemuka di The Curve, Mutiara Damansara",
        "Pilih tarikh dan masa sesi, kemudian bayar dalam borang yang sama"
      ],
      bcl: "https://sassoneworldwide.bcl.my/booking/setup-siap",
      label: "Siap dipasang"
    },
    {
      id: "laju",
      aktif: false,
      jenis: "Ebook",
      nama: "Bisnes LAJU dengan AI",
      harga: 97,
      nota: "sekali bayar",
      ringkas: "Sistem jualan WhatsApp dengan AI untuk owner yang bukan orang IT: iklan, balas, follow-up, ukur.",
      isi: [
        "Data sebenar 708 perbualan iklan WhatsApp",
        "40+ prompt BM ikut langkah jualan",
        "Skor Bisnes: 5 nombor untuk ukur hasil",
        "Alat rasmi sahaja, tiada bot tak rasmi"
      ],
      bcl: "",
      label: "Untuk bukan orang IT"
    }
  ],

  // 4 PAKEJ SERVIS (halaman /pakej). Harga diluluskan Adiel 16 Dis 2026. Satu tempat untuk harga.
  // bonus.nilai = harga biasa produk itu: ebook RM169, 2 ebook RM338, Setup Siap RM497 (338 + 497 = 835).
  // Harga asal + promosi sampai Raya (Adiel 17 Dis 2026). Selepas promo_tamat, laman terus tunjuk harga_biasa sahaja.
  // Raya 2027 dijangka 9 atau 10 Mac, jadi tamat malam 8 Mac.
  pakej4: {
    promo_tajuk: "Promosi sampai Raya",
    promo_tamat: "2027-03-08T23:59:00+08:00",
    whatsapp: "601128209209",          // soalan dan langkah selepas bayar
    // bayar: { pautan: borang BCL, harga: harga dalam borang itu }. Butang Bayar keluar hanya bila harga borang SAMA dengan harga di laman
    // (cth. promosi tamat: kemas kini borang BCL dan nombor ini, sementara itu butang jadi "Tempah di WhatsApp").
    bonus_semua: "Bonus: 1 bulan Geng AI Adiel PRO",   // setiap pakej, sekali sahaja (Adiel 26 Dis 2026)
    senarai: [
      {
        id: "silver", nama: "Silver", tajuk: "Online Dalam 72 Jam", tangga: "Dijumpai",
        harga: 497, harga_biasa: 750, sambung: 397,
        bayar: { pautan: "https://sassoneworldwide.bcl.my/form/pakej-silver", harga: 497 },
        hasil: "Pelanggan boleh jumpa dan mesej anda.",
        isi: [
          "Halaman web dengan butang WhatsApp",
          "1 iklan Facebook dan Instagram, dipantau sebulan",
          "4 video iklan sebulan",
          "Laporan iklan setiap minggu"
        ],
        bonus: { tajuk: "Ebook panduan AI", teks: "Cara guna AI untuk tulis iklan dan balas pelanggan, langkah demi langkah.", nilai: 169 }
      },
      {
        id: "gold", nama: "Gold", tajuk: "Kedai Tak Tidur", tangga: "Dibalas", utama: true, label: "Paling Popular",
        harga: 997, harga_biasa: 1500, sambung: 697,
        bayar: { pautan: "https://sassoneworldwide.bcl.my/form/pakej-gold", harga: 997 },
        hasil: "Yang komen terus menerima mesej anda, walaupun malam.",
        asas: "Semua dalam Silver, ditambah:",
        isi: [
          "Domain sendiri, .com atau .my",
          "Mesej automatik kepada yang komen di Facebook dan Instagram",
          "8 poster sebulan, dipos di Facebook dan Instagram anda",
          "Iklan kedua",
          "Laporan iklan setiap pagi"
        ],
        bonus: { tajuk: "2 ebook panduan AI + video", teks: "Belajar guna AI untuk iklan, balas pelanggan dan kerja harian.", nilai: 338 }
      },
      {
        id: "platinum", nama: "Platinum", tajuk: "Pekerja AI Pertama", tangga: "Dijawab AI",
        harga: 1697, harga_biasa: 2400, sambung: 997,
        bayar: { pautan: "https://sassoneworldwide.bcl.my/form/pakej-platinum", harga: 1697 },
        hasil: "Soalan pelanggan di WhatsApp dijawab 24 jam.",
        asas: "Semua dalam Gold, ditambah:",
        isi: [
          "AI menjawab soalan biasa, 24 jam",
          "Sebut harga PDF, anda luluskan dahulu",
          "Senarai pelanggan dalam Google Sheet"
        ],
        bonus: { tajuk: "2 ebook panduan AI + video", teks: "Belajar guna AI untuk iklan, balas pelanggan dan kerja harian.", nilai: 338 }
      },
      {
        id: "super", nama: "Super Platinum", tajuk: "Autopilot Penuh", tangga: "Autopilot",
        harga: 2997, harga_biasa: 3400, sambung: 1697,
        bayar: { pautan: "https://sassoneworldwide.bcl.my/form/pakej-super-platinum", harga: 2997 },
        hasil: "AI mengambil tempahan dan mengingatkan yang senyap.",
        asas: "Semua dalam Platinum, ditambah:",
        isi: [
          "AI mengambil pesanan atau temujanji",
          "Mesej susulan kepada pelanggan yang tidak membalas",
          "Bayaran online di halaman anda",
          "1 video animasi",
          "1 jam bersama Adiel setiap bulan"
        ],
        bonus: { tajuk: "2 ebook + AI untuk iklan anda", teks: "Saya sambungkan AI ke akaun iklan anda. Tanya sahaja, AI beritahu prestasi iklan.", nilai: 835 }
      }
    ],
    // Jadual banding: [perkara, silver, gold, platinum, super]. true = tanda semak, "" = tiada, teks = dipaparkan.
    banding: [
      ["Dijumpai"],
      ["Halaman web dan butang WhatsApp", true, true, true, true],
      ["Domain sendiri (.com atau .my)", "", true, true, true],
      ["Iklan Facebook dan Instagram", "1", "2", "2", "2"],
      ["Video iklan sebulan", "4", "4", "4", "4"],
      ["Video animasi", "", "", "", "1"],
      ["Dibalas"],
      ["Mesej automatik kepada yang komen", "", true, true, true],
      ["Poster Facebook dan Instagram sebulan", "", "8", "8", "8"],
      ["Laporan iklan", "Mingguan", "Harian", "Harian", "Harian"],
      ["Dijawab AI"],
      ["AI menjawab WhatsApp 24 jam", "", "", true, true],
      ["Sebut harga PDF", "", "", true, true],
      ["Senarai pelanggan", "", "", true, true],
      ["Autopilot"],
      ["AI ambil pesanan atau temujanji", "", "", "", true],
      ["Mesej susulan automatik", "", "", "", true],
      ["Bayaran online", "", "", "", true],
      ["1 jam bersama Adiel", "", "", "", true],
      ["Bonus"],
      ["Geng AI Adiel PRO", "1 bulan", "1 bulan", "1 bulan", "1 bulan"]
    ]
  },

  // Bukti sebenar sahaja (90 hari, disamarkan). Kosong = bahagian bukti tak dipaparkan.
  // testimoni: { teks: "...", nama: "Nama", peranan: "Owner X", sumber: "https://..." } (dengan izin client)
  bukti: {
    tajuk: "",   // kosong = guna tajuk dalam index.html (ada gaya serif)
    angka: [
      { nilai: "708", label: "perbualan WhatsApp daripada iklan pelanggan (90 hari)" },
      { nilai: "RM7.60", label: "purata kos setiap perbualan" },
      { nilai: "10", label: "akaun iklan pelanggan, 9 industri" },
      { nilai: "6–12×", label: "lebih murah: kempen mesej WhatsApp berbanding boost post" }
    ],
    // Portfolio: kos setiap perbualan ikut industri (nama client tak didedahkan)
    kes: [
      { industri: "Makanan sejuk beku", perbualan: 150, kos: "RM2.94" },
      { industri: "Klinik gigi", perbualan: 136, kos: "RM2.71" },
      { industri: "Emas", perbualan: 157, kos: "RM8.34" },
      { industri: "Kontraktor", perbualan: 89, kos: "RM9.53" },
      { industri: "Ejen kereta (kempen mesej)", perbualan: 110, kos: "RM6.93–12.66" },
      { industri: "Hartanah", perbualan: 46, kos: "RM17.51" },
      { industri: "Ejen kereta (boost post teks)", perbualan: 3, kos: "RM80.83", amaran: true }
    ],
    // Petikan mesej WhatsApp client (dengan izin). Nama dan nombor tidak dipaparkan. "nama" = industri sahaja.
    testimoni: [
      { teks: "TERBAIK TUAN! Alhamdulillah sudah 4 orang berminat tanah 26 juta ni.", nama: "Pelanggan · Hartanah" },
      { teks: "Alhamdulillah, sampai sy overload tak cukup nak cover order. Hampir 80% dtg dri iklan pihak tuan.", nama: "Pelanggan · Kontraktor" },
      { teks: "Thank you sbb jd kan sales kami hit target.", nama: "Pelanggan · Kontraktor" },
      { teks: "GOOD NEWS: SOLD TODAY. Alhamdulillah, kondo Selayang dah pun ada pembeli hari ini.", nama: "Pelanggan · Hartanah" },
      { teks: "Service sgt terbaik. Bnyk dpt cust yg kualiti, x terkejar nak melayan.", nama: "Pelanggan · Kewangan" },
      { teks: "So far service you good. Staff you pun good response fast. Lucky dapat jumpa you service yg ikhlas.", nama: "Pelanggan · Kecantikan" },
      { teks: "Bulan lepas kami dapat close deal RM10K.", nama: "Pelanggan · Emas" },
      { teks: "Ok, alhamdulillah. Dapat byk quality leads dari sini.", nama: "Pelanggan · Takaful" },
      { teks: "Dh dapat close 2. Alhamdulillah.", nama: "Pelanggan · Ejen kereta" }
    ]
  },

  // Cloudflare Web Analytics (percuma). Isi token selepas tambah laman di dash.cloudflare.com → Analytics.
  analitik_cloudflare: ""
};
