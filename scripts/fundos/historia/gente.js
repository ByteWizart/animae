// Personagens do modo história (os coadjuvantes "de gente"), os fardos do herói e os objetos.
import { THREE, INK, toon, liso, peca, grp, caixa, cil, esf, cone, aro, capsula, tela, hex } from './base.js';

/* ---------- gente ---------- */
const PELES = { pale: '#ffe0c8', clara: '#ffd2ac', media: '#e0a878', morena: '#b07850', escura: '#7a4e36' };
export const GENTE = {
  rei: { top: '#f4efe2', faixa: '#e8b23c', calca: '#2b3a78', cabelo: '#2a1c24', barba: true, chapeu: 'coroa', capa: '#c4342e', arma: 'espada', esc: 1.12 },
  rainha: { top: '#7a35b0', saia: '#5a248a', faixa: '#e8b23c', cabelo: '#3a1c18', penteado: 'longo', chapeu: 'coroa' },
  guerreiro: { top: '#3a4a88', faixa: '#c4342e', calca: '#2a2440', cabelo: '#201418', barba: true, chapeu: 'elmo', capa: '#c4342e', arma: 'espada', ombro: true },
  gigante: { top: '#b8502e', faixa: '#3a2418', calca: '#4a2c22', cabelo: '#1c1014', barba: true, penteado: 'coque', arma: 'martelo', esc: 1.38, largo: 1.45, pele: '#b07850', ombro: true },
  arqueiro: { top: '#2f6a40', faixa: '#6a4428', calca: '#33302a', cabelo: '#4a2c1c', chapeu: 'pena', arma: 'arco' },
  lanceiro: { top: '#2f8a80', faixa: '#e8b23c', calca: '#1f3a48', cabelo: '#1c1014', penteado: 'coque', arma: 'lanca' },
  mestre: { top: '#e8e2d2', saia: '#2b4aa0', faixa: '#6a4428', cabelo: '#f2f2f6', barba: 'longa', chapeu: 'palha', arma: 'cajado' },
  sabio: { top: '#f0c040', saia: '#2b3a78', faixa: '#c4342e', cabelo: '#e8e8ee', barba: 'longa', chapeu: 'coroa' },
  guarda: { top: '#c4342e', faixa: '#e8b23c', calca: '#2a2030', cabelo: '#201418', chapeu: 'elmo', arma: 'lanca' },
  aldeao: { top: '#8a6a44', faixa: '#4a3424', calca: '#4a3a40', cabelo: '#3a2418', chapeu: 'palha' },
  aldea: { top: '#4a7ac4', saia: '#3a62a8', faixa: '#e8b23c', cabelo: '#5a2c1c', penteado: 'longo' },
  mae: { top: '#d8486a', saia: '#b4345a', faixa: '#f2d070', cabelo: '#2a1418', penteado: 'coque' },
  pai: { top: '#3f6aa0', faixa: '#6a4428', calca: '#33344a', cabelo: '#2a1c18', barba: true },
  monge: { top: '#f29a2e', saia: '#e07a1e', faixa: '#8a2a20', cabelo: null },
  ladrao: { top: '#2a2630', faixa: '#c4342e', calca: '#1c1a22', cabelo: '#1c1014', mascara: true },
  ferreiro: { top: '#a8603a', faixa: '#3a2418', calca: '#3a2c2a', cabelo: null, barba: true, arma: 'martelo', largo: 1.2 },
};

