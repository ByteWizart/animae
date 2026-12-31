// Peças comuns do modo história: materiais de quadrinhos (cel shading), contorno a nanquim e formas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const INK = '#181226';
const grad = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 170, 170, 170, 255, 232, 232, 232, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const toons = new Map(), inks = new Map();
export function toon(c, o) {
  const k = c + (o ? JSON.stringify(o) : '');
  let m = toons.get(k);
  if (!m) { m = new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...o }); m.userData.fixo = true; toons.set(k, m); }
  return m;
}
export const liso = (c, o) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o }); return m; };
export function ink(th) {
  let m = inks.get(th);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${th.toFixed(4)};`); };
    m.customProgramCacheKey = () => 'hink' + th.toFixed(4); m.userData.fixo = true; inks.set(th, m);
  }
  return m;
}
/* malha com contorno; th = 0 desliga */
export function peca(to, geo, mat, x = 0, y = 0, z = 0, th = .025) {
  const e = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat);
  e.position.set(x, y, z); e.castShadow = true; e.receiveShadow = true; to.add(e);
  if (th) e.add(new THREE.Mesh(geo, ink(th)));
  return e;
}
export const grp = (to, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (to) to.add(g); return g; };
export const caixa = (w, h, d, r = .06) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cil = (rt, rb, h, n = 20) => new THREE.CylinderGeometry(rt, rb, h, n);
export const esf = (r, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b);
export const cone = (r, h, n = 20) => new THREE.ConeGeometry(r, h, n);
export const capsula = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
export const aro = (r, t, arco) => new THREE.TorusGeometry(r, t, 10, 36, arco || Math.PI * 2);
export const num = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
export const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const suave = p => { p = lim(p); return p * p * (3 - 2 * p); };
export const mist = (a, b, p) => a + (b - a) * p;
export const hex = (v, d) => (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v || '') ? v : d);
/* números "aleatórios" sempre iguais, para o cenário não mudar entre um quadro e outro */
export function sorte(seed) { let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function tela(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function soltar(o) {
  o.traverse(e => {
    if (e.geometry) e.geometry.dispose();
    for (const m of [].concat(e.material || [])) if (!m.userData.fixo) { if (m.map) m.map.dispose(); m.dispose(); }
  });
  if (o.background && o.background.dispose) o.background.dispose();
}
