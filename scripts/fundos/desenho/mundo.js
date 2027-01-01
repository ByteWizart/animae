// Cenários do modo "Desenho 3D": formas simples com texturas pintadas na hora, em três dimensões.
import * as THREE from 'three';

export { THREE };
export const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function sorte(seed) { let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function tela(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- texturas pintadas (cor lisa, manchas e juntas escuras) ---------- */
const tom = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
function manchas(g, w, h, cor, n, r, s) { for (let i = 0; i < n; i++) { g.fillStyle = tom(cor, .86 + s() * .26); g.globalAlpha = .5; g.beginPath(); g.ellipse(s() * w, s() * h, r * (.4 + s()), r * (.3 + s() * .5), s() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
const PINTAR = {
  liso(g, w, h, cor, s) { manchas(g, w, h, cor, 90, 14, s); },
  grama(g, w, h, cor, s) { manchas(g, w, h, cor, 140, 16, s); g.lineWidth = 2; for (let i = 0; i < 260; i++) { const x = s() * w, y = s() * h; g.strokeStyle = tom(cor, s() < .5 ? .72 : 1.28); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s() * 4 - 2, y - 4 - s() * 6); g.stroke(); } },
  areia(g, w, h, cor, s) { manchas(g, w, h, cor, 160, 10, s); g.strokeStyle = tom(cor, .88); g.lineWidth = 2; for (let i = 0; i < 24; i++) { const x = s() * w, y = s() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, y - 7, x + 46, y); g.stroke(); } },
  tabuas(g, w, h, cor, s) {
    for (let i = 0; i < 8; i++) {
      const y = i * h / 8; g.fillStyle = tom(cor, .88 + s() * .24); g.fillRect(0, y, w, h / 8);
      g.strokeStyle = tom(cor, .8); g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { const yy = y + 4 + s() * (h / 8 - 8); g.beginPath(); g.moveTo(s() * w, yy); g.lineTo(s() * w, yy + s() * 3); g.stroke(); }
      g.fillStyle = tom(cor, .48); g.fillRect(0, y, w, 3); g.fillRect((s() * w) | 0, y, 3, h / 8);
    }
  },
  pedra(g, w, h, cor, s) {
    g.fillStyle = tom(cor, .6); g.fillRect(0, 0, w, h);
    const lin = 6;
    for (let j = 0; j < lin; j++) for (let x = -(j % 2) * 30; x < w;) { const lw = 48 + s() * 34; g.fillStyle = tom(cor, .86 + s() * .28); g.beginPath(); g.roundRect(x + 2, j * h / lin + 2, lw - 4, h / lin - 4, 7); g.fill(); x += lw; }
  },
  calcada(g, w, h, cor, s) {
    g.fillStyle = tom(cor, .62); g.fillRect(0, 0, w, h);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { g.fillStyle = tom(cor, .86 + s() * .28); g.beginPath(); g.ellipse((i + .5 + (j % 2) * .5) * w / 7, (j + .5) * h / 7, w / 15, h / 16, s() * .5, 0, 7); g.fill(); }
  },
  telha(g, w, h, cor, s) { g.fillStyle = tom(cor, .6); g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 9; i++) { g.fillStyle = tom(cor, .86 + s() * .3); g.beginPath(); g.roundRect(i * w / 8 + (j % 2) * w / 16 + 2, j * h / 8 + 1, w / 8 - 4, h / 8 - 2, [0, 0, 14, 14]); g.fill(); } },
  xadrez(g, w, h, cor, s) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = tom(cor, (i + j) % 2 ? .74 : 1.05); g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } manchas(g, w, h, cor, 30, 8, s); g.strokeStyle = tom(cor, .5); g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } },
  reboco(g, w, h, cor, s) { manchas(g, w, h, cor, 70, 20, s); g.strokeStyle = tom(cor, .8); g.lineWidth = 2; for (let i = 0; i < 4; i++) { let x = s() * w, y = s() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += s() * 24 - 12; y += s() * 18; g.lineTo(x, y); } g.stroke(); } },
  janelas(g, w, h, cor, s) { manchas(g, w, h, cor, 30, 16, s); for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { g.fillStyle = tom(cor, .45); g.fillRect(i * w / 3 + 12, j * h / 5 + 10, w / 3 - 24, h / 5 - 20); g.fillStyle = s() < .3 ? '#ffd96a' : '#9cc7e8'; g.fillRect(i * w / 3 + 16, j * h / 5 + 14, w / 3 - 32, h / 5 - 28); } },
};
const grad = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 255, 255, 255, 255]), 2, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const bases = new Map(), mats = new Map();
function textura(tipo, cor) {
  const k = tipo + cor;
  let t = bases.get(k);
  if (!t) { t = tela(256, 256, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); PINTAR[tipo](g, w, h, cor, sorte(k)); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; bases.set(k, t); }
  return t;
}
export function mat(cor, tipo = null, rx = 1, ry = rx) {
  const k = [cor, tipo, rx, ry].join('|');
  let m = mats.get(k);
  if (!m) {
    let map = null;
    if (tipo) { map = textura(tipo, cor).clone(); map.repeat.set(rx, ry); map.needsUpdate = true; }
    m = new THREE.MeshToonMaterial({ color: tipo ? '#ffffff' : cor, map, gradientMap: grad }); mats.set(k, m);
  }
  return m;
}