function rosto(pele, cfg) {
  return (humor, falando, piscando) => (x, W) => {
    x.clearRect(0, 0, W, W); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = INK;
    const bravo = humor === 'angry' || humor === 'smirk', medo = humor === 'scared' || humor === 'shock' || humor === 'worry';
    for (const sd of [-1, 1]) {
      const ex = 128 + sd * 46, ey = 120;
      if (piscando || humor === 'laugh') { x.lineWidth = 9; x.beginPath(); x.moveTo(ex - 20, ey + 4); x.quadraticCurveTo(ex, ey - 16, ex + 20, ey + 4); x.stroke(); }
      else { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, 24, medo ? 26 : 19, 0, 0, 7); x.fill(); x.lineWidth = 6; x.stroke(); x.fillStyle = INK; x.beginPath(); x.arc(ex - sd * 3, ey + 2, medo ? 7 : 11, 0, 7); x.fill(); }
      const t = bravo ? 13 : medo ? -12 : 0;
      x.lineWidth = 13; x.strokeStyle = cfg.cabelo || INK; x.beginPath(); x.moveTo(ex - 26, ey - 36 - t * sd); x.lineTo(ex + 26, ey - 36 + t * sd); x.stroke(); x.strokeStyle = INK;
    }
    x.lineWidth = 7; x.beginPath(); x.moveTo(128, 138); x.lineTo(120, 166); x.lineTo(132, 168); x.stroke();
    x.fillStyle = '#4a1420';
    if (falando || humor === 'laugh' || humor === 'shock') { x.beginPath(); x.ellipse(128, 202, 24, humor === 'shock' ? 28 : 18, 0, 0, 7); x.fill(); x.stroke(); }
    else { x.lineWidth = 9; x.beginPath(); x.moveTo(102, humor === 'sad' || medo ? 210 : 200); x.quadraticCurveTo(128, humor === 'sad' || medo || humor === 'angry' ? 192 : humor === 'smile' ? 218 : 204, 154, humor === 'smirk' ? 190 : humor === 'sad' || medo ? 210 : 200); x.stroke(); }
  };
}

export function arma(tipo) {
  const g = grp(null);
  const cabo = (len, cor = '#6a4428') => peca(g, cil(.05, .05, len, 8), cor, 0, len / 2 - .35, 0, .018);
  switch (tipo) {
    case 'espada': cabo(.55, '#4a2c22'); peca(g, caixa(.42, .09, .12, .02), '#e8b23c', 0, .24, 0); peca(g, caixa(.16, 1.45, .06, .02), '#e8eefc', 0, 1, 0, .022); peca(g, cone(.11, .26, 4), '#e8eefc', 0, 1.84, 0, .02); break;
    case 'lanca': cabo(3.2); peca(g, cone(.14, .48, 4), '#e8eefc', 0, 3.05, 0, .025); peca(g, esf(.11), '#c4342e', 0, 2.78, 0, .018); break;
    case 'martelo': cabo(2.3); peca(g, caixa(1.05, .62, .62, .1), '#8a8aa0', 0, 2.05, 0, .045); peca(g, caixa(.22, .68, .68, .04), '#e8b23c', 0, 2.05, 0, .025); break;
    case 'cajado': cabo(2.6, '#8a5a34'); peca(g, aro(.2, .06), '#e8b23c', 0, 2.45, 0, .02); break;
    case 'arco': peca(g, aro(.75, .05, Math.PI), '#8a5a34', 0, .2, 0, .018).rotation.z = -Math.PI / 2; peca(g, cil(.012, .012, 1.5, 4), '#eee', 0, .2, 0, 0); break;
    case 'flecha': peca(g, cil(.03, .03, 1.5, 6), '#8a5a34', 0, .4, 0, .012); peca(g, cone(.08, .24, 4), '#e8eefc', 0, 1.25, 0, .015); peca(g, caixa(.2, .22, .02, .005), '#c4342e', 0, -.3, 0); break;
    case 'escudo': { const d = peca(g, cil(.68, .68, .12, 28), '#e8b23c', 0, .25, .12, .04); d.rotation.x = Math.PI / 2; peca(g, new THREE.CircleGeometry(.42, 28), '#c4342e', 0, .25, .19, 0); peca(g, esf(.14), '#ffd25a', 0, .25, .2); break; }
    case 'adaga': cabo(.4, '#4a2c22'); peca(g, cone(.09, .7, 4), '#e8eefc', 0, .55, 0, .018); break;
    case 'tocha': cabo(1.2); peca(g, cone(.2, .55, 10), liso('#ff9a2a'), 0, 1.15, 0, .02); peca(g, cone(.11, .34, 8), liso('#ffe25a'), 0, 1.08, .1, 0); break;
  }
  return g;
}

