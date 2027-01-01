// Monta um fundo 3D a partir de uma descrição em JSON. Vira public/vendor/fundo3d.js (veja LEIAME.md).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { extras } from './itens3d.js';
import { vivo } from './vivo.js';
import { historia } from './historia/motor.js';
import { desenho } from './desenho/motor.js';

const W = 1296, H = 2304, F = 2400, HZ = 1092, CH = 1.5, OX = 108, OY = 192;
const DEPTH = { fundo: 11.5, meio: 10, perto: 8.4 };
const num = (v, d, a = -1e9, b = 1e9) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(b, Math.max(a, +v)) : d);
const col = (v, d) => (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v || '') ? v : d);
let ren, env, sc, rnd;

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, envMapIntensity: .35, ...o });
const glass = c => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: .7, roughness: .05, envMapIntensity: 1.2, depthWrite: false });
const neon = c => M(c, { emissive: c, emissiveIntensity: 1.5 });
const gold = () => M('#ffc23a', { metalness: 1, roughness: .28, envMapIntensity: .9 });
const metal = (c = '#cfd6dd') => M(c, { metalness: 1, roughness: .25, envMapIntensity: .8 });
function tex(w, h, f) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function scenario(spec) {
  const G = new THREE.Group(); sc.add(G);
  const add = (g, m, x = 0, y = 0, z = 0, o = {}) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); e.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); e.castShadow = o.cast !== false; e.receiveShadow = true; (o.to || G).add(e); return e; };
  const box = (w, h, d, m, x, y, z, o = {}) => add(new RoundedBoxGeometry(w, h, d, 3, Math.min(o.r ?? .05, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, o);
  const cyl = (r1, r2, h, m, x, y, z, o) => add(new THREE.CylinderGeometry(r1, r2, h, 40), m, x, y, z, o);
  const ball = (r, m, x, y, z, o) => add(new THREE.SphereGeometry(r, 32, 22), m, x, y, z, o);
  const tor = (R, r, m, x, y, z, o) => add(new THREE.TorusGeometry(R, r, 16, 64), m, x, y, z, o);

  // ---------- chão, parede ou céu ----------
  const floorType = spec.tipoChao || 'madeira';
  const f1 = col(spec.chao, { madeira: '#9a6238', xadrez: '#e9eef0', liso: '#4a3a8a', grama: '#4f9d4a', areia: '#e8c887' }[floorType] || '#9a6238');
  const shade = (c, k) => '#' + new THREE.Color(c).offsetHSL(0, 0, k).getHexString();
  const f2 = col(spec.chao2, shade(f1, -.06));
  const ft = tex(512, 512, (g, w, h) => {
    g.fillStyle = f1; g.fillRect(0, 0, w, h);
    if (floorType === 'madeira') for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = i % 2 ? f1 : f2; g.fillRect(x, 0, 64, h); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 0, 3, h); g.fillRect(x, (i * 173) % h, 64, 3); }
    else if (floorType === 'xadrez') { g.fillStyle = f2; g.fillRect(0, 0, 256, 256); g.fillRect(256, 256, 256, 256); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); g.strokeRect(256, 256, 256, 256); }
    else if (floorType === 'grama' || floorType === 'areia') for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < .5 ? f2 : shade(f1, .06); g.fillRect(rnd() * w, rnd() * h, 3, floorType === 'grama' ? 10 : 3); }
  });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(floorType === 'xadrez' ? 8 : 5, floorType === 'xadrez' ? 8 : 5);
  if (spec.chao !== false && floorType !== 'nenhum') add(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: ft, roughness: floorType === 'liso' || floorType === 'xadrez' ? .25 : .8, envMapIntensity: .25 }), 0, 0, -20, { rx: -Math.PI / 2, cast: false });
  if (spec.ceu || spec.parede === 'ceu') {
    const c = Array.isArray(spec.ceu) ? spec.ceu : ['#3d8bff', '#cfeaff'];
    sc.background = tex(64, 1024, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h * .55); gr.addColorStop(0, col(c[0], '#3d8bff')); gr.addColorStop(1, col(c[1], '#cfeaff')); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    if (spec.estrelas) for (let i = 0; i < 420; i++) ball(.03 + rnd() * .03, neon('#ffffff'), (rnd() - .5) * 46, (spec.chao === false ? -14 : 1.6) + rnd() * (spec.chao === false ? 34 : 16), -28, { cast: false });
  } else {
    const wc = col(spec.parede, '#2f7d68'); sc.background = new THREE.Color(wc);
    add(new THREE.PlaneGeometry(40, 20), M(wc, { roughness: .9, envMapIntensity: .15 }), 0, 10, -12, { cast: false });
    const kind = spec.tipoParede || 'lisa', alt = M(shade(wc, .07), { roughness: .8 });
    if (kind === 'ripas') for (let i = -12; i <= 12; i++) box(.09, 14, .05, alt, i * .48, 7, -11.95, { cast: false });
    if (kind === 'cortina') for (let i = -20; i <= 20; i++) cyl(.21, .21, 12, i % 2 ? M(wc, { roughness: .75 }) : alt, i * .34, 5.5, -11.9 + (i % 2) * .08, { cast: false });
    if (kind === 'blocos') { const dk = M(shade(wc, -.06), { roughness: .6, metalness: .2 }); for (let i = -7; i <= 7; i++) for (let j = 0; j < 9; j++) box(1.02, 1.02, .08, (i + j) % 2 ? alt : dk, i * 1.06, j * 1.06 + .55, -11.95, { r: .03 }); }
    if (kind === 'azulejo') { const tl = M(shade(wc, .05), { roughness: .25, envMapIntensity: .5 }); for (let i = -9; i <= 9; i++) for (let j = 0; j < 12; j++) box(.56, .56, .05, (i * 7 + j * 3) % 5 ? tl : alt, i * .6, j * .6 + .32, -11.96, { r: .04, cast: false }); }
    if (kind === 'painel') { const dk = M(shade(wc, -.025), { roughness: .5, metalness: .15 }); for (let i = -6; i <= 6; i++) for (let j = 0; j < 5; j++) box(1.62, 1.62, .1, (i + j) % 3 ? dk : alt, i * 1.68, j * 1.68 + .85, -11.96, { r: .12, cast: false }); box(30, .09, .06, M('#f07f1a'), 0, 1.05, -11.86, { cast: false }); for (const x of [-4.6, -1.55, 1.55, 4.6]) box(1.7, .07, .08, neon('#8fd8ff'), x, 4.9, -11.86, { cast: false }); }
    box(30, .18, .08, M(shade(wc, .25)), 0, .09, -11.93);
  }

  // ---------- objetos ----------
  const COLS = ['#1f9d55', '#ffc107', '#1e6fd9', '#e23b3b', '#8e44ad', '#f07f1a'];
  const lotto = (x, y, z, r, to) => { const bg = COLS[Math.floor(rnd() * 6)], n = String(1 + Math.floor(rnd() * 60)).padStart(2, '0'); const map = tex(256, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); for (const px of [64, 192]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(px, 64, 32, 0, 7); g.fill(); g.fillStyle = '#14202b'; g.font = 'bold 35px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, px, 66); } }); return ball(r, new THREE.MeshStandardMaterial({ map, roughness: .25, envMapIntensity: .5 }), x, y, z, { ry: -Math.PI / 2 + (rnd() - .5) * .9, to }); };
  const point = (c, i, x, y, z) => { const p = new THREE.PointLight(c, i, 9, 1.6); p.position.set(x, y, z); G.add(p); };
  // cada item é desenhado num grupo com origem na base (chão) ou no centro (pendurado)
  const ITEMS = {
    sofa: (g, c) => { const m = M(c || '#e8892f', { roughness: .8 }), o = { to: g }; box(2.5, .5, 1, m, 0, .42, 0, { ...o, r: .2 }); box(2.5, 1.05, .35, m, 0, .95, -.42, { ...o, r: .17 }); for (const s of [-1, 1]) box(.36, .85, 1.05, m, s * 1.35, .6, 0, { ...o, r: .18 }); for (const s of [-1, 1]) box(1.12, .26, .85, m, s * .58, .76, .06, { ...o, r: .12 }); },
    mesa: (g, c) => { const m = M(c || '#8a5a36'), o = { to: g }; box(2, .12, 1, m, 0, .95, 0, o); for (const x of [-.85, .85]) for (const z of [-.38, .38]) box(.12, .92, .12, m, x, .46, z, o); },
    cadeira: (g, c) => { const m = M(c || '#c9483b'), o = { to: g }; box(.75, .12, .7, m, 0, .62, 0, o); box(.75, .85, .1, m, 0, 1.12, -.3, o); for (const x of [-.3, .3]) for (const z of [-.28, .28]) box(.08, .6, .08, metal(), x, .3, z, o); },
    cama: (g, c) => { const o = { to: g }; box(1.8, .35, 2.2, M('#8a5a36'), 0, .28, 0, o); box(1.72, .28, 2.1, M('#f4f1ea', { roughness: .9 }), 0, .58, 0, o); box(1.76, .3, 1.4, M(c || '#4a7bd0', { roughness: .9 }), 0, .63, .38, o); box(1.2, .24, .45, M('#fff'), 0, .82, -.7, { ...o, r: .12 }); box(1.9, 1.3, .16, M('#8a5a36'), 0, .65, -1.12, o); },
    estante: (g, c) => { const m = M(c || '#8a5a36'), o = { to: g }; box(1.7, 2.6, .12, m, 0, 1.3, -.2, o); for (let k = 0; k < 4; k++) { box(1.8, .08, .5, m, 0, .1 + k * .72, 0, o); if (k < 3) for (let i = 0; i < 9; i++) { const h = .3 + rnd() * .28; box(.14, h, .3, M(COLS[Math.floor(rnd() * 6)]), -.7 + i * .175, .14 + k * .72 + h / 2, 0, { ...o, r: .02 }); } } for (const x of [-.88, .88]) box(.08, 2.6, .5, m, x, 1.3, 0, o); },
    armario: (g, c) => { const m = M(c || '#f4f7f8', { roughness: .35 }), o = { to: g }; for (let i = -1; i <= 1; i++) { box(.96, 1.05, .65, m, i * .99, .55, 0, o); box(.34, .05, .06, metal(), i * .99, .86, .35, o); } box(3.1, .1, .8, M('#2f5d6b', { roughness: .2 }), 0, 1.13, .02, o); },
    porta: (g, c) => { const o = { to: g }; box(1.5, 2.8, .12, M('#f1e4cc'), 0, 1.4, -.06, o); box(1.28, 2.62, .14, M(c || '#b5733c'), 0, 1.33, .02, o); ball(.09, gold(), .46, 1.3, .14, o); },
    tv: (g, c) => { const o = { to: g }; box(1.9, .5, .6, M('#3a2a20'), 0, .25, 0, o); box(1.75, 1.05, .1, M('#15151c', { roughness: .2 }), 0, 1.1, 0, o); box(1.6, .9, .02, neon(c || '#3d7bff'), 0, 1.1, .07, o); },
    abajur: (g, c) => { const o = { to: g }; cyl(.28, .32, .07, M('#333'), 0, .04, 0, o); cyl(.035, .035, 2.1, metal(), 0, 1.1, 0, o); cyl(.28, .46, .55, M(c || '#ffe2a8', { emissive: c || '#ffb347', emissiveIntensity: .7, side: 2 }), 0, 2.3, 0, { ...o, cast: false }); },
    planta: (g, c) => { const o = { to: g }; cyl(.34, .26, .62, M('#c96f3b'), 0, .31, 0, o); for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = rnd() * .45; const e = ball(.17, M(c || (rnd() < .5 ? '#2f9e54' : '#46b864')), Math.cos(a) * r, .75 + rnd(), Math.sin(a) * r * .7, o); e.scale.set(1, .45, 1.35); e.rotation.set(rnd(), rnd() * 6, rnd()); } },
    tapete: (g, c) => { const o = { to: g, cast: false }; cyl(1.9, 1.9, .03, M(c || '#b8403a', { roughness: 1 }), 0, .016, 0, o); cyl(1.55, 1.55, .032, M('#f0d9ad', { roughness: 1 }), 0, .018, 0, o); cyl(1.2, 1.2, .034, M(c || '#2f6f73', { roughness: 1 }), 0, .02, 0, o); },
    palco: (g, c) => { const o = { to: g }; cyl(2.3, 2.45, .2, M(c || '#4a2bc9', { roughness: .2 }), 0, .1, 0, o); tor(2.3, .045, neon('#ffd23f'), 0, .21, 0, { ...o, rx: Math.PI / 2, cast: false }); },
    caixa: (g, c) => { const o = { to: g }; box(.9, .75, .9, M(c || '#c9965a', { roughness: .8 }), 0, .38, 0, o); box(.14, .76, .92, M('#e8c58a'), 0, .385, 0, o); },
    cubo: (g, c) => box(.8, .8, .8, M(c || '#1e6fd9', { roughness: .3 }), 0, .4, 0, { to: g, r: .1 }),
    esfera: (g, c) => ball(.45, M(c || '#e23b3b', { roughness: .2 }), 0, .45, 0, { to: g }),
    cilindro: (g, c) => cyl(.35, .35, 1, M(c || '#ffc107', { roughness: .3 }), 0, .5, 0, { to: g }),
    cone: (g, c) => add(new THREE.ConeGeometry(.45, 1, 40), M(c || '#f07f1a'), 0, .5, 0, { to: g }),
    anel: (g, c) => tor(1.1, .05, neon(c || '#ffd23f'), 0, 0, 0, { to: g, cast: false }),
    coluna: (g, c) => { const m = M(c || '#e8e2d0'), o = { to: g }; box(.8, .18, .8, m, 0, .09, 0, o); cyl(.26, .3, 3.4, m, 0, 1.88, 0, o); box(.8, .18, .8, m, 0, 3.67, 0, o); },
    moedas: (g, c) => { const m = c ? metal(c) : gold(); for (let k = 0; k < 4; k++) { const x = (k - 1.5) * .34, n = 4 + Math.floor(rnd() * 9); for (let i = 0; i < n; i++) cyl(.15, .15, .042, m, x + (rnd() - .5) * .03, .024 + i * .045, (k % 2) * .25, { to: g }); } },
    ouro: (g) => { for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) box(.46, .19, .26, gold(), (i - (3 - row) / 2) * .5, .1 + row * .2, 0, { to: g, r: .045, ry: (rnd() - .5) * .12 }); },
    bolas: g => { for (let k = 0; k < 45; k++) { const x = (rnd() - .5) * 2.2; lotto(x, .2 + rnd() * rnd() * 1.1 * (1 - Math.abs(x) / 2.4), (rnd() - .5) * .9, .2, g); } },
    globo: (g) => { const R = .85, o = { to: g }; for (let i = 0; i < 34; i++) { let v; do { v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 1.3 - 1, rnd() * 2 - 1); } while (v.length() > 1); lotto(v.x * R * .8, 1.9 + v.y * R * .8, v.z * R * .8, R * .17, g); } add(new THREE.SphereGeometry(R, 40, 28), glass('#cfe8ff'), 0, 1.9, 0, { ...o, cast: false }).material.opacity = .17; tor(R, .045, gold(), 0, 1.9, 0, { ...o, rx: Math.PI / 2 }); cyl(.09, .14, 1.05, gold(), 0, .52, 0, o); cyl(.5, .6, .16, M('#10265e'), 0, .08, 0, o); },
    cofre: (g) => { const R = 1.35, o = { to: g }, st = metal('#8d99a6'); tor(R, .16, st, 0, 0, .1, o); cyl(R * .9, R * .9, .25, st, 0, 0, 0, { ...o, rx: Math.PI / 2 }); tor(R * .8, .06, gold(), 0, 0, .14, o); tor(R * .3, .07, gold(), 0, 0, .3, o); for (let i = 0; i < 3; i++) cyl(.05, .05, R * 1.25, gold(), 0, 0, .3, { ...o, rz: i * Math.PI / 3 }); ball(.18, gold(), 0, 0, .32, o); },
    janela: (g, c, it) => { const day = it.ceu === 'dia'; const sky = tex(512, 640, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, day ? '#4aa3ff' : '#0b1445'); gr.addColorStop(1, day ? '#d8f0ff' : '#3a2c7a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; if (day) for (const [cx, cy] of [[140, 180], [360, 300]]) for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(cx + i * 30, cy + (i % 2) * 14, 40, 0, 7); x.fill(); } else for (let i = 0; i < 90; i++) x.fillRect(rnd() * w, rnd() * h * .7, 3, 3); for (let i = 0; i < 9; i++) { const bh = 90 + rnd() * 150; x.fillStyle = day ? '#6f86a8' : '#10102a'; x.fillRect(i * 62, h - bh, 60, bh); x.fillStyle = day ? '#cfe4ff' : '#ffd97a'; for (let k = 0; k < 12; k++) if (rnd() < .5) x.fillRect(i * 62 + 10 + (k % 3) * 16, h - bh + 14 + Math.floor(k / 3) * 26, 9, 13); } }); const o = { to: g }, fr = M(c || '#f5ead6'), w = 1.9, h = 2.4; add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), 0, 0, 0, { ...o, cast: false }); for (const d of [-.5, 0, .5]) { box(.1, h + .12, .16, fr, d * w, 0, .05, o); box(w + .12, .1, .16, fr, 0, d * h, .05, o); } box(w + .4, .14, .34, fr, 0, -h / 2 - .08, .12, o); },
    cortina: (g, c) => { for (let i = -3; i <= 3; i++) cyl(.12, .15, 3.2, M(c || '#c9483b', { roughness: .85 }), i * .18, 0, (i % 2) * .05, { to: g }); },
    quadro: (g, c) => { const o = { to: g }; box(1, 1.2, .08, M('#6b3f22'), 0, 0, 0, o); box(.84, 1.04, .06, M(c || '#ffd23f'), 0, 0, .04, o); ball(.14, M('#fff'), 0, .16, .06, o); box(.6, .22, .02, M('#3fa34d'), 0, -.26, .08, o); },
    prateleira: (g, c) => { const o = { to: g }; box(1.9, .09, .4, M(c || '#8a5a36'), 0, 0, 0, o); for (let i = -2; i <= 2; i++) { const h = .28 + rnd() * .3; cyl(.1, .1, h, glass(COLS[Math.floor(rnd() * 6)]), i * .34, .05 + h / 2, .02, o); cyl(.11, .11, .06, M('#333'), i * .34, .08 + h, .02, o); } },
    frasco: (g, c) => { const o = { to: g }; cyl(.09, .32, .55, glass(c || '#38d39f'), 0, .28, 0, o); cyl(.1, .1, .28, glass('#e8fbff'), 0, .7, 0, o); },
    lampada: (g, c) => { const o = { to: g, cast: false }; cyl(.02, .02, 3, M('#555'), 0, 1.6, 0, o); cyl(.12, .42, .3, M(c || '#2f5d6b'), 0, 0, 0, o); ball(.15, neon('#fff0b8'), 0, -.15, 0, o); },
    refletor: (g, c) => { const o = { to: g, cast: false }; cyl(.2, .3, .5, M(c || '#222', { metalness: .7 }), 0, 0, 0, { ...o, rz: g.position.x < 0 ? -.35 : .35 }); ball(.16, neon('#fff6d5'), g.position.x < 0 ? .08 : -.08, -.26, 0, o); },
    interrogacao: (g, c) => { const k = .7, m = M(c || '#ffd23f', { roughness: .25, emissive: c || '#ffb300', emissiveIntensity: .25 }); const pts = [[-.42, .55], [-.3, .9], [.05, 1], [.4, .85], [.46, .52], [.28, .25], [.04, .06], [0, -.28]].map(([a, b]) => new THREE.Vector3(a * k, b * k, 0)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, .15 * k, 18), m, 0, 0, 0, { to: g }); ball(.15 * k, m, pts[0].x, pts[0].y, 0, { to: g }); ball(.15 * k, m, 0, -.28 * k, 0, { to: g }); ball(.19 * k, m, 0, -.72 * k, 0, { to: g }); },
    estrela: (g, c) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 1.571, r = i % 2 ? .28 : .65; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } add(new THREE.ExtrudeGeometry(s, { depth: .14, bevelThickness: .06, bevelSize: .05 }), M(c || '#ffd23f', { emissive: c || '#ffb300', emissiveIntensity: .3, roughness: .3 }), 0, 0, 0, { to: g }); },
    letreiro: (g, c, it) => { const t = String(it.texto || 'FALA!').slice(0, 14); const map = tex(1024, 320, (x, w, h) => { x.fillStyle = c || '#2b1670'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd23f'; let s = 190; do { x.font = `900 ${s}px "Arial Black",Impact,sans-serif`; s -= 10; } while (x.measureText(t).width > w - 80 && s > 40); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 6); }); box(2.9, 1, .14, M('#ffd23f'), 0, 0, -.02, { to: g }); add(new THREE.PlaneGeometry(2.75, .86), new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 0, .09, { to: g, cast: false }); },
    arvore: (g, c) => { const o = { to: g }; cyl(.16, .24, 1.4, M('#6b4a2b'), 0, .7, 0, o); for (const [x, y, z, r] of [[0, 2.1, 0, .85], [-.55, 1.7, .1, .55], [.55, 1.75, 0, .58], [0, 2.7, 0, .55]]) ball(r, M(c || '#3fa34d', { roughness: .85 }), x, y, z, o); },
    pinheiro: (g, c) => { const o = { to: g }; cyl(.14, .18, .5, M('#6b4a2b'), 0, .25, 0, o); for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(.9 - i * .22, 1.1, 24), M(c || '#2f7d4f', { roughness: .85 }), 0, .95 + i * .65, 0, o); },
    nuvem: (g, c) => { for (const [x, y, r] of [[0, 0, .6], [-.65, -.1, .42], [.65, -.12, .46], [.25, .28, .42]]) ball(r, M(c || '#ffffff', { roughness: 1, emissive: '#666666' }), x, y, 0, { to: g, cast: false }); },
    predio: (g, c) => { const h = 3 + rnd() * 2.5, o = { to: g }; box(1.3, h, .8, M(c || ['#5a6a8a', '#7a6a8a', '#8a7a6a', '#6a8a8a'][Math.floor(rnd() * 4)]), 0, h / 2, 0, o); const lit = neon('#ffd97a'), off = M('#cfe4ff', { roughness: .1 }); for (let y = .5; y < h - .3; y += .5) for (const x of [-.36, 0, .36]) box(.2, .26, .02, rnd() < .4 ? lit : off, x, y, .41, { ...o, cast: false }); },
    montanha: (g, c) => { const o = { to: g }; add(new THREE.ConeGeometry(2.6, 3.6, 7), M(c || '#6f86a8', { roughness: .9, flatShading: true }), 0, 1.8, 0, o); add(new THREE.ConeGeometry(.87, 1.2, 7), M('#ffffff', { flatShading: true }), 0, 3.01, 0, o); },
    pedra: (g, c) => { const e = add(new THREE.DodecahedronGeometry(.55), M(c || '#8a8f99', { flatShading: true, roughness: .9 }), 0, .35, 0, { to: g }); e.scale.set(1.3, .75, 1); },
    sol: (g, c) => ball(.7, neon(c || '#ffd23f'), 0, 0, 0, { to: g, cast: false }),
    lua: (g, c) => { ball(.62, M(c || '#f4f1da', { emissive: '#8a8a70' }), 0, 0, 0, { to: g, cast: false }); for (const [x, y, r] of [[-.2, .2, .13], [.22, -.15, .09], [.1, .28, .06]]) ball(r, M('#c9c6ae'), x, y, .56, { to: g, cast: false }); },
  };
  Object.assign(ITEMS, extras({ THREE, M, glass, neon, gold, metal, tex, box, cyl, ball, tor, add, rnd: () => rnd() }));
  const HANG = new Set(['planeta', 'nave', 'telao', 'escotilha', 'relogio', 'rolo', 'bolha', 'anel', 'cofre', 'janela', 'cortina', 'quadro', 'prateleira', 'lampada', 'refletor', 'interrogacao', 'estrela', 'letreiro', 'nuvem', 'sol', 'lua']);
  const HANGY = { planeta: 1350, nave: 560, telao: 620, escotilha: 640, relogio: 260, rolo: 1100, lampada: 240, refletor: 120, sol: 420, lua: 420, nuvem: 420, letreiro: 560, cofre: 700, janela: 640, cortina: 700 };
  const ALIAS = { luz: 'lampada', livros: 'estante', bola: 'esfera', sofá: 'sofa', árvore: 'arvore', interrogação: 'interrogacao', prédio: 'predio' };
  const anim = [];
  for (const it of (Array.isArray(spec.itens) ? spec.itens : []).slice(0, 48)) {
    if (!it || typeof it !== 'object') continue;
    const name = ALIAS[it.tipo] || it.tipo, make = ITEMS[name]; if (!make) continue;
    const d = typeof it.z === 'number' ? num(it.z, 10, 7, 30) : DEPTH[it.z] || (HANG.has(name) ? 11.7 : 10.4);
    const x = num(it.x, 540, -900, 1980), k = num(it.tam, 1, .15, 4), g = new THREE.Group();
    const hang = it.y !== undefined || HANG.has(name), px = x + OX, py = num(it.y, HANGY[name] || 640, -600, 2200) + OY;
    g.position.set((px - W / 2) * d / F, hang ? CH - (py - HZ) * d / F : 0, -d);
    g.scale.setScalar(k); g.rotation.z = -num(it.giro, 0) * Math.PI / 180; G.add(g);
    make(g, col(it.cor), it);
    anim.push({ g, it, d, k, base: g.position.clone(), rz: g.rotation.z });
    if (name === 'abajur') point('#ffb060', 8, g.position.x, 2.1 * k, -d + .5);
    if (name === 'lampada') point('#fff2d0', 8, g.position.x, g.position.y - .4, -d + .5);
  }
  for (const l of (Array.isArray(spec.luzes) ? spec.luzes : []).slice(0, 4)) if (l) { const d = num(l.z, 9, 5, 20), px = num(l.x, 540) + OX, py = num(l.y, 500) + OY; point(col(l.cor, '#ffffff'), num(l.forca, 14, 0, 60), (px - W / 2) * d / F, CH - (py - HZ) * d / F, -d); }
  return { G, anim };
}

