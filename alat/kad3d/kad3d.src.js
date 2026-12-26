// Kad logam 3D di atas setiap kad pakej (laman utama, bahagian #produk).
// Sumber. Jangan edit aset/kad3d.js terus: ubah di sini, kemudian jalankan "bash alat/kad3d/bina.sh".
// Satu renderer WebGL sahaja; hasilnya disalin ke kanvas 2D setiap kad, jadi ringan di telefon.
import {
  BoxGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, NoColorSpace, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Scene, Shape, SRGBColorSpace, WebGLRenderer
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 560, H = 400;
const RUPA = {
  silver: { nama: 'SILVER', dasar: '#D4D6DA', ukir: '#5C5F66', cahaya: 0.66, salut: 0.25 },
  gold: { nama: 'GOLD', dasar: '#E2B14E', ukir: '#6B4708', cahaya: 0.74, salut: 0.25 },
  platinum: { nama: 'PLATINUM', dasar: '#A9B8CC', ukir: '#3D4C62', cahaya: 0.56, salut: 0.08 },
  super: { nama: 'SUPER PLATINUM', dasar: '#34343A', ukir: '#F2D9A0', cahaya: 0.62, salut: 0.08 },
  // komuniti Telegram (halaman /geng): tajuk = teks besar di atas kad
  geng: { tajuk: 'GENG AI ADIEL', nama: 'AHLI', dasar: '#7F8CF0', ukir: '#1B1F5E', cahaya: 0.6, salut: 0.2 },
  gengpro: { tajuk: 'GENG AI ADIEL', nama: 'PRO', dasar: '#2A2A31', ukir: '#F2D9A0', cahaya: 0.66, salut: 0.08 }
};

const tekstur = (w, h, lukis) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; lukis(c.getContext('2d'));
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
};

// softbox: jalur putih panjang untuk kilauan pada logam
function studio(r) {
  const s = new Scene(); s.background = new Color(0.34, 0.345, 0.36);
  [[4, 14, -9, 2, 4, 9], [3, 14, 9, 1, 3, 7], [14, 5, 0, 10, 2, 8], [10, 2, 0, -8, 5, 1.5], [16, 3, 0, 6, 10, 6], [16, 1.2, 0, -2.5, 12, 2.6], [1.4, 12, 5, 0, 10, 6]].forEach(([w, h, x, y, z, k]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(k, k, k), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  });
  const g = new PMREMGenerator(r), t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}

// bentuk kad dikongsi oleh keempat-empat kad
function bentukKad() {
  const w = 3.37, h = 2.125, q = 0.16, s = new Shape();
  s.moveTo(-w / 2 + q, -h / 2); s.lineTo(w / 2 - q, -h / 2); s.absarc(w / 2 - q, -h / 2 + q, q, -Math.PI / 2, 0);
  s.lineTo(w / 2, h / 2 - q); s.absarc(w / 2 - q, h / 2 - q, q, 0, Math.PI / 2);
  s.lineTo(-w / 2 + q, h / 2); s.absarc(-w / 2 + q, h / 2 - q, q, Math.PI / 2, Math.PI);
  s.lineTo(-w / 2, -h / 2 + q); s.absarc(-w / 2 + q, -h / 2 + q, q, Math.PI, Math.PI * 1.5);
  const g = new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 24 });
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let j = 0; j < p.count; j++) uv.setXY(j, p.getX(j) / w + 0.5, p.getY(j) / h + 0.5);
  g.translate(0, 0, -0.025); return g;
}

function buatAdegan(id, i, bilik, geo, gores) {
  const R = RUPA[id], a = new Scene(), c = new PerspectiveCamera(17.5, W / H, 0.1, 100), TW = 1024, TH = 646;
  a.environment = bilik; a.environmentIntensity = R.cahaya;
  const F = '"Google Sans Flex", system-ui, sans-serif';
  const muka = tekstur(TW, TH, g => {
    g.fillStyle = R.dasar; g.fillRect(0, 0, TW, TH); g.fillStyle = R.ukir;
    g.font = '800 50px ' + F; g.letterSpacing = '-1px'; g.fillText(R.tajuk || 'SASS ONE', 64, 108);
    g.font = '600 46px ' + F; g.letterSpacing = '9px'; g.fillText(R.nama, 64, TH - 66);
    g.letterSpacing = '0px'; g.textAlign = 'right'; g.font = '600 40px ' + F; g.fillText('adielzainal.com', TW - 62, 106);
    g.strokeStyle = R.ukir; g.globalAlpha = 0.28; g.lineWidth = 2;
    for (let q = 0; q < 16; q++) { g.beginPath(); g.arc(TW - 90, TH - 40, 60 + q * 26, Math.PI, Math.PI * 1.5); g.stroke(); }
  });
  const logam = new MeshPhysicalMaterial({ map: muka, metalness: 1, roughness: 0.34, roughnessMap: gores, bumpMap: gores, bumpScale: 0.2, envMapIntensity: 1.35, clearcoat: R.salut, clearcoatRoughness: 0.15 });
  const tepi = new MeshStandardMaterial({ color: R.dasar, metalness: 1, roughness: 0.2 });
  const kad = new Mesh(geo, [logam, tepi]);
  const cip = new Mesh(new RoundedBoxGeometry(0.44, 0.34, 0.03, 4, 0.014), new MeshStandardMaterial({ color: id === 'gold' ? '#F4DFA6' : '#E6C274', metalness: 1, roughness: 0.25 }));
  cip.position.set(-1.2, 0.12, 0.045); kad.add(cip);
  [-0.06, 0.06].forEach(y => { const b = new Mesh(new BoxGeometry(0.44, 0.008, 0.004), tepi); b.position.set(-1.2, 0.12 + y, 0.062); kad.add(b); });
  const g = new Group(); g.add(kad); a.add(g);
  const l = new DirectionalLight('#fff', 1.5); l.position.set(2, 3, 6); a.add(l);
  c.position.set(0, 0, 10.6); c.lookAt(0, 0, 0);
  return {
    a, c,
    gerak(t, x, y, h) {
      g.rotation.set(-0.22 + Math.sin(t * 0.7 + i * 0.9) * 0.12 + y * 0.4, -0.38 + Math.sin(t * 0.55 + i * 0.8) * 0.32 * (1 - h) + x * 0.75, 0.1);
      g.position.y = Math.sin(t * 0.9 + i) * 0.05;
    }
  };
}

