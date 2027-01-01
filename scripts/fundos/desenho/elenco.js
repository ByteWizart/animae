// Elenco do modo "Desenho 3D": roupas, chapéus, poses e rostos, desenhados com a biblioteca toon.ts (MIT).
import { Pen, bodyFront, INK } from './toon.ts';

const C = {
  pele: ['#ffe2c2', '#f5c9a0', '#d9a57c', '#a86f4c'],
  ouro: '#f4c542', ferro: '#aab2bd', ferroEsc: '#6f7884', couro: '#7a4b2a', branco: '#f4f3ee', preto: '#2b2733', vermelho: '#c8362f',
};
const elipse = (cx, cy, rx, ry, n = 40, a0 = 0, a1 = 360) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

/* ---------- acessórios (m = medidas do corpo que a biblioteca passa) ---------- */
const chapeus = {
  coroa(p, m) {
    const y = m.hc - m.H.b + 14, w = 66;
    p.poly([[300 - w, y + 6], [300 - w - 8, y - 62], [300 - w / 2, y - 30], [300, y - 82], [300 + w / 2, y - 30], [300 + w + 8, y - 62], [300 + w, y + 6]], C.ouro, 9);
    p.band([[300 - w + 4, y - 10], [300 + w - 4, y - 10]], '#e0a91f', 14, 3);
    for (const [x, r, c] of [[300, 11, '#d8344a'], [300 - 40, 8, '#3f8fe0'], [340, 8, '#3f8fe0']]) p.ell(x, y - 10, r, r, c, 4);
    for (const [x, yy] of [[300 - w - 8, y - 62], [300, y - 82], [300 + w + 8, y - 62]]) p.ell(x, yy, 9, 9, C.ouro, 5);
  },
  romano(p, m) {
    const y = m.hc - 62, a = m.H.a + 6, topo = m.hc - m.H.b - 14;
    p.poly(elipse(300, y - 6, a * 0.9, y - topo + 4, 40, 180, 360), C.ferro, 10);
    p.poly([[300 - a * 0.95, y - 8], [300 + a * 0.95, y - 8], [300 + a * 0.9, y + 8], [300 - a * 0.9, y + 8]], C.ouro, 7);
    for (const s of [-1, 1]) p.poly([[300 + s * a * 0.96, y], [300 + s * a * 0.74, y + 6], [300 + s * a * 0.78, y + 118], [300 + s * a * 0.98, y + 70]], C.ferro, 8);
    const crista = elipse(300, topo + 14, 98, 68, 30, 195, 345);
    p.poly([...crista, [382, topo + 10], [218, topo + 10]], C.vermelho, 9);
    for (let i = -3; i <= 3; i++) p.stroke([[300 + i * 18, topo - 4], [300 + i * 25, topo - 46 + Math.abs(i) * 7]], 4);
  },
  cavaleiro(p, m) {
    const y = m.hc - 60, a = m.H.a + 8, topo = m.hc - m.H.b - 30;
    p.poly(elipse(300, y, a * 0.95, y - topo, 40, 180, 360), C.ferro, 11);
    p.band([[300 - a, y], [300 + a, y]], C.ferroEsc, 20, 5);
    p.band([[300, topo + 6], [300, y - 4]], C.ferroEsc, 12, 3);
    p.poly([[300, topo], [330, topo - 46], [372, topo - 38], [336, topo - 14]], C.vermelho, 7);
  },
  palha(p, m) {
    const y = m.hc - m.H.b + 50;
    p.poly(elipse(300, y, 176, 30), '#e8c46a', 9);
    p.poly(elipse(300, y - 6, 92, 72, 36, 180, 360), '#f0d17e', 9);
    p.band([[300 - 90, y - 16], [300 + 90, y - 16]], C.couro, 16, 3);
  },
  pirata(p, m) {
    const y = m.hc - m.H.b + 48;
    p.poly([[300 - 158, y - 8], [300 - 90, y - 76], [300 - 40, y - 112], [300 + 40, y - 112], [300 + 90, y - 76], [300 + 158, y - 8], [300, y + 10]], C.preto, 9);
    p.ell(300, y - 58, 20, 18, C.branco, 4); p.dot(292, y - 60, 5); p.dot(308, y - 60, 5);
    for (const s of [-1, 1]) p.band([[300 - s * 26, y - 40], [300 + s * 26, y - 24]], C.branco, 7, 2, 'round');
  },
  marinheiro(p, m) {
    const y = m.hc - m.H.b + 44;
    p.poly(elipse(300, y - 14, 96, 58, 36, 180, 360), C.branco, 9);
    p.band([[300 - 100, y - 10], [300 + 100, y - 10]], '#2d4f8a', 22, 5);
    p.ell(300, y - 40, 11, 11, C.ouro, 4);
  },
  obra(p, m) {
    const y = m.hc - m.H.b + 56;
    p.poly(elipse(300, y, 112, 92, 36, 180, 360), '#ffc21f', 10);
    p.band([[300 - 128, y], [300 + 128, y]], '#e9a500', 18, 5, 'round');
    p.band([[300, y - 90], [300, y - 12]], '#e9a500', 22, 3);
  },
  cozinheiro(p, m) {
    const y = m.hc - m.H.b + 40;
    for (const [dx, dy, r] of [[-52, -80, 46], [52, -80, 46], [0, -106, 56]]) p.ell(300 + dx, y + dy, r, r, C.branco, 8);
    p.poly([[300 - 74, y - 80], [300 + 74, y - 80], [300 + 70, y + 2], [300 - 70, y + 2]], C.branco, 8);
  },
  farao(p, m) {
    const topo = m.hc - m.H.b - 26, y = m.hc - 56, a = m.H.a + 4;
    p.poly([[300 - a, y], ...elipse(300, y, a, y - topo, 30, 180, 360), [300 + a, y]], C.ouro, 10);
    for (const s of [-1, 1]) p.poly([[300 + s * (a - 8), y - 6], [300 + s * (a + 34), y + 150], [300 + s * (a - 26), y + 150], [300 + s * (a - 30), y + 8]], C.ouro, 8);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.band([[300 + s * (a - 26), y + 30 + i * 30], [300 + s * (a + 8 + i * 6), y + 30 + i * 30]], '#2b56a8', 10, 0);
    p.band([[300 - a + 8, y], [300 + a - 8, y]], '#2b56a8', 14, 3);
    p.ell(300, y - 26, 10, 22, C.ouro, 5);
  },
  capuz(p, m, cor) {
    const hc = m.hc, a = m.H.a, b = m.H.b;
    p.poly([...elipse(300, hc - 6, a + 30, b + 30, 40, 150, 390), ...elipse(300, hc - 2, a - 2, b - 2, 40, 390, 150)], cor, 9);
  },
};