// monta a cena (luzes + cenário) sem desenhar; usado pelo fundo parado e pelo modo 3D ao vivo
function build(spec, envMap, shadow = 2048) {
  let s = 2166136261; for (const ch of JSON.stringify(spec)) s = ((s ^ ch.charCodeAt(0)) * 16777619) >>> 0; // mesma descrição = mesma imagem
  s = (spec.semente ? num(spec.semente, 1) : s) % 2147483646 + 1; rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  sc = new THREE.Scene(); sc.environment = envMap;
  const amb = num(spec.luz, 1, .2, 2);
  sc.add(new THREE.HemisphereLight('#dfe8ff', '#3a2a22', .65 * amb));
  const sun = new THREE.DirectionalLight('#fff1dc', 1.9 * amb); sun.position.set(-4, 8, -2); sun.target.position.set(0, 0, -10); sun.castShadow = true;
  sun.shadow.mapSize.set(shadow, shadow); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 10, bottom: -10, near: .5, far: 35 }); sun.shadow.bias = -.0004; sc.add(sun, sun.target);
  const { anim } = scenario(spec);
  return { scene: sc, anim, sun };
}
function free(scene) {
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); m.dispose(); } if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose(); });
  if (scene.background && scene.background.isTexture) scene.background.dispose();
}

function render(spec) {
  if (!ren) {
    ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); ren.setPixelRatio(1); ren.setSize(W, H, false);
    ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = .8;
    env = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), .04).texture;
  }
  build(spec, env);
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(H / 2 / F) * 180 / Math.PI, W / H, .1, 100);
  cam.position.set(0, CH, 0); cam.setViewOffset(W, H, 0, H / 2 - HZ, W, H); // horizonte em HZ, linhas verticais retas
  ren.render(sc, cam);
  const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d'); g.filter = 'saturate(1.18) contrast(1.1)'; g.drawImage(ren.domElement, 0, 0);
  free(sc);
  return out;
}
const aoVivo = vivo({ THREE, RoomEnvironment, build, free, M, tex, W, H, F, HZ, CH, OX, OY });
window.Fundo3D = { render, vivo: aoVivo, historia: historia(aoVivo), desenho: desenho() };