/* ---------- formas ---------- */
export function peca(para, geo, m, x = 0, y = 0, z = 0) { const e = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; para.add(e); return e; }
export const grupo = (para, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (para) para.add(g); return g; };
export const caixa = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cil = (rt, rb, h, n = 18) => new THREE.CylinderGeometry(rt, rb, h, n);
export const esf = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
export const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
export const aro = (r, t) => new THREE.TorusGeometry(r, t, 8, 28);
export const bloco = (para, w, h, d, cor, tipo, x, y, z, dens = .8) => peca(para, caixa(w, h, d), tipo ? mat(cor, tipo, Math.max(.5, Math.round(Math.max(w, d) * dens * 2) / 2), Math.max(.5, Math.round((h > .3 ? h : d) * dens * 2) / 2)) : mat(cor), x, y, z);

export function casa(para, x, z, giro, s, cor = '#e9d9bb', telhado = '#b9502f') {
  const g = grupo(para, x, 0, z); g.rotation.y = giro;
  const w = 2.6 * s, h = 2.5 * s, d = 2.4 * s;
  bloco(g, w, h, d, cor, 'reboco', 0, h / 2, 0, .5);
  bloco(g, w + .06, .5 * s, d + .06, '#a9967a', 'pedra', 0, .25 * s, 0);
  const prisma = new THREE.Shape(); prisma.moveTo(-w / 2 - .25, 0); prisma.lineTo(w / 2 + .25, 0); prisma.lineTo(0, 1.25 * s); prisma.closePath();
  const tg = new THREE.ExtrudeGeometry(prisma, { depth: d + .4, bevelEnabled: false }); tg.translate(0, 0, -(d + .4) / 2);
  peca(g, tg, mat(telhado, 'telha', .7), 0, h, 0);
  bloco(g, .7 * s, 1.35 * s, .08, '#7a4b2a', 'tabuas', -w * .18, .68 * s, d / 2 + .04);
  for (const [jx, jy] of [[w * .24, 1.45 * s], [-w * .24, 1.95 * s]]) { bloco(g, .62 * s, .62 * s, .06, '#5a3b28', null, jx, jy, d / 2 + .02); bloco(g, .48 * s, .48 * s, .07, '#8fd0ee', null, jx, jy, d / 2 + .035); bloco(g, .05, .48 * s, .09, '#5a3b28', null, jx, jy, d / 2 + .04); }
  return g;
}
export function arvore(para, x, z, s = 1, tipo = 'redonda', neve = false) {
  const g = grupo(para, x, 0, z); g.scale.setScalar(s);
  peca(g, cil(.12, .18, 1.1, 8), mat('#7a4f33', 'tabuas'), 0, .55, 0);
  if (tipo === 'cipreste') peca(g, esf(.55), mat('#2f6b45'), 0, 2.2, 0).scale.set(.75, 2.6, .75);
  else if (tipo === 'pinheiro') for (let i = 0; i < 3; i++) { peca(g, cone(1.05 - i * .26, 1.15, 10), mat('#2f7a4a'), 0, 1.3 + i * .66, 0); if (neve) peca(g, cone(.6 - i * .14, .5, 10), mat('#f4f8ff'), 0, 1.68 + i * .66, 0); }
  else for (const [dx, dy, r] of [[0, 1.75, .8], [-.55, 1.45, .55], [.55, 1.5, .55], [.1, 2.3, .5]]) peca(g, esf(r), mat('#4f9a3f', 'liso'), dx, dy, 0);
  return g;
}
function morro(para, x, z, r, h, cor) { const m = peca(para, esf(r, 28, 16), mat(cor, 'liso', 3), x, -r * .12, z); m.scale.y = h / r; m.castShadow = false; return m; }
function montanha(para, x, z, r, h, cor = '#8aa0bd', pico = '#f4f8ff') { const g = grupo(para, x, 0, z); peca(g, cone(r, h, 7), mat(cor), 0, h / 2 - .5, 0).castShadow = false; peca(g, cone(r * .34, h * .34, 7), mat(pico), 0, h * .83 - .46, 0).castShadow = false; return g; }
const chao = (para, cor, tipo, w = 90, d = 90, y = 0, rep = .45) => { const m = peca(para, new THREE.PlaneGeometry(w, d), mat(cor, tipo, w * rep, d * rep), 0, y, 0); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
function fundoVerde(g, s, cor = '#6ea84a') {
  for (const [x, z, r, h] of [[-16, -34, 13, 6], [12, -40, 17, 8], [30, -28, 11, 5], [-32, -22, 12, 5.5]]) morro(g, x, z, r, h, cor);
  montanha(g, -12, -62, 14, 20); montanha(g, 20, -70, 18, 25);
  for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * (6 + s() * 14), z = -8 - s() * 20; arvore(g, x, z, .9 + s() * .8, s() < .5 ? 'cipreste' : 'redonda'); }
}
function parapeito(g, x, z0, z1, cor = '#8a5a34') {
  for (let z = z0; z <= z1 + .01; z += 1.2) bloco(g, .16, 1.05, .16, cor, 'tabuas', x, .52, z);
  for (const y of [.6, 1.02]) bloco(g, .1, .1, z1 - z0, cor, 'tabuas', x, y, (z0 + z1) / 2);
}
function coluna(g, x, z, h = 4.6, cor = '#e8e1d2') { peca(g, cil(.28, .34, h, 16), mat(cor, 'liso', 1, 3), x, h / 2, z); bloco(g, .82, .26, .82, cor, null, x, .13, z); bloco(g, .82, .26, .82, cor, null, x, h, z); }
function estandarte(g, x, y, z, cor) { bloco(g, .9, .1, .08, '#c9a13b', null, x, y + .9, z); const b = bloco(g, .75, 1.7, .04, cor, 'liso', x, y, z + .02); const c = peca(g, cil(.2, .2, .03, 20), '#f4c542', x, y + .2, z + .06); c.rotation.x = Math.PI / 2; return b; }
function sala(g, cores, largura = 12, fundo = -4.2) {
  chao(g, cores.piso, cores.tipoPiso || 'tabuas');
  bloco(g, largura, 6.5, .3, cores.parede, cores.tipoParede || 'reboco', 0, 3.25, fundo - .15, .4);
  for (const x of [-largura / 2, largura / 2]) bloco(g, .3, 6.5, 14, cores.parede, cores.tipoParede || 'reboco', x, 3.25, fundo + 7, .4);
  bloco(g, largura, .22, .1, cores.rodape || '#6b4a32', null, 0, .11, fundo + .05);
  // lambri e faixa: tiram a cara de parede lisa
  bloco(g, largura, 1.15, .06, cores.lambri || cores.rodape || '#8a5a34', 'tabuas', 0, .72, fundo + .03, .6);
  bloco(g, largura, .09, .1, '#f1e4c4', null, 0, 1.34, fundo + .05);
}
function janela(g, x, y, z, w = 1.6, h = 2) { bloco(g, w + .2, h + .2, .1, '#6b4a32', 'tabuas', x, y, z); bloco(g, w, h, .12, '#9fd8f5', null, x, y, z + .02); bloco(g, .08, h, .15, '#6b4a32', null, x, y, z + .03); bloco(g, w, .08, .15, '#6b4a32', null, x, y, z + .03); }
function estante(g, x, z, s) { const r = sorte('livros' + x); bloco(g, 1.7, 2.7, .4, '#7a4b2a', 'tabuas', x, 1.35, z); for (let j = 0; j < 4; j++) { let px = x - .72; while (px < x + .68) { const w = .09 + r() * .09, h = .32 + r() * .18; bloco(g, w, h, .3, ['#c8362f', '#2b56a8', '#2f7a5a', '#d9a13b', '#7b3fa0', '#e8e1d2'][(r() * 6) | 0], null, px + w / 2, .34 + j * .62 + h / 2, z + .1); px += w + .015; } bloco(g, 1.6, .07, .42, '#5a3624', null, x, .3 + j * .62, z + .1); } return s; }