function barba(p, m, cor, longa) {
  const hc = m.hc, a = m.H.a, fundo = hc + m.H.b + (longa ? 130 : 46);
  const pts = [[300 - a + 8, hc + 24], [300 - a + 18, hc + 74], [300 - 62, fundo - 40], [300 - 26, fundo - 4], [300, fundo + 6], [300 + 26, fundo - 4], [300 + 62, fundo - 40], [300 + a - 18, hc + 74], [300 + a - 8, hc + 24],
    [300 + 56, hc + 64], [300 + 30, hc + 72], [300, hc + 76], [300 - 30, hc + 72], [300 - 56, hc + 64]];
  p.poly(pts, cor, 9);
  for (const dx of [-30, 0, 30]) p.stroke([[300 + dx, hc + 92], [300 + dx * 0.8, fundo - 30]], 3);
}
function oculos(p, m, cor = INK) {
  for (const s of [-1, 1]) p.ell(300 + s * 33, m.hc + 1, 29, 29, 'rgba(190,230,255,.22)', 8);
  p.stroke([[292, m.hc - 3], [308, m.hc - 3]], 8, cor);
  for (const s of [-1, 1]) p.stroke([[300 + s * 62, m.hc - 4], [300 + s * (m.H.a - 4), m.hc - 14]], 8, cor);
}
function capa(p, m, cor) {
  p.poly([[300 - m.T.a * 0.9, m.chin + 10], [300 + m.T.a * 0.9, m.chin + 10], [300 + m.T.a * 1.75, 930], [300 + 40, 950], [300 - 40, 940], [300 - m.T.a * 1.75, 930]], cor, 10);
}
function cabeloLongo(p, m, cor) { p.poly(elipse(300, m.hc + 46, m.H.a + 34, m.H.b + 76), cor, 10); }
function franjaCurioso(p, m, cor) {
  const topo = m.hc - m.H.b;
  const q = (a, k, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, v = 1 - t; return [v * v * a[0] + 2 * v * t * k[0] + t * t * b[0], v * v * a[1] + 2 * v * t * k[1] + t * t * b[1]]; });
  const interrog = [...q([300 + 6, topo + 6], [296, topo - 52], [336, topo - 74]), ...q([336, topo - 74], [398, topo - 116], [356, topo - 160]), ...q([356, topo - 160], [296, topo - 188], [268, topo - 128])];
  p.stroke(interrog, 56); p.stroke(interrog, 36, cor);
}

