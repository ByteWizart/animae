// Ferramentas de animação para histórias rápidas com vários cenários: pulo com antecipação, corrida, piscar,
// objeto na mão, chicote de câmera, veículos com rodas que giram, trilhos, telefone, xícara e efeitos de gibi.
// Tudo é função de t (o quadro pode ser pedido em qualquer ordem).
import * as THREE from 'three';
import { peca, grupo, caixa, cil, esf, cone, aro } from '../desenho/mundo.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = p => { p = lim(p); return p * p * (3 - 2 * p); };

export function ferramentas({ camera, lona, objeto, enquadrar, olhando }) {
  // piscada curta, em ritmo diferente para cada personagem
  const piscar = (t, quem = 0) => ((t + quem * 1.37) % (2.2 + (quem % 3) * .4)) < .13;

  // batida de impacto: estica e volta em cerca de 0,4 s
  function impacto(obj, t, inicio, forca = .18) {
    const p = t - inicio, q = p >= 0 && p < .5 ? forca * Math.exp(-7 * p) * Math.cos(20 * p) : 0;
    obj.scale.set(1 + q * .7, 1 - q, 1 + q * .7);
  }

  // pulo em três tempos: agacha, voa em arco, amortece. de/para = [x, z]
  function pulo(obj, t, inicio, { de, para, altura = 1.1, dura = .6 } = {}) {
    const a = de || [obj.userData.x0 ??= obj.position.x, obj.userData.z0 ??= obj.position.z], b = para || a;
    const p = t - inicio, voo = lim((p - .2) / dura);
    obj.position.set(a[0] + (b[0] - a[0]) * voo, 4 * altura * voo * (1 - voo), a[1] + (b[1] - a[1]) * voo);
    let sq = 0;
    if (p >= 0 && p < .2) sq = .2 * Math.sin(p / .2 * Math.PI / 2);
    else if (voo > 0 && voo < 1) sq = -.06;
    else if (p >= .2 + dura && p < .43 + dura) sq = .18 * (1 - (p - .2 - dura) / .23);
    obj.scale.set(1 + sq * .6, 1 - sq, 1);
    return { agachado: p >= 0 && p < .2, noAr: voo > 0 && voo < 1 };
  }

  // corre de um ponto a outro, com os pés no chão; devolve o que passar para boneco.fazer
  function correr(obj, t, [ini, fim], de, para) {
    const p = lim((t - ini) / Math.max(.05, fim - ini)), indo = t > ini && t < fim;
    obj.position.set(de[0] + (para[0] - de[0]) * p, indo ? Math.abs(Math.sin(t * 12)) * .07 : 0, de[1] + (para[1] - de[1]) * p);
    return { andando: indo, fase: (t * 2.2) % 1, olha: para[0] < de[0] ? 'esq' : 'dir' };
  }

  // põe um objeto na mão do personagem (ele acompanha o boneco)
  // alguns objetos vêm sobre um apoio (para cenário): na mão, o apoio sai e o objeto desce
  const APOIO = { carta: [1, 1.08], chave: [1, 1.07], coroa: [2, .99], frasco: [1, 1.02], vela: [1, .97] };
  function segurar(boneco, tipo, lado = 'dir', escala = .42) {
    const mao = grupo(boneco, lado === 'esq' ? -.34 : .34, .82, .08), o = objeto(mao, tipo), [pecas, altura] = APOIO[tipo] || [0, .4];
    for (let i = 0; i < pecas; i++) o.remove(o.children[0]);
    o.position.y = -altura * escala; o.scale.setScalar(escala);
    return mao;
  }

  // chicote de câmera no corte: gira rápido e risca a tela. Chame depois de enquadrar
  function chicote(t, momento, lado = 1) {
    const p = t - momento;
    if (p < 0 || p >= .22) return;
    const f = (1 - p / .22) ** 2, W = lona.canvas.width, H = lona.canvas.height;
    camera.rotateY(lado * .45 * f);
    lona.save(); lona.globalAlpha = .55 * f; lona.fillStyle = '#fff';
    for (let i = 0; i < 26; i++) lona.fillRect(((i * 197) % 100) / 100 * W - W * .2, ((i * 61) % 100) / 100 * H, W * (.25 + (i % 5) * .12), H * .004);
    lona.restore();
  }

  // câmera que anda de um enquadramento a outro: camera([alvoA, opcoes], [alvoB, opcoes], de 0 a 1)
  const posA = new THREE.Vector3(), olharA = new THREE.Vector3();
  function viagem(a, b, p) {
    enquadrar(a[0], a[1]); posA.copy(camera.position); olharA.copy(olhando());
    enquadrar(b[0], b[1]);
    const k = suave(p), olharB = olhando().clone();
    camera.position.lerpVectors(posA, camera.position.clone(), k);
    camera.lookAt(olharA.lerp(olharB, k));
  }

  /* ---------- objetos 3D animados ---------- */
  function roda(pai, x, y, z, r, cor) {
    const g = grupo(pai, x, y, z);
    peca(g, aro(r, r * .13), cor, 0, 0, 0);
    for (let i = 0; i < 4; i++) peca(g, caixa(r * 1.9, r * .09, r * .09), cor, 0, 0, 0).rotation.z = i * Math.PI / 4;
    peca(g, cil(r * .2, r * .2, .12), '#2b2430', 0, 0, 0).rotation.x = Math.PI / 2;
    return g;
  }
  // veículo de frente para +x; andar(distância) move e gira as rodas
  function veiculo(alvo, tipo = 'carro', cor) {
    const g = grupo(alvo, 0, 0, 0), rodas = [], trem = tipo === 'trem', r = trem ? .42 : .3;
    if (trem) {
      peca(g, cil(.5, .5, 1.9), cor || '#2f6b4f', .35, 1.15, 0).rotation.z = Math.PI / 2;
      peca(g, caixa(1.1, 1.3, 1.1), cor || '#2f6b4f', -1.05, 1.35, 0);
      peca(g, caixa(1.3, .14, 1.3), '#b3342c', -1.05, 2.08, 0);
      peca(g, caixa(2.9, .18, .9), '#2b2430', -.15, .62, 0);
      peca(g, cil(.22, .14, .55), '#2b2430', .95, 1.85, 0);
      peca(g, esf(.15), '#ffe27a', 1.34, 1.2, 0);
      for (let i = -2; i <= 2; i++) peca(g, caixa(.6, .07, .07), '#c9a13b', 1.55, .38, i * .2).rotation.z = -.7;
    } else {
      peca(g, caixa(2, .55, 1), cor || '#d8453a', 0, .62, 0);
      peca(g, caixa(1.05, .5, .94), cor || '#d8453a', -.2, 1.13, 0);
      peca(g, caixa(.72, .32, .98), '#bfe4ff', -.18, 1.14, 0);
      peca(g, esf(.1), '#ffe27a', 1.02, .66, .3);
    }
    for (const x of trem ? [-1.05, -.05, .9] : [-.62, .62]) for (const z of [-.55, .55]) rodas.push(roda(g, x, r, z, r, trem ? '#b3342c' : '#2b2430'));
    return { g, andar(d) { g.position.x = d; for (const w of rodas) w.rotation.z = -d / r; } };
  }
  function trilhos(alvo, comprimento = 30) {
    const g = grupo(alvo, 0, 0, 0), n = Math.round(comprimento / .6);
    peca(g, caixa(comprimento, .08, 1.7), '#9a8d7c', 0, .02, 0);
    for (let i = 0; i < n; i++) peca(g, caixa(.2, .08, 1.5), '#6b4428', -comprimento / 2 + i * .6, .09, 0);
    for (const z of [-.55, .55]) peca(g, caixa(comprimento, .1, .09), '#6f7683', 0, .18, z);
    return g;
  }
  function telefone(alvo) {
    const g = grupo(alvo, 0, 0, 0), corpo = grupo(g, 0, 0, 0);
    peca(corpo, cil(.34, .5, .4), '#c8362f', 0, .2, 0);
    const disco = peca(corpo, cil(.24, .24, .05), '#f4f0e4', 0, .36, .27); disco.rotation.x = Math.PI / 2 - .6;
    const gancho = grupo(corpo, 0, .55, 0);
    peca(gancho, caixa(.8, .1, .14), '#2b2430', 0, 0, 0);
    for (const x of [-.4, .4]) peca(gancho, cil(.14, .17, .18), '#2b2430', x, -.04, 0);
    return { g, tocar(t, ini, fim = ini + 1.2) { const vibra = t >= ini && t < fim; corpo.rotation.z = vibra ? Math.sin(t * 55) * .09 : 0; gancho.position.y = .55 + (vibra ? Math.abs(Math.sin(t * 40)) * .06 : 0); } };
  }
  function xicara(alvo) {
    const g = grupo(alvo, 0, 0, 0);
    peca(g, cil(.36, .3, .05), '#f4f0e4', 0, .03, 0);
    peca(g, cil(.22, .16, .32), '#f4f0e4', 0, .22, 0);
    peca(g, cil(.19, .19, .02), '#5a3624', 0, .38, 0);
    peca(g, aro(.1, .03), '#f4f0e4', .24, .23, 0);
    const fumaca = [0, 1, 2].map(i => peca(g, esf(.06 + i * .015), '#ffffff', 0, .5, 0));
    return { g, vapor(t) { fumaca.forEach((f, i) => { const p = (t * .6 + i / 3) % 1; f.position.set(Math.sin(p * 6 + i) * .08, .45 + p * .7, 0); f.scale.setScalar(1 - p * .7); }); } };
  }

  /* ---------- efeitos de gibi, presos a um objeto da cena ---------- */
  const ponto = new THREE.Vector3();
  function gibi(tipo, alvo, t, inicio, dura = .9) {
    const p = t - inicio;
    if (p < 0 || p >= dura) return;
    const W = lona.canvas.width, H = lona.canvas.height, u = Math.min(W, H) / 1080;
    camera.updateMatrixWorld(); alvo.updateWorldMatrix(true, false); alvo.getWorldPosition(ponto); ponto.y += 2.1; ponto.project(camera);
    const x = lim((ponto.x + 1) / 2, .12, .88) * W, y = lim((1 - ponto.y) / 2, .1, .6) * H, s = u * (1 - Math.pow(1 - lim(p / .18), 3));
    lona.save(); lona.translate(x, y); lona.scale(s || .001, s || .001); lona.lineWidth = 10; lona.lineJoin = 'round'; lona.lineCap = 'round'; lona.strokeStyle = '#1f1526'; lona.fillStyle = '#ffd23f';
    const estrela = (cx, cy, R, r, n) => { lona.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, k = i % 2 ? r : R; lona[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * k, cy + Math.sin(a) * k); } lona.closePath(); lona.stroke(); lona.fill(); };
    if (tipo === 'estouro') estrela(0, 0, 150, 70, 10);
    else if (tipo === 'ideia') { lona.beginPath(); lona.arc(0, 0, 70, 0, 7); lona.stroke(); lona.fill(); lona.fillStyle = '#9aa0ab'; lona.fillRect(-32, 66, 64, 46); for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; lona.beginPath(); lona.moveTo(Math.cos(a) * 100, Math.sin(a) * 100); lona.lineTo(Math.cos(a) * 140, Math.sin(a) * 140); lona.stroke(); } }
    else if (tipo === 'toque') for (const lado of [-1, 1]) for (const R of [70, 115]) { lona.beginPath(); lona.arc(0, 60, R, lado < 0 ? Math.PI * .85 : -.15, lado < 0 ? Math.PI * 1.15 : .15); lona.lineWidth = 16; lona.stroke(); }
    else if (tipo === 'vapor') for (const lado of [-1, 1]) for (let i = 0; i < 3; i++) { lona.fillStyle = '#fff'; lona.beginPath(); lona.arc(lado * (70 + i * 42), 70 - i * 48 - p * 60, 34 - i * 7, 0, 7); lona.stroke(); lona.fill(); }
    else for (let i = 0; i < 5; i++) { const a = i * 1.26 + p * 2; estrela(Math.cos(a) * 130, Math.sin(a) * 90, 36, 12, 4); } // brilho
    lona.restore();
  }

  return { piscar, impacto, pulo, correr, segurar, chicote, viagem, veiculo, trilhos, telefone, xicara, gibi };
}