const rehat = () => new Promise(r => setTimeout(r, 40));

export async function mula(bekas) {
  const kotak = [].slice.call(bekas.querySelectorAll('[data-kad3d]')).filter(k => RUPA[k.dataset.kad3d]);
  if (!kotak.length) return;
  if (document.fonts && document.fonts.load) await Promise.all(['500', '600', '800'].map(w => document.fonts.load(w + ' 40px "Google Sans Flex"'))).catch(() => {});
  const r = new WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W, H, false); r.toneMapping = NeutralToneMapping;
  let mati = false; r.domElement.addEventListener('webglcontextlost', () => { mati = true; bekas.classList.remove('kad3d-hidup'); });
  await rehat();
  const bilik = studio(r), geo = bentukKad();
  const gores = tekstur(1024, 646, g => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 646);
    for (let y = 0; y < 646; y++) for (let q = 0; q < 3; q++) { const v = 90 + Math.random() * 90; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * 1024 - 200, y, 200 + Math.random() * 900, 1); }
  }); gores.colorSpace = NoColorSpace;
  const S = [];
  for (let i = 0; i < kotak.length; i++) { // satu kad setiap giliran, supaya skrol tidak tersekat
    await rehat();
    const el = kotak[i], ad = buatAdegan(el.dataset.kad3d, i, bilik, geo, gores), k = document.createElement('canvas');
    k.width = W; k.height = H; k.setAttribute('aria-hidden', 'true');
    await r.compileAsync(ad.a, ad.c);
    ad.gerak(0, 0, 0, 0); r.render(ad.a, ad.c);
    const s = { el, k, g: k.getContext('2d'), ad, px: 0, py: 0, tx: 0, ty: 0, hover: 0 };
    s.g.drawImage(r.domElement, 0, 0); el.appendChild(k); S.push(s);
    const kad = el.closest('.produk') || el;
    kad.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const q = kad.getBoundingClientRect(); s.tx = (e.clientX - q.left) / q.width * 2 - 1; s.ty = (e.clientY - q.top) / q.height * 2 - 1; s.hover = 1; });
    kad.addEventListener('pointerleave', () => { s.tx = s.ty = 0; s.hover = 0; });
  }
  if (mati) return;
  bekas.classList.add('kad3d-hidup');

  let nampak = false, hidup = 0, kini = 0, t = 0, giliran = 0;
  const satu = ms => {
    hidup = 0; if (!nampak || document.hidden || mati) return;
    t += Math.min(0.05, (ms - kini) / 1000 || 0.016); kini = ms;
    for (let n = 0; n < 2; n++) { // dua kad setiap bingkai
      const s = S[giliran++ % S.length], b = s.k.getBoundingClientRect();
      if (b.bottom < -50 || b.top > innerHeight + 50) continue;
      s.px += (s.tx - s.px) * 0.14; s.py += (s.ty - s.py) * 0.14;
      s.ad.gerak(t, s.px, s.py, s.hover); r.render(s.ad.a, s.ad.c); s.g.clearRect(0, 0, W, H); s.g.drawImage(r.domElement, 0, 0);
    }
    hidup = requestAnimationFrame(satu);
  };
  const jalan = () => { if (!hidup && nampak && !document.hidden && !mati) { kini = performance.now(); hidup = requestAnimationFrame(satu); } };
  new IntersectionObserver(e => { nampak = e[e.length - 1].isIntersecting; jalan(); }, { rootMargin: '80px' }).observe(bekas);
  document.addEventListener('visibilitychange', jalan);
}