/* boneco de gente, com as mesmas juntas do herói (assim a mesma pose serve para os dois) */
export function pessoa(tipo, mudar) {
  const cfg = { ...(GENTE[tipo] || GENTE.aldeao), ...(mudar || {}) };
  const pele = hex(cfg.pele, PELES[cfg.pele] || PELES.clara), larg = cfg.largo || 1, couro = '#3a2418';
  const root = grp(null), turn = grp(root), roll = grp(turn, 0, 1.3, 0), inner = grp(roll, 0, -1.3, 0), lifted = grp(inner);
  const legs = [-1, 1].map(sd => {
    const hip = grp(lifted, sd * .19 * larg, 1.3, 0); peca(hip, capsula(.14 * larg, .42), cfg.calca || cfg.saia || '#33304a', 0, -.3, 0);
    const knee = grp(hip, 0, -.62, 0); peca(knee, capsula(.12 * larg, .4), cfg.calca || cfg.saia || '#33304a', 0, -.26, 0);
    peca(knee, caixa(.26 * larg, .2, .44, .08), couro, 0, -.6, .08);
    return { hip, knee };
  });
  const upper = grp(lifted, 0, 1.32, 0);
  peca(upper, cil(.34 * larg, .29 * larg, .82, 14), cfg.top, 0, .45, 0, .035).scale.z = .72;
  peca(upper, esf(.34 * larg, 16, 10), cfg.top, 0, .84, 0, .03).scale.set(1, .55, .72);
  peca(upper, cil(.31 * larg, .31 * larg, .13, 16), cfg.faixa, 0, .08, 0, .025).scale.z = .76;
  peca(upper, caixa(.16, .5, .04, .02), cfg.faixa, 0, .55, .25 * larg * .9, 0);
  if (cfg.saia) peca(upper, cil(.33 * larg, .56 * larg, 1.05, 16), cfg.saia, 0, -.45, 0, .03).scale.z = .8;
  else peca(upper, cil(.31 * larg, .42 * larg, .45, 14), cfg.top, 0, -.14, 0, .028).scale.z = .76;
  let capa = null;
  if (cfg.capa) { capa = grp(upper, 0, .86, -.27); peca(capa, cil(.34 * larg, .7 * larg, 1.9, 16), cfg.capa, 0, -.93, -.04, .025).scale.z = .25; }
  const arms = [-1, 1].map(sd => {
    const sh = grp(upper, sd * .44 * larg, .76, 0); sh.rotation.order = 'XZY';
    if (cfg.ombro) peca(sh, esf(.19 * larg, 14, 10), '#8a8aa0', sd * .02, .02, 0, .025).scale.y = .7;
    peca(sh, capsula(.105 * larg, .34), cfg.top, 0, -.25, 0);
    const el = grp(sh, 0, -.5, 0); peca(el, capsula(.088 * larg, .32), pele, 0, -.22, 0); peca(el, cil(.108 * larg, .1 * larg, .16, 10), couro, 0, -.34, 0, .018);
    const hand = peca(el, esf(.11 * larg, 14, 10), pele, 0, -.5, 0, .018);
    return { sh, el, hand, sd };
  });
  const neck = grp(upper, 0, .98, 0), head = grp(neck, 0, .34, 0);
  peca(neck, cil(.11, .12, .2, 10), pele, 0, .06, 0, 0);
  peca(head, esf(.31, 24, 18), pele, 0, 0, 0, .028).scale.set(.96, 1.06, .96);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const ft = new THREE.CanvasTexture(cv); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.SphereGeometry(.314, 32, 24, Math.PI / 2 - .95, 1.9, Math.PI / 2 - .9, 1.8), new THREE.MeshBasicMaterial({ map: ft, transparent: true, toneMapped: false, depthWrite: false }));
  face.scale.set(.96, 1.06, .96); face.renderOrder = 2; head.add(face);
  if (cfg.cabelo) {
    peca(head, new THREE.SphereGeometry(.335, 24, 16, 0, Math.PI * 2, 0, 1.05), cfg.cabelo, 0, .02, -.02, .022).rotation.x = -.25;
    peca(head, new THREE.SphereGeometry(.33, 20, 14, Math.PI, Math.PI, .6, 1.7), cfg.cabelo, 0, 0, -.025, 0);
    if (cfg.penteado === 'longo') { peca(head, caixa(.6, .72, .2, .12), cfg.cabelo, 0, -.3, -.24); for (const sd of [-1, 1]) peca(head, capsula(.09, .4), cfg.cabelo, sd * .3, -.2, -.02); }
    if (cfg.penteado === 'coque') peca(head, esf(.15), cfg.cabelo, 0, .38, -.08);
  }
  if (cfg.barba) {
    const cor = cfg.cabelo || '#4a3020', l = cfg.barba === 'longa';
    peca(head, esf(.2, 16, 12), cor, 0, l ? -.3 : -.25, .17, .02).scale.set(1.15, l ? 1.35 : .7, .65);
    if (l) peca(head, cone(.15, .5, 10), cor, 0, -.66, .2, .02).rotation.x = Math.PI;
    for (const sd of [-1, 1]) peca(head, capsula(.035, .14), cor, sd * .09, -.12, .3, .01).rotation.z = sd * 1.15;
  }
  if (cfg.mascara) peca(head, cil(.322, .28, .24, 24), '#1c1a22', 0, -.17, 0, .015);
  switch (cfg.chapeu) {
    case 'coroa': peca(head, cil(.25, .24, .18, 16), '#ffc83a', 0, .34, 0, .025); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; peca(head, cone(.065, .18, 6), '#ffc83a', Math.cos(a) * .22, .5, Math.sin(a) * .22, .015); } peca(head, esf(.055), '#e8443c', 0, .35, .25, 0); break;
    case 'elmo': peca(head, new THREE.SphereGeometry(.36, 24, 14, 0, Math.PI * 2, 0, 1.3), '#8a8aa0', 0, .04, -.02, .028).rotation.x = -.14; peca(head, aro(.345, .04), '#e8b23c', 0, .14, -.02, .015).rotation.x = Math.PI / 2 - .14; peca(head, cone(.08, .34, 8), '#c4342e', 0, .52, -.06, .018); break;
    case 'palha': peca(head, cone(.62, .34, 24), '#e8c070', 0, .33, 0, .03); break;
    case 'pena': peca(head, cone(.34, .34, 16), '#2f6a40', 0, .36, 0, .025); peca(head, cone(.06, .5, 6), '#c4342e', .24, .55, 0, .015).rotation.z = -.5; break;
  }
  const b = { root, turn, roll, inner, lifted, upper, neck, head, legs, arms, capa, waist: 1.32, mid: 1.3, alto: 2.95, esc: cfg.esc || 1, faceKey: '' };
  const desenhar = rosto(pele, cfg);
  b.cara = (humor, falando, piscando) => { const k = [humor, falando, piscando].join(); if (k === b.faceKey) return; b.faceKey = k; desenhar(humor, falando, piscando)(cv.getContext('2d'), 256); ft.needsUpdate = true; };
  if (cfg.arma && cfg.arma !== 'nenhuma') { const a = arma(cfg.arma); arms[1].hand.add(a); a.rotation.x = .35; b.arma = a; }
  return b;
}