/* ---------- personagens ---------- */
const R = (jacket, pants, boots, o = {}) => ({ jacket, pants, boots, ...o });
export const PAPEIS = {
  curioso: { o: R('#6c3ff5', '#2b2460', '#f4f1ea', { hat: 'hair', hair: '#ff8a1f', skin: '#ffd9b3' }), seed: 3, capuzAtras: '#4c25c4', franja: '#ff8a1f', oculos: true, selo: true },
  rei: { o: R('#a8243b', '#4a2a5e', '#3a2418', { build: 'stout', sash: C.ouro, buttons: C.ouro, moustache: '#6b4428' }), seed: 11, chapeu: 'coroa', capa: '#7a1530', barba: '#6b4428' },
  rainha: { o: R('#7d3fb0', '#4a2a5e', '#c9a13b', { dress: '#7d3fb0', hat: 'hair', hair: '#5a2f1c' }), seed: 12, chapeu: 'coroa', longo: '#5a2f1c' },
  soldado: { o: R('#8e2a2a', '#7a1f1f', '#6b4428', { belt: C.couro }), seed: 5, chapeu: 'romano', armadura: true },
  cavaleiro: { o: R('#8b95a3', '#5c6470', '#454b55', { belt: C.couro }), seed: 6, chapeu: 'cavaleiro', armadura: true },
  cientista: { o: R('#eef0f3', '#3b3f52', '#3a2b24', { hat: 'hair', hair: '#b9bcc4', buttons: '#8a909c' }), seed: 14, oculos: true },
  inventor: { o: R('#3f7fb5', '#4a4038', '#3a2b24', { hat: 'hair', hair: '#7a3b1f' }), seed: 15, oculos: true, avental: '#8a5a34' },
  homem: { o: R('#2f7a6a', '#3b3f52', '#4a3426', { hat: 'hair', hair: '#4a2f1f' }), seed: 7 },
  mulher: { o: R('#d0587a', '#3b3f52', '#4a3426', { dress: '#d0587a', hat: 'hair', hair: '#3b2216' }), seed: 8, longo: '#3b2216' },
  menino: { o: R('#f08a2c', '#3b5b9a', '#f4f1ea', { build: 'kid', hat: 'hair', hair: '#6b3a1e' }), seed: 9 },
  menina: { o: R('#e8609a', '#3b5b9a', '#f4f1ea', { build: 'kid', dress: '#f07fb0', hat: 'hair', hair: '#8a4a22' }), seed: 10, longo: '#8a4a22' },
  velho: { o: R('#6d7a4a', '#4a4238', '#3a2b24', { moustache: '#e8e6e0' }), seed: 16, barba: '#efede6', careca: '#e8e6e0' },
  sabio: { o: R('#2e5f8a', '#24466a', '#3a2b24', { dress: '#2e5f8a', moustache: '#e8e6e0', sash: C.ouro }), seed: 17, barba: '#efede6', barbaLonga: true, capuz: '#24466a' },
  comerciante: { o: R('#5d7a3a', '#4a4038', '#3a2b24', { build: 'stout', moustache: '#2f2018', hat: 'hair', hair: '#2f2018' }), seed: 18, avental: '#e7dcc4' },
  marinheiro: { o: R('#f4f3ee', '#2d4f8a', '#2b2733'), seed: 19, chapeu: 'marinheiro', listras: '#2d4f8a' },
  pirata: { o: R('#efe6d2', '#3a2f3a', '#2b2733', { moustache: '#1f1410', sash: C.vermelho }), seed: 20, chapeu: 'pirata', tapaolho: true, listras: C.vermelho },
  fazendeiro: { o: R('#c8362f', '#3b5b9a', '#6b4428', {}), seed: 21, chapeu: 'palha', jardineira: '#3b5b9a' },
  medico: { o: R('#f4f5f7', '#5a8fa8', '#2b2733', { hat: 'hair', hair: '#3b2a20' }), seed: 22, esteto: true },
  juiz: { o: R('#2b2733', '#2b2733', '#1d1b22', { dress: '#2b2733' }), seed: 23, peruca: true },
  ladrao: { o: R('#3a3d47', '#2b2733', '#1d1b22', {}), seed: 24, mascara: true, listras: '#8a8f9c', capuz: '#24262d' },
  rico: { o: R('#2f2a45', '#24202f', '#141118', { build: 'stout', hat: 'tophat', moustache: '#2f2018', buttons: C.ouro }), seed: 25 },
  operario: { o: R('#ff7a1a', '#3b3f52', '#4a3426', {}), seed: 26, chapeu: 'obra', listras: '#ffe45a' },
  cozinheiro: { o: R('#f4f3ee', '#3b3f52', '#2b2733', { build: 'stout', moustache: '#4a2f1f', buttons: '#8a909c' }), seed: 27, chapeu: 'cozinheiro' },
  farao: { o: R('#f0ead8', '#e4dcc4', '#c9a13b', { dress: '#f0ead8', sash: C.ouro, skin: C.pele[2] }), seed: 28, chapeu: 'farao' },
  povo: { o: R('#7b5ac9', '#3b3f52', '#4a3426', { hat: 'hair', hair: '#2f2018' }), seed: 29 },
};
export const NOMES = Object.keys(PAPEIS);
export const ROSTOS = { normal: 'neutral', sorrindo: 'smile', feliz: 'grin', rindo: 'laugh', bravo: 'stern', triste: 'sad', chocado: 'shock', nervoso: 'nervous', aliviado: 'relief', tonto: 'dazed', dor: 'pained', assobiando: 'whistle', dormindo: 'neutral' };
export const POSES = ['parado', 'acenar', 'apontar', 'comemorar', 'pensar', 'mostrar', 'ombros', 'cruzar', 'cintura', 'rosto', 'alcancar', 'sentado', 'caindo'];

