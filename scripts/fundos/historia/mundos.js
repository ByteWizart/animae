// Os mundos das histórias: montanha, neve, deserto, vila, vulcão, templo, salão do trono e vazio, em quatro horários.
import { THREE, toon, liso, peca, grp, caixa, cil, esf, cone, aro, sorte, tela } from './base.js';

const HORAS = {
  amanhecer: { ceu: ['#6f8fe8', '#ffb9a8', '#ffe2b0'], sol: '#ffd9b0', forca: 2.0, ceuLuz: '#ffe6e0', chaoLuz: '#8a6a7a', amb: 1.25, astro: '#fff0c0', alt: 5, nev: '#f4c9b8' },
  dia: { ceu: ['#3f8cf0', '#8cc6ff', '#dff2ff'], sol: '#fff4e0', forca: 2.3, ceuLuz: '#e8f4ff', chaoLuz: '#8a7a6a', amb: 1.3, astro: '#fffbe0', alt: 13, nev: '#cfe8ff' },
  tarde: { ceu: ['#5b3f8f', '#e8728a', '#ffbe6e'], sol: '#ffad66', forca: 2.2, ceuLuz: '#ffd0c0', chaoLuz: '#6a4a6a', amb: 1.15, astro: '#ffd27a', alt: 4, nev: '#e89a8a' },
  noite: { ceu: ['#0a0c2a', '#1d2560', '#41509a'], sol: '#9db4ff', forca: 1.35, ceuLuz: '#8ea6ff', chaoLuz: '#2a2450', amb: 1.15, astro: '#eef2ff', alt: 11, nev: '#2c3870' },
  eclipse: { ceu: ['#12061c', '#4a1240', '#c4502e'], sol: '#ff8a5a', forca: 1.4, ceuLuz: '#c080c0', chaoLuz: '#2a1030', amb: 1.05, astro: '#12061c', alt: 9, nev: '#5a1c3a' },
};
const CHAOS = {
  montanha: ['#d8b9a0', '#b8917e', '#8a5fb0', '#e8b23c'], neve: ['#e8eefc', '#c3cfe8', '#6f86c8', '#9fb4e8'], deserto: ['#e9b877', '#cf9450', '#a85f3a', '#f2cf7a'],
  vila: ['#cdbba6', '#a8917a', '#8a5fb0', '#e8b23c'], vulcao: ['#4a3a40', '#33262e', '#a8342a', '#ff8a2a'], templo: ['#f0dcb4', '#d6b888', '#c8862a', '#ffd25a'],
  salao: ['#b7a6b8', '#8f7d96', '#6b4a8a', '#e8b23c'], vazio: ['#5a2fb8', '#4a249c', '#8a5ae8', '#b89aff'],
};
export const MUNDOS = Object.keys(CHAOS);
export const HORARIOS = Object.keys(HORAS);

/* piso de pedra em círculos, com estrela no meio */
function piso(cores, seed) {
  const [clara, escura, faixa, ouro] = cores, r = sorte(seed);
  return tela(2048, 2048, (x, W) => {
    const C = W / 2, k = W / 60; // 60 unidades de lado
    x.fillStyle = clara; x.fillRect(0, 0, W, W);
    let raio = 1.1;
    for (let n = 0; raio < 30; n++) {
      const larg = .75 + n * .035, gomos = 8 + n * 6, giro = r() * 6;
      for (let i = 0; i < gomos; i++) {
        const a0 = giro + i / gomos * Math.PI * 2, a1 = giro + (i + 1) / gomos * Math.PI * 2;
        x.beginPath(); x.arc(C, C, (raio + larg) * k, a0, a1); x.arc(C, C, raio * k, a1, a0, true); x.closePath();
        x.fillStyle = (n === 2) ? (i % 2 ? faixa : ouro) : (r() > .62 ? escura : clara); x.globalAlpha = n === 2 ? .45 : .55; x.fill(); x.globalAlpha = 1;
        x.strokeStyle = 'rgba(40,20,50,.2)'; x.lineWidth = 3; x.stroke();
      }
      raio += larg;
    }
    for (const [pontas, fora, cor] of [[8, 1.6, faixa]]) {
      x.globalAlpha = .5;
      x.beginPath();
      for (let i = 0; i < pontas * 2; i++) { const a = i / pontas * Math.PI + (cor === ouro ? Math.PI / pontas : 0), q = (i % 2 ? .55 : fora) * k; x.lineTo(C + Math.cos(a) * q, C + Math.sin(a) * q); }
      x.closePath(); x.fillStyle = cor; x.fill(); x.globalAlpha = 1;
    }
  });
}