/* ---------- fardos do herói ---------- */
export const FARDOS = ['pedra', 'balde', 'sino', 'correntes', 'pesos', 'venda', 'capa', 'coroa', 'chapeu', 'cachecol', 'bau', 'vela'];
export function vestir(b, nome) {
  const R = .44, pos = [];
  const add = (pai, ...g) => { for (const x of g) { pai.add(x); pos.push(x); } };
  const no = () => grp(null);
  switch (nome) {
    case 'pedra': { const g = no(), m = peca(g, new THREE.DodecahedronGeometry(.62, 1), '#a89088', 0, 0, 0, .04); m.scale.set(1.05, 1, .85); g.position.set(0, .62, -.72); peca(g, aro(.34, .035), '#7a5030', 0, -.12, .5, .012).scale.set(1, 1.25, 1); add(b.upper, g); break; }
    case 'balde': { const g = no(), m = grp(g); m.scale.setScalar(.68); peca(m, cil(.5, .42, .62, 24), '#9aa0b8', 0, 0, 0, .035); peca(m, aro(.5, .035), '#6a708a', 0, -.3, 0, .012).rotation.x = Math.PI / 2; peca(m, aro(.44, .035), '#6a708a', 0, .3, 0, .012).rotation.x = Math.PI / 2; peca(m, new THREE.CircleGeometry(.45, 24), '#2f8fe8', 0, .28, 0, 0).rotation.x = -Math.PI / 2; g.position.set(0, .58, 0); g.rotation.z = .06; add(b.head, g); break; }
    case 'sino': { const g = no(); peca(g, cil(.14, .3, .42, 20), '#ffc83a', 0, -.1, 0, .028); peca(g, esf(.14), '#ffc83a', 0, .11, 0); peca(g, esf(.08), '#8a5a20', 0, -.34, 0); peca(g, aro(.3, .03), '#c4342e', 0, .38, -.24, .01).rotation.x = Math.PI / 2 - .3; g.position.set(0, .42, .36); add(b.upper, g); break; }
    case 'venda': { const g = no(); peca(g, cil(R * 1.04, R * 1.04, .19, 36), '#c4342e', 0, .03, 0, .018); for (const sd of [-1, 1]) peca(g, caixa(.1, .46, .03, .01), '#c4342e', .1 * sd + .1, -.16, -R - .08).rotation.z = sd * .3; add(b.head, g); break; }
    case 'correntes': for (const a of b.arms) { const g = no(); for (let i = 0; i < 7; i++) { const e = peca(g, aro(.07, .022), '#8a8aa0', a.sd * i * .02, -i * .11, 0, .008); e.rotation.y = i % 2 ? Math.PI / 2 : 0; } g.position.set(0, -.34, 0); add(a.el, g); } break;
    case 'pesos': for (const a of b.arms) { const g = no(); peca(g, aro(.11, .06), '#4a4a60', 0, 0, 0, .014).rotation.x = Math.PI / 2; g.position.set(0, -.2, 0); add(a.el, g); } for (const l of b.legs) { const g = no(); peca(g, aro(.11, .065), '#4a4a60', 0, 0, 0, .014).rotation.x = Math.PI / 2; g.position.set(0, -.19, 0); add(l.knee, g); } break;
    case 'capa': { const g = no(); peca(g, cil(.24, .55, 1.15, 20), '#c4342e', 0, -.55, -.04, .022).scale.z = .25; g.position.set(0, .66, -.27); add(b.upper, g); b.capaHeroi = g; break; }
    case 'coroa': { const g = no(); peca(g, cil(.2, .19, .16, 14), '#ffc83a', 0, 0, 0, .022); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; peca(g, cone(.055, .16, 6), '#ffc83a', Math.cos(a) * .17, .15, Math.sin(a) * .17, .014); } g.position.set(.2, R * .95, 0); g.rotation.z = -.3; add(b.head, g); break; }
    case 'chapeu': { const g = no(); peca(g, cone(.82, .4, 28), '#e8c070', 0, 0, 0, .032); g.position.set(0, R * .92, 0); add(b.head, g); break; }
    case 'cachecol': { const g = no(); peca(g, aro(.22, .085), '#c4342e', 0, 0, 0, .018).rotation.x = Math.PI / 2; peca(g, caixa(.16, .55, .08, .04), '#c4342e', .16, -.26, .2).rotation.z = .2; g.position.set(0, .66, 0); add(b.upper, g); break; }
    case 'bau': { const g = objeto('bau'); g.scale.setScalar(.62); g.position.set(0, .12, .62); add(b.upper, g); break; }
    case 'vela': { const g = objeto('vela'); g.position.set(.02, -.25, .1); add(b.arms[1].hand, g); break; }
  }
  return pos;
}