/* ---------- enfeites e luzes ---------- */
let NOITE = false, halo = null;
function brilho(g, x, y, z, tam, cor, forca = .55) {
  halo = halo || tela(128, 128, c => { const k = c.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.35, 'rgba(255,255,255,.35)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, 0, 128, 128); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: cor, transparent: true, opacity: forca * (NOITE ? 1 : .55), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.position.set(x, y, z); s.scale.setScalar(tam); g.add(s); return s;
}
const acesa = cor => new THREE.MeshBasicMaterial({ color: cor, toneMapped: false });
function luz(g, x, y, z, cor, forca, alcance = 7) { const l = new THREE.PointLight(cor, forca, alcance, 1.6); l.position.set(x, y, z); l.intensity = forca * (NOITE ? .6 : .22); g.add(l); }
function pendente(g, x, z, y = 3.6, cor = '#2f8f8a') {
  peca(g, cil(.015, .015, 2.4, 6), '#2b2430', x, y + 1.35, z); peca(g, cone(.42, .34, 20), cor, x, y, z);
  peca(g, esf(.13), acesa('#fff3c4'), x, y - .16, z); brilho(g, x, y - .2, z, 1.6, '#ffd98a'); luz(g, x, y - .4, z + .3, '#ffca7a', 7);
}
function tocha(g, x, y, z) {
  bloco(g, .08, .5, .08, '#5a3b28', null, x, y, z); peca(g, cone(.14, .38, 10), acesa('#ffb02e'), x, y + .42, z); peca(g, cone(.07, .22, 8), acesa('#fff0a0'), x, y + .38, z + .06);
  brilho(g, x, y + .42, z + .1, 2, '#ff8a2a', .6); luz(g, x, y + .5, z + .5, '#ff9440', 8, 8);
}
function quadroParede(g, x, y, z, w, h, cor) { bloco(g, w + .14, h + .14, .05, '#6b4a32', null, x, y, z); bloco(g, w, h, .07, '#f1e8d2', null, x, y, z); bloco(g, w * .8, h * .38, .09, cor, null, x, y - h * .2, z); peca(g, cil(w * .16, w * .16, .09, 16), '#f4c542', x, y + h * .16, z).rotation.x = Math.PI / 2; }
function barril(g, x, z, s = 1) { const b = grupo(g, x, 0, z); b.scale.setScalar(s); peca(b, cil(.34, .34, .8, 14), mat('#a06a3a', 'tabuas'), 0, .4, 0); for (const y of [.18, .64]) peca(b, aro(.345, .028), '#3a3d47', 0, y, 0).rotation.x = Math.PI / 2; }
function engradado(g, x, z, s = 1, giro = .3) { const c = bloco(g, .7 * s, .7 * s, .7 * s, '#b98a55', 'tabuas', x, .35 * s, z); c.rotation.y = giro; }
function tufos(g, s, n, x0, x1, z0, z1) {
  for (let i = 0; i < n; i++) {
    const x = (i % 2 ? 1 : -1) * (x0 + s() * (x1 - x0)), z = z0 + s() * (z1 - z0);
    for (let k = 0; k < 3; k++) peca(g, cone(.05, .26 + s() * .12, 5), '#4c8f36', x + k * .08 - .08, .12, z).rotation.z = (k - 1) * -.35;
    if (s() < .6) peca(g, esf(.065, 8, 6), ['#ff6f91', '#ffd23f', '#ffffff', '#a98bff'][(s() * 4) | 0], x, .3, z + .03);
  }
}
function bandeirinhas(g, z, y, largura = 9) {
  const cores = ['#e8485a', '#ffd23f', '#37a0e0', '#5cc46a'];
  for (let i = 0; i <= 18; i++) { const u = i / 18, x = (u - .5) * largura, yy = y - Math.sin(u * Math.PI) * .55; const b = peca(g, cone(.14, .32, 3), cores[i % 4], x, yy - .16, z); b.rotation.x = Math.PI; b.castShadow = false; if (i < 18) { const v = (i + 1) / 18, dx = largura / 18, dy = (y - Math.sin(v * Math.PI) * .55) - yy, f = bloco(g, Math.hypot(dx, dy), .02, .02, '#3a2a20', null, x + dx / 2, yy + dy / 2, z); f.rotation.z = Math.atan2(dy, dx); } }
}
function banca(g, x, z, giro, cor) {
  const b = grupo(g, x, 0, z); b.rotation.y = giro;
  bloco(b, 1.8, .85, .8, '#a06a3a', 'tabuas', 0, .43, 0); for (const dx of [-.85, .85]) bloco(b, .08, 1.3, .08, '#6b4428', null, dx, 1.5, .3);
  for (let i = 0; i < 8; i++) { const t = bloco(b, .26, .07, 1.1, i % 2 ? '#f4f0e4' : cor, null, -.91 + i * .26, 2.18, .1); t.rotation.x = .28; }
  for (let i = 0; i < 12; i++) peca(b, esf(.11, 10, 8), ['#e8485a', '#f4a024', '#7cc440'][i % 3], -.7 + (i % 6) * .28, .96, -.15 + Math.floor(i / 6) * .26);
}
function poste(g, x, z) { peca(g, cil(.05, .08, 2.7, 8), '#3a3d47', x, 1.35, z); bloco(g, .3, .36, .3, '#3a3d47', null, x, 2.86, z); peca(g, esf(.14), acesa(NOITE ? '#ffe9a0' : '#fff6d8'), x, 2.86, z + .08); if (NOITE) { brilho(g, x, 2.86, z + .2, 2.4, '#ffc966', .8); luz(g, x, 2.7, z + .4, '#ffbf66', 9); } }

/* ---------- mundos ---------- */
const MUNDO = {
  vila(g, s) {
    chao(g, '#6ea84a', 'grama');
    chao(g, '#c7b28e', 'calcada', 6.4, 40, .012, .9);
    tufos(g, s, 60, 3.4, 5, -20, 3); bandeirinhas(g, -6, 4.3); bandeirinhas(g, -12, 4.6);
    banca(g, -3.4, -4.6, .45, '#d8453a'); barril(g, 3.3, -3.4); barril(g, 3.8, -2.7, .8); engradado(g, -3.5, -2.2); poste(g, 3.1, -6.5); poste(g, -3.1, -10);
    const cores = ['#e9d9bb', '#d9b48a', '#f0e3c8', '#cfd8c0'];
    for (let i = 0; i < 5; i++) for (const lado of [-1, 1]) casa(g, lado * (5 + s() * .7), -1.5 - i * 4.3 - s(), -lado * (Math.PI / 2 - .25), .9 + s() * .25, cores[(s() * 4) | 0], s() < .7 ? '#b9502f' : '#8a5a3a');
    casa(g, -2.6, -22, 0, 1.3); casa(g, 3, -24, 0, 1.15, '#d9b48a');
    fundoVerde(g, s);
  },
  ponte(g, s) {
    const agua = chao(g, '#3f9fbf', 'liso', 120, 120, -3.2, .12);
    agua.receiveShadow = false;
    for (let i = 0; i < 46; i++) { const e = bloco(g, 1 + s() * 2, .02, .12, '#d8f2fa', null, (s() - .5) * 40, -3.18, -30 + s() * 34); e.castShadow = false; }
    bloco(g, 5, .24, 34, '#b07a45', 'tabuas', 0, -.12, -9, .5);
    for (const x of [-2.4, 2.4]) parapeito(g, x, -25, 7);
    for (let z = 4; z > -26; z -= 3.6) for (const x of [-2.1, 2.1]) { bloco(g, .32, 3.4, .32, '#6b4428', 'tabuas', x, -1.9, z); const t = bloco(g, .14, 3.9, .14, '#6b4428', 'tabuas', x, -1.9, z - 1.8); t.rotation.x = .9; }
    for (const lado of [-1, 1]) { morro(g, lado * 26, -20, 15, 7, '#6ea84a'); morro(g, lado * 34, -44, 18, 9, '#5f9a44'); for (let i = 0; i < 6; i++) arvore(g, lado * (13 + s() * 8), -6 - s() * 26, 1.2 + s(), 'cipreste'); }
    bloco(g, 40, 5, 6, '#6ea84a', 'grama', 0, -2.55, -29);
    for (const x of [-3.4, 3.4]) { bloco(g, 1.7, 5.2, 1.7, '#b8ab93', 'pedra', x, 1.8, -27); peca(g, cone(1.4, 1.5, 4), mat('#b9502f', 'telha', 2), x, 5.1, -27).rotation.y = Math.PI / 4; }
    casa(g, -8, -32, .3, 1.3); casa(g, 8, -33, -.3, 1.2, '#d9b48a');
    montanha(g, 0, -75, 20, 28);
  },
  castelo(g, s) {
    chao(g, '#6ea84a', 'grama'); chao(g, '#c7b28e', 'calcada', 4.6, 24, .012, .9);
    tufos(g, s, 50, 2.6, 6, -10, 3); for (const x of [-1.6, 1.6]) tocha(g, x, 1.7, -11.2); barril(g, 4, -8); barril(g, 4.6, -7.4, .8); engradado(g, -4.2, -7.5); bandeirinhas(g, -8, 4.4, 10);
    const pedra = '#b9ad99';
    for (const x of [-6, 6]) bloco(g, 8, 4.6, 1.4, pedra, 'pedra', x, 2.3, -12, .5);
    bloco(g, 4.2, 1.6, 1.4, pedra, 'pedra', 0, 3.8, -12, .5);
    for (let x = -9.6; x <= 9.7; x += 1.2) bloco(g, .7, .7, 1.45, pedra, 'pedra', x, 4.95, -12);
    bloco(g, 2.3, 3, .5, '#6b4428', 'tabuas', 0, 1.5, -12.2);
    for (const x of [-10.5, 10.5, -3, 3]) { const alto = Math.abs(x) > 5 ? 8 : 6.6; peca(g, cil(1.25, 1.4, alto, 14), mat(pedra, 'pedra', 4, 4), x, alto / 2, -12.3); peca(g, cone(1.7, 2.2, 14), mat('#3f66a8', 'telha', 2), x, alto + 1.1, -12.3); bloco(g, .3, .55, .1, '#2b2430', null, x, alto - 1.4, -10.95); }
    for (const x of [-1.8, 1.8]) estandarte(g, x, 2.4, -11.2, '#a8243b');
    for (let i = 0; i < 8; i++) arvore(g, (i % 2 ? 1 : -1) * (7 + s() * 9), -2 - s() * 8, .8 + s() * .5);
    morro(g, -26, -42, 18, 9, '#5f9a44'); morro(g, 24, -46, 20, 10, '#6ea84a'); montanha(g, 4, -76, 20, 27);
  },
  palacio(g, s) {
    sala(g, { piso: '#e8dfcc', tipoPiso: 'xadrez', parede: '#c9b896', tipoParede: 'pedra', rodape: '#c9a13b' }, 13, -5.2);
    bloco(g, 2.4, .03, 14, '#a8243b', 'liso', 0, .02, 1.8);
    for (const x of [-3.6, 3.6]) for (const z of [-3.8, -.6]) coluna(g, x, z, 5.2);
    for (const x of [-4.9, 4.9, -2, 2]) estandarte(g, x, 3.1, -5.1, Math.abs(x) > 3 ? '#2b56a8' : '#a8243b');
    janela(g, 0, 3.7, -5.1, 1.5, 2.2);
    for (const x of [-3.6, 3.6]) tocha(g, x, 2.3, -.2); for (const x of [-2.7, 2.7]) tocha(g, x, 2.4, -4.9);
    peca(g, aro(.9, .06), '#c9a13b', 0, 5, -2).rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i * 1.047; peca(g, esf(.08), acesa('#ffe9a0'), Math.cos(a) * .9, 5.14, -2 + Math.sin(a) * .9); } brilho(g, 0, 5.1, -2, 3, '#ffd98a', .45); luz(g, 0, 4.6, -1.5, '#ffd08a', 8, 9);
    bloco(g, 3, .3, 1.4, '#c9b896', 'pedra', 0, .15, -4.4);
    bloco(g, 1.1, .7, .8, '#a8243b', 'liso', 0, .65, -4.5); bloco(g, 1.2, 1.9, .2, '#c9a13b', 'liso', 0, 1.65, -4.9);
    for (const x of [-.6, .6]) { bloco(g, .18, .9, .8, '#c9a13b', null, x, .8, -4.5); peca(g, esf(.13), '#f4c542', x, 2.65, -4.9); }
  },
  deserto(g, s) {
    chao(g, '#e8c27a', 'areia');
    for (const [x, z, r, h] of [[-14, -20, 11, 2.6], [16, -28, 14, 3.4], [-24, -44, 18, 5], [6, -52, 20, 4], [28, -8, 9, 2]]) morro(g, x, z, r, h, '#e2b76c');
    for (const [x, z, r] of [[-9, -38, 9], [4, -50, 13], [20, -46, 8]]) { const p = peca(g, cone(r, r * 1.15, 4), mat('#d9a95c', 'pedra', 5, 4), x, r * .575 - .3, z); p.rotation.y = Math.PI / 4; p.castShadow = false; }
    for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (4 + s() * 9), z = -3 - s() * 16, c = grupo(g, x, 0, z); const h = 1.2 + s() * 1.3; peca(c, cil(.22, .24, h, 10), '#4f8a4a', 0, h / 2, 0); peca(c, esf(.22), '#4f8a4a', 0, h, 0); for (const l of [-1, 1]) { const b = peca(c, cil(.13, .13, .5, 8), '#4f8a4a', l * .33, h * .55, 0); b.rotation.z = Math.PI / 2; peca(c, cil(.13, .13, .6, 8), '#4f8a4a', l * .55, h * .55 + .28, 0); peca(c, esf(.13), '#4f8a4a', l * .55, h * .55 + .58, 0); } }
    for (let i = 0; i < 14; i++) { const r = peca(g, new THREE.DodecahedronGeometry(.18 + s() * .5), '#c08a58', (i % 2 ? 1 : -1) * (2.4 + s() * 8), .1, 1 - s() * 14); r.rotation.set(s() * 3, s() * 3, 0); }
  },
  mar(g, s) {
    const agua = chao(g, '#2f86b8', 'liso', 200, 200, -2.2, .1); agua.receiveShadow = false;
    for (let i = 0; i < 70; i++) bloco(g, 1 + s() * 2.5, .03, .14, '#e2f6ff', null, (s() - .5) * 60, -2.17, -44 + s() * 48).castShadow = false;
    bloco(g, 7, 2.2, 16, '#8a5a34', 'tabuas', 0, -1.12, -2, .45);
    bloco(g, 7, .04, 16, '#b98a55', 'tabuas', 0, 0, -2, .5);
    for (const x of [-3.4, 3.4]) parapeito(g, x, -10, 5);
    for (let x = -3.4; x <= 3.4; x += 1.13) bloco(g, .16, 1.05, .16, '#8a5a34', 'tabuas', x, .52, -10);
    bloco(g, 6.8, .1, .1, '#8a5a34', 'tabuas', 0, 1.02, -10);
    peca(g, cil(.2, .26, 9, 10), mat('#7a4b2a', 'tabuas', 1, 4), 1.9, 4.5, -5.5);
    for (const y of [6.4, 3.6]) bloco(g, 4.4, .16, .16, '#7a4b2a', 'tabuas', 1.9, y + 1.25, -5.4);
    const vela = new THREE.PlaneGeometry(4, 2.6, 12, 1); const v = vela.attributes.position; for (let i = 0; i < v.count; i++) v.setZ(i, Math.cos(v.getX(i) / 2 * 1.4) * .5);
    vela.computeVertexNormals(); const m = mat('#f2ead6', 'reboco', 2, 1); m.side = THREE.DoubleSide; peca(g, vela, m, 1.9, 6.25, -5.35);
    bloco(g, .9, .6, .03, '#2b2430', null, 2.35, 9.1, -5.5);
    for (const [x, z] of [[-2.7, -3], [-2.4, -4.1], [2.8, -1.8]]) { peca(g, cil(.38, .38, .85, 14), mat('#a06a3a', 'tabuas'), x, .43, z); for (const y of [.18, .68]) peca(g, aro(.385, .025), '#3a3d47', x, y, z).rotation.x = Math.PI / 2; }
    morro(g, -40, -60, 12, 5, '#5f9a44'); arvore(g, -40, -55, 3, 'cipreste');
  },
  floresta(g, s) {
    chao(g, '#5f9a44', 'grama'); chao(g, '#a8855a', 'areia', 2.6, 40, .012, .6);
    tufos(g, s, 110, 1.4, 6, -16, 3);
    for (let i = 0; i < 70; i++) { const x = (i % 2 ? 1 : -1) * (2.6 + s() * 16), z = 3 - s() * 32; if (z > -1 && Math.abs(x) < 4.6) continue; arvore(g, x, z, 1 + s() * 1.2, s() < .45 ? 'pinheiro' : 'redonda'); }
    for (let i = 0; i < 16; i++) arvore(g, -14 + i * 1.9, -30 - s() * 4, 2 + s(), 'pinheiro');
    for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * (1.7 + s() * 3), z = 1 - s() * 12; if (s() < .5) peca(g, esf(.2 + s() * .25), mat('#4a8a38', 'liso'), x, .1, z); else { peca(g, cil(.04, .05, .2, 8), '#f4efe2', x, .1, z); peca(g, esf(.11), '#d8453a', x, .2, z).scale.y = .6; } }
    montanha(g, -18, -60, 14, 18, '#6f8aa8'); montanha(g, 16, -66, 17, 23, '#6f8aa8');
  },
  neve(g, s) {
    chao(g, '#eef4ff', 'liso');
    for (const [x, z, r, h] of [[-13, -22, 10, 3], [15, -30, 13, 4], [-28, -40, 16, 6]]) morro(g, x, z, r, h, '#e4eefc');
    for (let i = 0; i < 30; i++) arvore(g, (i % 2 ? 1 : -1) * (3.6 + s() * 14), -2 - s() * 26, .9 + s(), 'pinheiro', true);
    montanha(g, -16, -56, 16, 23); montanha(g, 10, -68, 22, 31); montanha(g, 34, -52, 13, 17);
    casa(g, 4.8, -9, -.5, .95, '#b9855a', '#eef4ff');
  },
  cidade(g, s) {
    chao(g, '#8d929c', 'liso'); chao(g, '#4a4e59', 'liso', 7, 60, .012, .5);
    for (const [x, z] of [[-3.4, -5], [3.4, -11]]) poste(g, x, z); banca(g, -4.2, -7, .6, '#2b8ad0'); barril(g, 4, -4.5); engradado(g, 4.4, -3.4);
    for (let z = 2; z > -28; z -= 3) bloco(g, .18, .02, 1.4, '#f4e27a', null, 0, .02, z);
    const cores = ['#c9775a', '#d9c39a', '#8aa3bd', '#b98fb0', '#9ab58a'];
    for (let i = 0; i < 6; i++) for (const lado of [-1, 1]) { const h = 4 + s() * 7, z = -2 - i * 5; bloco(g, 3.4, h, 4.4, cores[(s() * 5) | 0], 'janelas', lado * 6.6, h / 2, z, .32); bloco(g, 3.6, .25, 4.6, '#5a5560', null, lado * 6.6, h + .1, z); }
    for (let i = 0; i < 9; i++) { const h = 7 + s() * 12; bloco(g, 3 + s() * 2, h, 2, cores[(s() * 5) | 0], 'janelas', -18 + i * 4.4, h / 2, -36 - s() * 6, .3).castShadow = false; }
    for (const [x, z] of [[-3.9, -3], [3.9, -8], [-3.9, -14], [3.9, -19]]) { peca(g, cil(.06, .09, 3.2, 8), '#3a3d47', x, 1.6, z); peca(g, esf(.22), '#fff0b0', x, 3.3, z); }
  },
  laboratorio(g, s) {
    sala(g, { piso: '#cfe0e4', tipoPiso: 'xadrez', parede: '#8fb9b4', rodape: '#3f6f72' });
    bloco(g, 3, 1.7, .1, '#2f5a48', 'liso', -2, 2.9, -4.1); bloco(g, 3.2, .1, .16, '#8a5a34', null, -2, 2.02, -4.1);
    for (let i = 0; i < 5; i++) bloco(g, .5 + s() * 1.4, .05, .02, '#e8f4ee', null, -2.4 + s() * .6, 3.55 - i * .3, -4.04);
    estante(g, 3.4, -3.9); janela(g, 1, 3.2, -4.1, 1.5, 1.6);
    pendente(g, -1.8, -1.8); pendente(g, 1.8, -1.8); quadroParede(g, -4.4, 2.9, -4.12, .9, 1.1, '#5fc8ff'); barril(g, 4.6, -3.2, .8); engradado(g, -4.7, -3.2);
    for (const x of [-3.6, 2.2]) { bloco(g, 2.2, .14, .9, '#8a5a34', 'tabuas', x, .95, -3.1); for (const dx of [-1, 1]) bloco(g, .12, .9, .7, '#5a3b28', null, x + dx, .45, -3.1);
      for (let i = 0; i < 4; i++) { const cx = x - .8 + i * .5, cor = ['#5fe08a', '#ff6fa0', '#5fc8ff', '#ffd23f'][(s() * 4) | 0]; peca(g, i % 2 ? esf(.17) : cone(.18, .34, 14), cor, cx, i % 2 ? 1.19 : 1.19, -3.1); peca(g, cil(.04, .04, .2, 8), '#d8eef4', cx, 1.42, -3.1); } }
  },
  sala(g, s) {
    sala(g, { piso: '#b98a55', parede: '#e0c79a' });
    janela(g, -2, 2.7, -4.1); estante(g, 2.3, -3.9);
    pendente(g, -1.2, -1.8, 3.7, '#d8453a'); pendente(g, 2, -1.6, 3.9, '#d8453a'); quadroParede(g, -4.1, 2.8, -4.12, 1, 1.2, '#5cc46a'); quadroParede(g, 4.4, 2.6, -4.12, .8, 1, '#e8485a');
    bloco(g, 3.6, .03, 2.6, '#a8434a', 'liso', 0, .02, -1.2);
    bloco(g, 1.4, .12, .8, '#8a5a34', 'tabuas', -2.9, .85, -3); for (const dx of [-.6, .6]) bloco(g, .1, .85, .6, '#5a3b28', null, -2.9 + dx, .42, -3);
    peca(g, cil(.05, .14, .4, 10), '#3a3d47', -3.2, 1.11, -3); peca(g, cone(.3, .32, 16), '#ffd96a', -3.2, 1.45, -3);
    const q = bloco(g, 1.2, .9, .08, '#c9a13b', null, .2, 3.1, -4.12); bloco(g, 1, .7, .1, '#7fb6d9', 'liso', .2, 3.1, -4.1); void q;
    peca(g, cil(.22, .18, .4, 12), '#b9502f', 3.7, .2, -2); peca(g, esf(.45), mat('#4f9a3f', 'liso'), 3.7, .75, -2);
  },
  estudio(g) {
    sala(g, { piso: '#3b2a63', tipoPiso: 'xadrez', parede: '#5a3fb8', rodape: '#ffd23f' });
    const disco = peca(g, cil(1.35, 1.35, .08, 40), '#ffd23f', 0, 3.05, -4.1); disco.rotation.x = Math.PI / 2;
    const marca = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .5, map: tela(256, 256, c => { c.font = '900 220px "Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2b1670'; c.fillText('?', 128, 138); }) }));
    marca.position.set(0, 3.05, -4.04); g.add(marca);
    estante(g, -3.4, -3.9); estante(g, 3.4, -3.9);
    pendente(g, -2, -1.8, 3.9, '#ff5db1'); pendente(g, 2, -1.8, 3.9, '#37e0ff'); quadroParede(g, -5, 2.9, -4.12, .9, 1.1, '#ffd23f'); quadroParede(g, 5, 2.9, -4.12, .9, 1.1, '#ff5db1');
    for (const x of [-2, 2]) for (let i = 0; i < 3; i++) bloco(g, .9, .09, .05, ['#ff5db1', '#37e0ff', '#ffd23f'][i], null, x, 2.2 + i * .5, -4.1);
  },
};
export const MUNDOS = Object.keys(MUNDO);
export const FECHADOS = new Set(['palacio', 'laboratorio', 'sala', 'estudio']);