function rocha(to, x, y, z, rx, ry, rz, cor, r) {
  const g = new THREE.DodecahedronGeometry(1, 1), p = g.attributes.position;
  const d = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!d.has(k)) d.set(k, .78 + r() * .42); const f = d.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); }
  g.computeVertexNormals();
  const m = peca(to, g, cor, x, y, z, 0); m.scale.set(rx, ry, rz); m.rotation.y = r() * 6;
  return m;
}
function penhascos(c, cor, cor2, r) {
  for (const lado of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = -3 - i * 4.2 - r() * 1.5, x = lado * (7.2 + i * .5 + r() * 1.5), alt = 4 + r() * 3.5;
    rocha(c, x, alt * .35, z, 2 + r(), alt, 2.2, i % 2 ? cor : cor2, r);
    rocha(c, x - lado * 1.3, 1, z + 1.2, 1.3, 1.6 + r(), 1.4, cor2, r);
  }
}
function montes(c, cor, pico, r) {
  for (let i = 0; i < 9; i++) {
    const x = -28 + i * 7 + r() * 3, z = -34 - r() * 9, h = 9 + r() * 9;
    const m = peca(c, cone(h * .62, h, 6), cor, x, h / 2 - 1, z, 0); m.rotation.y = r() * 3;
    if (pico) { const p = peca(c, cone(h * .2, h * .32, 6), pico, x, h - 1 - h * .16 + .03, z, 0); p.rotation.y = m.rotation.y; }
  }
}
function pagode(to, x, z, s, telhado) {
  const g = grp(to, x, 0, z); g.scale.setScalar(s);
  peca(g, caixa(3.4, .5, 3.4), '#b7a39a', 0, .25, 0);
  let y = .5;
  for (let i = 0; i < 3; i++) {
    const w = 2.6 - i * .55;
    peca(g, caixa(w, 1.25, w), '#c4473d', 0, y + .62, 0);
    peca(g, caixa(w * .28, .62, .06, .02), '#ffd27a', 0, y + .55, w / 2 + .02, 0);
    for (const sx of [-1, 1]) peca(g, caixa(.12, 1.25, .12, .02), '#5a2430', sx * (w / 2 - .06), y + .62, w / 2 + .03, 0);
    const t = peca(g, cone(w * 1.08, .8, 4), telhado, 0, y + 1.62, 0, .04); t.rotation.y = Math.PI / 4;
    y += 1.55;
  }
  peca(g, cil(.04, .04, 1), '#e8b23c', 0, y + .55, 0, .015); peca(g, esf(.16), '#e8b23c', 0, y + 1.1, 0);
  return g;
}
function estatua(to, x, z, s, cor) {
  const g = grp(to, x, 0, z); g.scale.setScalar(s);
  peca(g, caixa(1.8, .9, 1.6), cor, 0, .45, 0, .04);
  peca(g, cil(.45, .78, 2.3, 8), cor, 0, 2.05, 0, .04);
  peca(g, esf(.46, 12, 10), cor, 0, 3.6, 0, .04);
  for (const sd of [-1, 1]) { const b = peca(g, cil(.16, .2, 1.4, 8), cor, sd * .66, 2.35, .12); b.rotation.z = sd * .28; }
  peca(g, cil(.07, .07, 4, 8), cor, .95, 2.9, .3); peca(g, cone(.2, .6, 6), cor, .95, 5.15, .3);
}
function cerejeira(to, x, z, s, folha, r) {
  const g = grp(to, x, 0, z); g.scale.setScalar(s);
  const tr = peca(g, cil(.16, .3, 2.2, 8), '#6b3f36', 0, 1.1, 0); tr.rotation.z = (r() - .5) * .2;
  for (let i = 0; i < 7; i++) peca(g, esf(.55 + r() * .4, 14, 10), folha, (r() - .5) * 2, 2.3 + r() * 1.1, (r() - .5) * 1.2, .035);
}
function pinheiro(to, x, z, s, neve) {
  const g = grp(to, x, 0, z); g.scale.setScalar(s);
  peca(g, cil(.14, .2, .8, 8), '#5a3a30', 0, .4, 0);
  for (let i = 0; i < 3; i++) { peca(g, cone(1.05 - i * .24, 1.15, 9), '#2f6f5e', 0, 1.2 + i * .68, 0, .035); if (neve) peca(g, cone(.52 - i * .12, .5, 9), '#f4f7ff', 0, 1.6 + i * .68, 0, 0); }
}
function casa(to, x, z, s, telhado, parede) {
  const g = grp(to, x, 0, z); g.scale.setScalar(s);
  peca(g, caixa(2.8, 2, 2.2), parede, 0, 1, 0, .035);
  const t = peca(g, cone(2.35, 1.3, 4), telhado, 0, 2.6, 0, .045); t.rotation.y = Math.PI / 4; t.scale.z = .85;
  peca(g, caixa(.66, 1.15, .08, .02), '#5a2f2a', -.5, .57, 1.12, .02);
  peca(g, caixa(.66, .6, .08, .02), '#ffd27a', .65, 1.15, 1.12, .02);
}
function bandeirinhas(to, y, z, r) {
  const cores = ['#e8443c', '#f2b035', '#2f9f8f', '#8a5fd0', '#f4f4f4'], pts = [];
  for (let i = 0; i <= 26; i++) { const u = i / 26, x = -9 + u * 18, yy = y + Math.pow(u * 2 - 1, 2) * 1.5; pts.push(new THREE.Vector3(x, yy, z)); if (i % 1 === 0 && i < 26) { const f = peca(to, caixa(.42, .55, .03, .01), cores[Math.floor(r() * 5)], x + .3, yy - .34, z, 0); f.rotation.z = (r() - .5) * .25; f.castShadow = false; } }
  peca(to, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .025, 6), '#3a2a30', 0, 0, 0, 0);
}
function coluna(to, x, z, h, cor) {
  peca(to, caixa(1.1, .35, 1.1), cor, x, .17, z); peca(to, cil(.36, .42, h, 14), cor, x, h / 2 + .35, z, .03); peca(to, caixa(1.15, .4, 1.15), cor, x, h + .55, z);
}
function estandarte(to, x, y, z, cor) {
  peca(to, cil(.04, .04, 1.3, 8), '#e8b23c', x, y + 1.05, z, .012).rotation.z = Math.PI / 2;
  peca(to, caixa(1, 2, .05, .02), cor, x, y, z, .025);
  peca(to, new THREE.CircleGeometry(.24, 24), '#ffd25a', x, y + .15, z + .04, 0);
}