function bracos(pose, lado) {
  return m => {
    const { sh, HH, chin, tcx, T, u } = m;
    const solto = s => { const S = sh(s), ex = tcx + s * (1.12 * T.a + 4 * u); return { pts: [S, [ex, S[1] + 0.48 * HH], [ex + s * 3 * u, chin + 1.04 * HH]], front: false }; };
    const um = (s, cot, mao, front = false) => ({ pts: [sh(s), cot(sh(s)), mao(sh(s))], front });
    const dois = (cot, mao, front) => [-1, 1].map(s => um(s, S => cot(S, s), S => mao(S, s), front));
    if (pose === 'apontar' || pose === 'alcancar') {
      const dy = pose === 'alcancar' ? 80 : -26;
      return [solto(-lado), um(lado, S => [S[0] + lado * 66, S[1] + dy * 0.4], S => [S[0] + lado * 132, S[1] + dy])];
    }
    if (pose === 'comemorar') return dois((S, s) => [S[0] + s * 74, S[1] - 20], (S, s) => [S[0] + s * 84, S[1] - 190]);
    if (pose === 'pensar') return [solto(-lado), um(lado, S => [S[0] + lado * 62, S[1] + 108], () => [300 + lado * 26, chin + 8], true)];
    if (pose === 'mostrar') return dois((S, s) => [S[0] + s * 48, S[1] + 104], (S, s) => [300 + s * 70, S[1] + 92], true);
    if (pose === 'ombros') return dois((S, s) => [S[0] + s * 52, S[1] + 96], (S, s) => [S[0] + s * 112, S[1] + 36]);
    if (pose === 'cruzar') return dois((S, s) => [S[0] + s * 34, S[1] + 128], (S, s) => [300 - s * 50, S[1] + 88 + s * 16], true);
    if (pose === 'cintura') return dois((S, s) => [S[0] + s * 92, S[1] + 82], (S, s) => [S[0] + s * 6, S[1] + 172]);
    if (pose === 'rosto') return dois((S, s) => [S[0] + s * 92, S[1] + 42], (S, s) => [300 + s * 112, chin - 42], true);
    return undefined;
  };
}