export const HORAS = {
  dia: { cima: '#5f9ee8', baixo: '#cfe8ff', sol: '#fff4dc', forca: 2.1, amb: '#cfe0ff', solo: '#8a7a5a', ambf: 1.25, az: -38, el: 46, carta: '#ffffff', nuvem: '#ffffff' },
  tarde: { cima: '#8a78c8', baixo: '#ffc48a', sol: '#ffb866', forca: 2.4, amb: '#ffd0b0', solo: '#7a5040', ambf: 1, az: 62, el: 19, carta: '#ffe2c4', nuvem: '#ffd9c0' },
  noite: { cima: '#0e1440', baixo: '#35508f', sol: '#9fc0ff', forca: 1.2, amb: '#5a74c8', solo: '#1a1830', ambf: 1.1, az: -50, el: 40, carta: '#c2ccf4', nuvem: '#4a5a96' },
  amanhecer: { cima: '#7fa8e0', baixo: '#ffd7d0', sol: '#ffd2a8', forca: 1.9, amb: '#e8d8f0', solo: '#705a60', ambf: 1.15, az: -68, el: 17, carta: '#fff0ea', nuvem: '#ffe4e0' },
};

export function montarMundo(nome, hora) {
  const H = HORAS[hora] || HORAS.dia, fechado = FECHADOS.has(nome), cena = new THREE.Scene(), s = sorte(nome);
  NOITE = hora === 'noite';
  cena.background = tela(8, 512, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, H.cima); k.addColorStop(.62, H.baixo); k.addColorStop(1, H.baixo); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  if (!fechado) cena.fog = new THREE.Fog(H.baixo, 30, 130);
  const g = grupo(cena);
  (MUNDO[nome] || MUNDO.vila)(g, s);
  cena.add(new THREE.HemisphereLight(H.amb, H.solo, H.ambf * (fechado ? .9 : .9)));
  const sol = new THREE.DirectionalLight(H.sol, H.forca * (fechado ? .6 : 1.15));
  const az = H.az * Math.PI / 180, el = Math.max(fechado ? 40 : 0, H.el) * Math.PI / 180;
  sol.position.set(Math.sin(az) * Math.cos(el) * 26, Math.sin(el) * 26, Math.cos(az) * Math.cos(el) * 26);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });
  sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; sol.shadow.camera.updateProjectionMatrix();
  cena.add(sol);
  if (!fechado) {
    const nuvem = tela(512, 256, (c, w, h) => { c.fillStyle = H.nuvem; for (const [x, y, r] of [[150, 160, 70], [240, 120, 92], [340, 150, 76], [420, 180, 46], [90, 185, 42]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillRect(90, 160, 330, 66); });
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), new THREE.MeshBasicMaterial({ map: nuvem, transparent: true, alphaTest: .3, fog: false })); m.position.set(-66 + i * 16 + s() * 8, 17 + s() * 16, -86 - s() * 14); cena.add(m); }
    if (hora === 'noite') {
      const pos = []; for (let i = 0; i < 300; i++) pos.push((s() - .5) * 220, 8 + s() * 70, -105 - s() * 20);
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      cena.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.4, sizeAttenuation: false, fog: false })));
      const lua = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: '#f4f2da', fog: false })); lua.position.set(16, 38, -100); cena.add(lua);
    }
  }
  return { cena, sol, hora: H };
}