/* ---------- objetos ---------- */
function placa(texto) {
  return tela(512, 256, x => { x.fillStyle = '#f2dcae'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#6a4428'; x.lineWidth = 22; x.strokeRect(11, 11, 490, 234); x.fillStyle = INK; let s = 110; x.font = `900 ${s}px "Arial Black",Impact,sans-serif`; while (x.measureText(texto).width > 440 && s > 30) x.font = `900 ${s -= 6}px "Arial Black",Impact,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, 136); });
}
export const OBJETOS = ['pedra', 'bloco', 'caixa', 'barril', 'balde', 'mesa', 'cama', 'porta', 'bau', 'moedas', 'livro', 'pergaminho', 'vela', 'tocha', 'fogueira', 'placa', 'lapide', 'sino', 'portao', 'escada', 'jaula', 'bigorna', 'tigela', 'boneco', 'arvore', 'torre', 'bandeira', 'muro', 'espada', 'lanca', 'martelo', 'escudo', 'cajado', 'flecha', 'adaga', 'bola', 'agua'];
export function objeto(tipo, o = {}) {
  const g = grp(null), txt = String(o.texto || '').slice(0, 16);
  switch (tipo) {
    case 'pedra': peca(g, new THREE.DodecahedronGeometry(.8, 1), '#a89088', 0, .7, 0, .045); break;
    case 'bloco': { peca(g, caixa(1.5, 1.5, 1.5, .14), '#c8a898', 0, .75, 0, .045); if (txt) peca(g, new THREE.PlaneGeometry(1.2, .6), liso('#fff', { map: placa(txt) }), 0, .8, .762, 0); break; }
    case 'caixa': peca(g, caixa(1, 1, 1, .08), '#a86a3a', 0, .5, 0, .035); for (const y of [.12, .88]) peca(g, caixa(1.04, .14, 1.04, .03), '#6a3c22', 0, y, 0, .015); break;
    case 'barril': peca(g, cil(.45, .45, 1.15, 18), '#a86a3a', 0, .58, 0, .035); for (const y of [.25, .9]) peca(g, cil(.48, .48, .12, 18), '#6a6a80', 0, y, 0, .015); break;
    case 'balde': peca(g, cil(.4, .3, .6, 18), '#9aa0b8', 0, .3, 0, .03); peca(g, aro(.4, .025, Math.PI), '#6a708a', 0, .58, 0, .01); break;
    case 'mesa': peca(g, caixa(2.2, .16, 1.1), '#a86a3a', 0, 1, 0, .03); for (const x of [-.95, .95]) for (const z of [-.4, .4]) peca(g, caixa(.14, .95, .14, .03), '#6a3c22', x, .48, z); break;
    case 'cama': peca(g, caixa(1.6, .4, 2.4), '#6a3c22', 0, .25, 0, .03); peca(g, caixa(1.5, .3, 2.2), '#8a5fd0', 0, .55, .05); peca(g, caixa(1.1, .24, .5), '#f4f4f4', 0, .76, -.75); peca(g, caixa(1.7, 1.2, .2), '#6a3c22', 0, .7, -1.2, .03); break;
    case 'porta': peca(g, caixa(1.6, 3, .2), '#a86a3a', 0, 1.5, 0, .04); for (const y of [.7, 2.3]) peca(g, caixa(1.62, .2, .22, .03), '#6a6a80', 0, y, 0, .015); peca(g, esf(.11), '#ffc83a', .5, 1.45, .16); break;
    case 'bau': { peca(g, caixa(1.3, .7, .85), '#a86a3a', 0, .35, 0, .035); const t = grp(g, 0, .7, -.42); const m = peca(t, cil(.42, .42, 1.3, 16), '#c07a3a', 0, .02, .42, .03); m.rotation.z = Math.PI / 2; m.scale.x = .55; if (o.aberto) { t.rotation.x = -1.7; peca(g, esf(.45, 14, 10), liso('#ffd25a'), 0, .66, 0, 0).scale.set(1.2, .35, .8); } for (const x of [-.45, .45]) peca(g, caixa(.14, .74, .9, .03), '#ffc83a', x, .36, 0, .012); peca(g, caixa(.22, .28, .08, .03), '#ffc83a', 0, .6, .44); break; }
    case 'moedas': for (let i = 0; i < 34; i++) { const a = i * 2.4, q = Math.sqrt(i) * .14; const m = peca(g, cil(.16, .16, .06, 12), '#ffc83a', Math.cos(a) * q, .05 + Math.max(0, .5 - q) * .8 * ((i % 3) / 2), Math.sin(a) * q * .7, .012); m.rotation.x = (i % 5 - 2) * .2; } break;
    case 'livro': peca(g, caixa(.8, .2, .6), '#8a5fd0', 0, .12, 0, .025); peca(g, caixa(.74, .12, .6, .02), '#f4ecd8', .02, .12, .03, 0); break;
    case 'pergaminho': peca(g, caixa(.9, .03, .7, .01), '#f2dcae', 0, .05, 0, .012); for (const x of [-.48, .48]) peca(g, cil(.09, .09, .8, 10), '#c8a070', x, .09, 0).rotation.x = Math.PI / 2; break;
    case 'vela': peca(g, cil(.2, .22, .07, 14), '#ffc83a', 0, .04, 0); peca(g, cil(.09, .09, .46, 10), '#f4ecd8', 0, .3, 0, .018); peca(g, cone(.07, .2, 8), liso('#ffb02a'), 0, .64, 0, .012); break;
    case 'tocha': { const a = arma('tocha'); a.position.y = .35; g.add(a); peca(g, cil(.2, .24, .1, 10), '#4a4a60', 0, .05, 0); break; }
    case 'fogueira': for (let i = 0; i < 4; i++) { const l = peca(g, cil(.11, .11, 1.1, 8), '#6a3c22', 0, .14, 0); l.rotation.set(0, i * .8, Math.PI / 2); } peca(g, cone(.42, 1.05, 9), liso('#ff6a1a'), 0, .66, 0, .025); peca(g, cone(.25, .7, 8), liso('#ffd23a'), 0, .5, .2, 0); break;
    case 'placa': peca(g, cil(.08, .09, 1.6, 8), '#6a3c22', 0, .8, 0); peca(g, caixa(1.7, .9, .12), '#c8a070', 0, 1.9, 0, .03); peca(g, new THREE.PlaneGeometry(1.55, .76), liso('#fff', { map: placa(txt || 'PARE') }), 0, 1.9, .07, 0); break;
    case 'lapide': peca(g, caixa(1.1, 1.3, .3, .1), '#a8a4b8', 0, .65, 0, .035); { const t = peca(g, cil(.55, .55, .3, 20), '#a8a4b8', 0, 1.3, 0, .03); t.rotation.x = Math.PI / 2; } if (txt) peca(g, new THREE.PlaneGeometry(.9, .45), liso('#fff', { map: placa(txt) }), 0, 1, .16, 0); break;
    case 'sino': for (const x of [-1, 1]) peca(g, cil(.11, .11, 2.8, 8), '#6a3c22', x, 1.4, 0); peca(g, caixa(2.5, .2, .2), '#6a3c22', 0, 2.85, 0); peca(g, cil(.35, .68, .9, 22), '#ffc83a', 0, 2, 0, .035); peca(g, esf(.35), '#ffc83a', 0, 2.45, 0, .03); peca(g, esf(.16), '#8a5a20', 0, 1.48, 0); break;
    case 'portao': for (const x of [-1.8, 1.8]) peca(g, cil(.2, .24, 3.6, 10), '#c4342e', x, 1.8, 0, .035); peca(g, caixa(5, .36, .42), '#2a2030', 0, 3.75, 0, .035); peca(g, caixa(4.2, .22, .3), '#c4342e', 0, 3.1, 0, .025); break;
    case 'escada': for (const x of [-.4, .4]) peca(g, caixa(.12, 4, .12, .03), '#a86a3a', x, 2, 0); for (let i = 0; i < 9; i++) peca(g, caixa(.8, .09, .1, .03), '#a86a3a', 0, .35 + i * .42, 0, .015); break;
    case 'jaula': for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; peca(g, cil(.05, .05, 3.2, 8), '#6a6a80', Math.cos(a) * 1.1, 1.6, Math.sin(a) * 1.1, .018); } for (const y of [.05, 3.2]) peca(g, aro(1.1, .08), '#4a4a60', 0, y, 0, .018).rotation.x = Math.PI / 2; break;
    case 'bigorna': peca(g, caixa(.7, .7, .7), '#6a3c22', 0, .35, 0); peca(g, caixa(1.2, .36, .5), '#6a6a80', 0, .95, 0, .035); peca(g, cone(.17, .6, 10), '#6a6a80', .86, .98, 0).rotation.z = -Math.PI / 2; break;
    case 'tigela': peca(g, new THREE.SphereGeometry(.34, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#8a5fd0', 0, .34, 0, .025); peca(g, esf(.28, 14, 10), '#f4ecd8', 0, .33, 0, 0).scale.y = .45; break;
    case 'boneco': peca(g, cil(.1, .1, 2.4, 8), '#6a3c22', 0, 1.2, 0); peca(g, capsula(.34, .5), '#e8c070', 0, 1.7, 0, .03); peca(g, caixa(1.7, .16, .16, .05), '#6a3c22', 0, 1.95, 0); peca(g, esf(.28), '#e8c070', 0, 2.55, 0); peca(g, aro(.34, .05), '#c4342e', 0, 1.6, 0, .012).rotation.x = Math.PI / 2; break;
    case 'arvore': peca(g, cil(.22, .36, 2.4, 9), '#6b3f36', 0, 1.2, 0, .035); for (const [x, y, z, s] of [[0, 2.9, 0, 1], [-.75, 2.55, .2, .7], [.75, 2.6, -.1, .72], [.1, 3.55, 0, .66]]) peca(g, esf(s, 16, 12), '#ffa8c8', x, y, z, .04); break;
    case 'torre': peca(g, cil(.85, 1.05, 4.6, 12), '#c8a898', 0, 2.3, 0, .045); peca(g, cil(1.15, 1.15, .35, 12), '#a88878', 0, 4.75, 0); peca(g, cone(1.25, 1.5, 12), '#8a5fd0', 0, 5.65, 0, .045); peca(g, caixa(.4, .6, .1), liso('#ffd27a'), 0, 3.6, .9, .02); break;
    case 'bandeira': peca(g, cil(.06, .07, 3.6, 8), '#6a3c22', 0, 1.8, 0); peca(g, caixa(1.3, .85, .05, .02), hex(o.cor, '#8a5fd0'), .7, 3.1, 0, .025); peca(g, esf(.12), '#ffc83a', 0, 3.68, 0); break;
    case 'muro': for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) peca(g, caixa(.92, .48, .6, .06), (x + y) % 3 ? '#c8a088' : '#b48a78', (x - 2) * .95 + (y % 2) * .45 - .2, .25 + y * .5, 0, .02); break;
    case 'agua': peca(g, cil(1, 1.12, .28, 40), toon('#2f8fe8', { transparent: true, opacity: .82 }), 0, .12, 0, 0); for (const [r, y] of [[.55, .3], [.82, .34], [1, .28]]) peca(g, aro(r, .035), liso('#cfeaff'), 0, y, 0, 0).rotation.x = Math.PI / 2; break;
    case 'bola': peca(g, esf(.55), hex(o.cor, '#e8443c'), 0, .55, 0, .035); break;
    default: { const a = arma(tipo); if (a.children.length) { a.position.y = .4; g.add(a); } else peca(g, caixa(1, 1, 1), hex(o.cor, '#c8a898'), 0, .5, 0, .035); }
  }
  return g;
}