/* desenha o personagem num canvas 600x1000 (pés em y = 975), ampliado por "escala" */
export function desenhar(g, escala, papel, est) {
  const P = PAPEIS[papel] || PAPEIS.povo;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 600 * escala, 1000 * escala);
  g.setTransform(escala, 0, 0, escala, 0, 0);
  const p = new Pen(g);
  const o = { ...P.o };
  const lado = est.lado || 1, pose = est.pose || 'parado';
  const andando = est.andando;
  bodyFront(p, o, {
    seed: P.seed, expr: ROSTOS[est.rosto] || 'neutral', blink: est.piscar || est.rosto === 'dormindo' ? 1 : 0, look: est.olhar || 0,
    facing: est.vira || 0, phase: est.fase || 0, lift: 62,
    mode: andando ? 'march' : pose === 'sentado' ? 'sit' : pose === 'caindo' ? 'fall' : 'stand',
    wave: pose === 'acenar' && !andando ? est.onda || 0 : undefined,
    arms: andando || pose === 'acenar' ? undefined : bracos(pose, lado),
    back: m => {
      // tudo isto fica atrás dos braços e do tronco
      if (P.capa) capa(p, m, P.capa);
      if (P.longo) cabeloLongo(p, m, P.longo);
      if (P.capuzAtras) p.poly(elipse(300, m.chin + 6, m.T.a * 0.9, 46), P.capuzAtras, 10);
    },
    torso: m => {
      const { tcx, T, chin, torsoBot, HH } = m, meio = chin + (torsoBot - chin) * 0.52;
      if (P.listras) for (let i = 1; i < 4; i++) p.band([[tcx - T.a * 0.72, chin + i * (torsoBot - chin) / 4], [tcx + T.a * 0.72, chin + i * (torsoBot - chin) / 4]], P.listras, 18, 0);
      if (P.armadura) {
        p.poly([[tcx - T.a * 0.66, chin + 22], [tcx + T.a * 0.66, chin + 22], [tcx + T.a * 0.74, meio + 30], [tcx - T.a * 0.74, meio + 30]], C.ferro, 8);
        for (let i = 1; i < 4; i++) p.stroke([[tcx - T.a * 0.7, chin + 22 + i * 34], [tcx + T.a * 0.7, chin + 22 + i * 34]], 6);
      }
      if (P.avental) {
        p.poly([[tcx - 46, chin + 58], [tcx + 46, chin + 58], [tcx + 70, torsoBot + 56], [tcx - 70, torsoBot + 56]], P.avental, 8);
        for (const s of [-1, 1]) p.stroke([[tcx + s * 40, chin + 60], [tcx + s * 56, chin + 8]], 8);
      }
      if (P.jardineira) {
        p.poly([[tcx - 52, meio - 40], [tcx + 52, meio - 40], [tcx + 66, torsoBot - 4], [tcx - 66, torsoBot - 4]], P.jardineira, 8);
        for (const s of [-1, 1]) { p.band([[tcx + s * 46, meio - 38], [tcx + s * 60, chin + 12]], P.jardineira, 18, 5); p.ell(tcx + s * 38, meio - 24, 8, 8, C.ouro, 4); }
      }
      if (P.esteto) { p.stroke([[tcx - 40, chin + 12], [tcx - 34, meio - 6], [tcx, meio + 22], [tcx + 34, meio - 6], [tcx + 40, chin + 12]], 9); p.ell(tcx, meio + 40, 18, 18, C.ferro, 6); }
      if (P.selo) {
        p.ell(tcx, meio + 6, 46, 46, '#ffd23f', 8);
        g.save(); g.fillStyle = '#2b1670'; g.font = '900 66px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('?', tcx, meio + 10); g.restore();
      }
      if (P.o.sash && !P.o.dress) p.ell(tcx, torsoBot - 0.32 * HH, 20, 20, C.ouro, 6);
    },
    head: m => {
      if (P.mascara) { p.band([[300 - m.H.a + 6, m.hc - 2], [300 + m.H.a - 6, m.hc - 2]], '#1d1b22', 66, 0); for (const s of [-1, 1]) { p.ell(300 + s * 32, m.hc, 17, 13, C.branco, 0); p.dot(300 + s * 32, m.hc + 1, 7); } }
      if (P.tapaolho) { p.stroke([[300 - m.H.a + 8, m.hc - 44], [300 + m.H.a - 10, m.hc + 24]], 8); p.ell(333, m.hc + 2, 24, 22, '#1d1b22', 5); }
      if (P.barba) barba(p, m, P.barba, P.barbaLonga);
      if (P.careca) for (const s of [-1, 1]) for (const [dy, r] of [[-28, 20], [4, 22]]) p.ell(300 + s * (m.H.a - 2), m.hc + dy, r, r, P.careca, 7);
      if (P.peruca) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.ell(300 + s * (m.H.a - 6 + i * 3), m.hc - 62 + i * 40, 26, 24, '#e9e6dc', 7);
      if (P.peruca) for (let i = -2; i <= 2; i++) p.ell(300 + i * 42, m.hc - m.H.b + 14 + Math.abs(i) * 9, 30, 26, '#e9e6dc', 7);
      if (P.oculos) oculos(p, m);
      if (P.capuz) chapeus.capuz(p, m, P.capuz);
      if (P.chapeu) chapeus[P.chapeu](p, m);
      if (P.franja) franjaCurioso(p, m, P.franja);
    },
  });
}