export function montarMundo(mundo, hora) {
  if (!CHAOS[mundo]) mundo = 'montanha';
  if (!HORAS[hora]) hora = 'dia';
  const H = HORAS[hora], r = sorte(mundo + 'x'), cena = new THREE.Scene(), c = grp(cena);
  const dentro = mundo === 'salao', vazio = mundo === 'vazio';
  cena.background = tela(64, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h), ceu = vazio ? ['#2a1470', '#5a2fb8', '#8a5ae8'] : mundo === 'vulcao' && hora !== 'noite' ? ['#2a1030', '#8a2a30', '#e8783a'] : H.ceu;
    g.addColorStop(0, ceu[0]); g.addColorStop(.38, ceu[1]); g.addColorStop(.62, ceu[2]); g.addColorStop(1, ceu[2]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  cena.fog = new THREE.Fog(vazio ? '#6a3fd0' : dentro ? '#6a5a7a' : mundo === 'vulcao' ? '#5a2030' : H.nev, dentro ? 26 : 22, dentro ? 70 : 62);
  const hemi = new THREE.HemisphereLight(H.ceuLuz, H.chaoLuz, H.amb); cena.add(hemi);
  const sol = new THREE.DirectionalLight(H.sol, H.forca);
  sol.position.set(-6, hora === 'tarde' || hora === 'amanhecer' ? 7 : 11, 8); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); sol.shadow.bias = -.001; sol.shadow.normalBias = .03;
  cena.add(sol, sol.target);
  const recorte = new THREE.DirectionalLight(hora === 'noite' ? '#8ab0ff' : '#ffe0c0', .7); recorte.position.set(5, 4, -8); cena.add(recorte);

  if (vazio) {
    peca(c, cil(6, 6.4, .6, 64), '#c9b0ff', 0, -.3, 0, .05).castShadow = false;
    for (let i = 0; i < 26; i++) peca(c, esf(.05 + r() * .09, 8, 6), liso('#e8dcff'), (r() - .5) * 26, r() * 14, -8 - r() * 14, 0);
    return { cena, piso: 0 };
  }
  const tex = piso(CHAOS[mundo], mundo);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshToonMaterial({ map: tex, gradientMap: toon('#fff').gradientMap }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; c.add(chao);
  const fora = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), toon(mundo === 'neve' ? '#dfe7fa' : mundo === 'deserto' ? '#dca060' : mundo === 'vulcao' ? '#2a2028' : dentro ? '#6a5a70' : mundo === 'templo' ? '#d6b888' : '#6f9a4a'));
  fora.rotation.x = -Math.PI / 2; fora.position.y = -.02; c.add(fora);

  if (!dentro) {
    if (hora === 'noite' || hora === 'eclipse') for (let i = 0; i < 130; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(.05 + r() * .06, 6, 4), liso('#ffffff', { fog: false })); e.position.set((r() - .5) * 90, 5 + r() * 34, -48); c.add(e); }
    const astro = new THREE.Mesh(new THREE.CircleGeometry(hora === 'dia' ? 1.6 : 2.6, 40), liso(H.astro, { fog: false })); astro.position.set(mundo === 'templo' ? -11 : 9, H.alt + 3, -47); c.add(astro);
    if (hora === 'eclipse') { const anel = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.1, 48), liso('#ffd27a', { fog: false })); anel.position.copy(astro.position); c.add(anel); }
    if (hora !== 'noite' && hora !== 'eclipse') for (let i = 0; i < 6; i++) { const g = grp(c, -22 + i * 9 + r() * 3, 11 + r() * 7, -40 - r() * 5); for (let k = 0; k < 4; k++) { const n = new THREE.Mesh(esf(.9 + r(), 12, 8), toon('#ffffff', { emissive: '#554466', fog: false })); n.position.set(k * 1.2, r() * .5, 0); n.scale.y = .6; g.add(n); } }
  }

  // miudezas espalhadas: o olho encontra coisa em qualquer canto
  if (!dentro) {
    const chao2 = { neve: ['#ffffff', '#b9c6e8'], deserto: ['#c88a58', '#8f6a3a'], vulcao: ['#4a343c', '#ff7a2a'] }[mundo] || ['#a99a92', '#4f8f3a'];
    for (let i = 0; i < 34; i++) {
      const x = (i % 2 ? 1 : -1) * (2.8 + r() * 5), z = 3 - r() * 13;
      if (i % 3) for (let k = 0; k < 3; k++) { const f = peca(c, cone(.08, .34 + r() * .2, 5), chao2[1], x + k * .13, .17, z, 0); f.rotation.z = (k - 1) * -.35; }
      else rocha(c, x, .1, z, .16 + r() * .3, .16 + r() * .18, .2 + r() * .2, chao2[0], r);
    }
  }

  switch (mundo) {
    case 'montanha':
      montes(c, '#8a86c0', '#f2f0ff', r); penhascos(c, '#c4806a', '#a86a62', r);
      pagode(c, -4.6, -9, 1.05, '#3b4fa0'); estatua(c, 3.6, -11, 1.35, '#b9a7a8'); estatua(c, .2, -17, 1.5, '#a89aa6');
      cerejeira(c, 5.4, -4.5, 1, '#ffb0cc', r); cerejeira(c, -6, -3, .85, '#ffb0cc', r); bandeirinhas(c, 7, -8, r);
      break;
    case 'neve':
      montes(c, '#9aa8d8', '#ffffff', r); penhascos(c, '#aab4d4', '#e4ebfa', r);
      pagode(c, 4.6, -10, 1, '#f4f7ff'); estatua(c, -3.8, -12, 1.3, '#aab0c8');
      for (let i = 0; i < 10; i++) pinheiro(c, (i % 2 ? -1 : 1) * (4.4 + r() * 2.5), -2 - i * 1.6, .8 + r() * .5, true);
      break;
    case 'deserto':
      penhascos(c, '#e08a48', '#c46a3a', r);
      for (const [x, z, s] of [[-9, -28, 11], [6, -34, 14], [16, -26, 8]]) { const p = peca(c, cone(s * .78, s, 4), '#e8a85a', x, s / 2, z, 0); p.rotation.y = .5; }
      estatua(c, -4.2, -9.5, 1.25, '#d8a070'); estatua(c, 4.2, -9.5, 1.25, '#d8a070');
      for (let i = 0; i < 6; i++) rocha(c, (r() - .5) * 11, .1, -4 - r() * 5, .3 + r() * .4, .3, .4, '#c88a58', r);
      break;
    case 'vila':
      montes(c, '#7a86b8', '#eef0ff', r);
      casa(c, -5.2, -7, 1.15, '#3b4fa0', '#f0e0c8'); casa(c, 5.3, -8, 1.2, '#b4443c', '#f4e8d0'); casa(c, -1.8, -14, 1.3, '#2f7a6e', '#f0d8c0'); casa(c, 3.2, -16, 1.1, '#8a4a90', '#f4e0d8');
      cerejeira(c, -3.6, -4.8, .9, '#ffa8c8', r); cerejeira(c, 4, -4.4, 1, '#ffa8c8', r); cerejeira(c, .8, -11, 1.3, '#ffc0d8', r); cerejeira(c, -7, -12, 1.4, '#ffa8c8', r);
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { peca(c, cil(.06, .08, 1.7, 8), '#5a3a30', sd * 3.5, .85, -1.5 - i * 3); peca(c, caixa(.4, .5, .4, .1), hora === 'noite' || hora === 'tarde' ? liso('#ffd27a') : toon('#e8603c'), sd * 3.5, 1.85, -1.5 - i * 3); }
      bandeirinhas(c, 6.6, -7, r);
      break;
    case 'vulcao': {
      penhascos(c, '#4a3440', '#33242e', r);
      peca(c, cil(3.2, 15, 15, 9), '#3a2632', 0, 6, -36, 0); peca(c, cil(3, 3, .4, 9), liso('#ff7a1a', { fog: false }), 0, 13.6, -36, 0);
      for (let i = 0; i < 5; i++) { const l = peca(c, caixa(.5, 9, .2, .05), liso('#ff6a1a'), -3 + i * 1.5 + r(), 8, -28 + r(), 0); l.rotation.z = (r() - .5) * .6; }
      for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const l = peca(c, caixa(.5 + r() * .4, .04, 2.6, .02), liso(i % 2 ? '#ffb02a' : '#ff5a1a'), sd * (4.3 + r() * .8), .03, 2 - i * 2.4, 0); l.rotation.y = (r() - .5) * .8; }
      const lava = new THREE.PointLight('#ff6a2a', 14, 16); lava.position.set(-4, 1, -2); cena.add(lava);
      break;
    }
    case 'templo': {
      montes(c, '#d8a878', null, r);
      for (let i = 0; i < 6; i++) peca(c, caixa(13 - i * 1.1, .42, 1), '#ead2a4', 0, .2 + i * .42, -9 - i * .9);
      for (const x of [-5.4, -2.9, 2.9, 5.4]) coluna(c, x, -13, 5.6, '#f2ddb0');
      peca(c, caixa(12.6, .9, 1.4), '#d6b888', 0, 7, -13);
      peca(c, new THREE.CircleGeometry(2.1, 40), hora === 'eclipse' ? '#3a1a2a' : '#f2b035', 0, 5.4, -14.2, 0);
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = peca(c, cone(.24, .9, 4), '#f2b035', Math.cos(a) * 2.6, 5.4 + Math.sin(a) * 2.6, -14.2, .03); p.rotation.z = a - Math.PI / 2; }
      for (const sd of [-1, 1]) { coluna(c, sd * 5.6, -5, 4, '#f2ddb0'); estandarte(c, sd * 5.6, 3.2, -4.4, '#c4342e'); cerejeira(c, sd * 8, -7, 1.2, '#4a9a50', r); }
      break;
    }
    case 'salao': {
      peca(c, caixa(3, .04, 24, .02), '#6b2fa0', 0, .02, -5, 0).castShadow = false;
      for (const sd of [-1, 1]) peca(c, caixa(.18, .05, 24, .02), '#e8b23c', sd * 1.45, .03, -5, 0);
      peca(c, caixa(30, 16, .5), hora === 'noite' ? '#5a4a70' : '#a894a8', 0, 8, -18, 0);
      for (const sd of [-1, 1]) { peca(c, caixa(.5, 16, 30), hora === 'noite' ? '#4a3c60' : '#9a869a', sd * 10, 8, -4, 0); for (let i = 0; i < 4; i++) { coluna(c, sd * 5.2, -1 - i * 4.2, 6.5, '#cbb8c8'); estandarte(c, sd * 5.2, 4.2, -.35 - i * 4.2, i % 2 ? '#2f52b0' : '#c4342e'); peca(c, caixa(.1, 3, 1.3, .05), liso(hora === 'noite' ? '#3a4a9a' : '#ffe8b0'), sd * 9.7, 5, -3 - i * 4.2, 0); } }
      for (let i = 0; i < 4; i++) peca(c, caixa(6 - i, .4, 2.2 - i * .3), '#b7a0b8', 0, .2 + i * .4, -12.5);
      const t = grp(c, 0, 1.6, -12.8); peca(t, caixa(2, .7, 1.2), '#e8b23c', 0, .35, 0, .04); peca(t, caixa(2, 3, .35), '#e8b23c', 0, 2, -.55, .04); peca(t, caixa(1.5, 2.4, .1), '#c4342e', 0, 1.95, -.33, 0); for (const sd of [-1, 1]) peca(t, esf(.24), '#ffd25a', sd * .95, 3.6, -.55);
      estandarte(c, -3.6, 6, -17.6, '#c4342e'); estandarte(c, 3.6, 6, -17.6, '#c4342e');
      break;
    }
  }
  return { cena };
}
