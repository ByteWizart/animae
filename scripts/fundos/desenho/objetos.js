// Objetos de cena do modo "Desenho 3D". Cada um devolve [altura, largura] para a câmera enquadrar.
import { THREE, mat, peca, grupo, bloco, caixa, cil, esf, cone, aro, tela, sorte, casa, arvore } from './mundo.js';

const ouro = '#f4c542', madeira = '#8a5a34', ferro = '#8b95a3', escuro = '#3a3d47';
const deitado = m => { m.rotation.x = Math.PI / 2; return m; };
const madeiraT = () => mat(madeira, 'tabuas');
function placaTexto(texto, w, h, cor = '#e8cf9a') {
  const t = tela(512, Math.round(512 * h / w), (g, W, H) => {
    g.fillStyle = cor; g.fillRect(0, 0, W, H); g.strokeStyle = '#5a3624'; g.lineWidth = 18; g.strokeRect(9, 9, W - 18, H - 18);
    const palavras = String(texto || '').toUpperCase().split(/\s+/).filter(Boolean).slice(0, 8), linhas = [];
    let tam = H * .42; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2f1d16';
    for (;;) {
      g.font = `900 ${tam}px "Arial Black",Impact,sans-serif`; linhas.length = 0; linhas.push('');
      for (const p of palavras) { const n = linhas.length - 1, x = (linhas[n] + ' ' + p).trim(); if (g.measureText(x).width <= W * .86 || !linhas[n]) linhas[n] = x; else linhas.push(p); }
      if (tam < 20 || (linhas.length * tam * 1.1 < H * .86 && linhas.every(l => g.measureText(l).width <= W * .9))) break;
      tam *= .9;
    }
    linhas.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (linhas.length - 1) / 2) * tam * 1.1));
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: t }));
}

const OBJ = {
  moedas(g) { const s = sorte('moedas'); for (let i = 0; i < 60; i++) { const r = Math.sqrt(s()) * .5, a = s() * 7; const m = peca(g, cil(.11, .11, .035, 14), ouro, Math.cos(a) * r, .03 + (1 - r / .5) * s() * .3, Math.sin(a) * r); m.rotation.set(s() * .5, 0, s() * .5); } return [.5, 1.2]; },
  saco(g) { peca(g, esf(.34), '#c2a06a', 0, .3, 0).scale.y = .92; peca(g, cone(.17, .26, 10), '#c2a06a', 0, .68, 0); peca(g, aro(.09, .03), madeira, 0, .6, 0).rotation.x = Math.PI / 2; deitado(peca(g, cil(.13, .13, .03, 16), ouro, 0, .32, .33)); return [.85, .8]; },
  bau(g) { bloco(g, .9, .45, .55, madeira, 'tabuas', 0, .24, 0); const t = peca(g, cil(.275, .275, .9, 14), madeiraT(), 0, .47, 0); t.rotation.z = Math.PI / 2; for (const x of [-.32, .32]) bloco(g, .07, .6, .6, ouro, null, x, .35, 0); bloco(g, .15, .18, .05, ouro, null, 0, .42, .3); return [.8, 1]; },
  caixa(g) { bloco(g, .7, .7, .7, '#b07a45', 'tabuas', 0, .35, 0); return [.75, .8]; },
  barril(g) { peca(g, cil(.36, .36, .85, 14), madeiraT(), 0, .43, 0); peca(g, cil(.4, .4, .3, 14), madeiraT(), 0, .43, 0); for (const y of [.15, .72]) peca(g, aro(.37, .025), escuro, 0, y, 0).rotation.x = Math.PI / 2; return [.9, .85]; },
  mesa(g) { bloco(g, 1.3, .1, .7, madeira, 'tabuas', 0, .8, 0); for (const x of [-.55, .55]) for (const z of [-.26, .26]) bloco(g, .09, .8, .09, '#5a3b28', null, x, .4, z); return [.9, 1.4]; },
  livro(g) { bloco(g, .7, .9, .6, '#6b4a32', 'tabuas', 0, .45, 0); const l = grupo(g, 0, 1, 0); l.rotation.x = -.5; bloco(l, .66, .07, .46, '#8e2a2a', null, 0, -.03, 0); for (const x of [-.16, .16]) { const p = bloco(l, .3, .03, .42, '#fbf5e4', null, x, .03, 0); p.rotation.z = x > 0 ? .06 : -.06; for (let i = 0; i < 4; i++) bloco(l, .22, .005, .018, escuro, null, x, .06, -.13 + i * .08); } return [1.3, .8]; },
  placa(g, o) { bloco(g, .14, 1.1, .1, '#6b4428', 'tabuas', 0, .55, -.04); const p = placaTexto(o.texto, 1.3, .8); p.position.set(0, 1.4, .05); g.add(p); bloco(g, 1.36, .86, .07, '#6b4428', 'tabuas', 0, 1.4, 0); return [1.85, 1.4]; },
  cartaz(g, o) { const p = placaTexto(o.texto, 1.2, 1.5, '#f6ecd2'); p.position.set(0, 1.5, .02); g.add(p); return [2.3, 1.3]; },
  lampada(g) { peca(g, cil(.2, .24, .9, 12), madeiraT(), 0, .45, 0); peca(g, esf(.24), new THREE.MeshBasicMaterial({ color: '#fff3a0' }), 0, 1.3, 0); peca(g, cil(.11, .13, .2, 12), ferro, 0, 1.03, 0); const l = new THREE.PointLight('#ffd98a', 6, 6); l.position.set(0, 1.4, .3); g.add(l); return [1.55, .6]; },
  vela(g, o) { bloco(g, .5, .8, .5, madeira, 'tabuas', 0, .4, 0); peca(g, cil(.07, .07, .34, 10), '#f4efe2', 0, .97, 0); const c = peca(g, cone(.06, .16, 8), new THREE.MeshBasicMaterial({ color: '#ffb020' }), 0, 1.22, 0); o.chamas.push(c); const l = new THREE.PointLight('#ffb04a', 3, 5); l.position.set(0, 1.3, .2); g.add(l); return [1.35, .6]; },
  fogueira(g, o) { for (let i = 0; i < 4; i++) { const t = peca(g, cil(.07, .07, .8, 8), madeiraT(), 0, .09, 0); t.rotation.set(0, i * .8, Math.PI / 2); } for (const [x, y, r, cor] of [[0, .4, .22, '#ff7a1a'], [-.14, .3, .13, '#ffb020'], [.15, .32, .12, '#ffd23f']]) o.chamas.push(peca(g, cone(r, r * 2.6, 9), new THREE.MeshBasicMaterial({ color: cor }), x, y, .02)); const l = new THREE.PointLight('#ff9030', 7, 7); l.position.set(0, .8, .3); g.add(l); return [.85, .9]; },
  tocha(g, o) { peca(g, cil(.05, .06, 1.5, 8), madeiraT(), 0, .75, 0); o.chamas.push(peca(g, cone(.17, .45, 10), new THREE.MeshBasicMaterial({ color: '#ff8a1f' }), 0, 1.72, 0)); const l = new THREE.PointLight('#ff9a40', 5, 6); l.position.set(0, 1.8, .3); g.add(l); return [2, .4]; },
  foguete(g) { peca(g, cil(.32, .32, 1.6, 18), '#eef0f3', 0, 1.15, 0); peca(g, cone(.32, .6, 18), '#c8362f', 0, 2.25, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, f = bloco(g, .07, .65, .36, '#c8362f', null, Math.sin(a) * .42, .42, Math.cos(a) * .42); f.rotation.y = a; } deitado(peca(g, cil(.15, .15, .04, 18), '#5fc8ff', 0, 1.45, .32)); deitado(peca(g, aro(.16, .035), ferro, 0, 1.45, .33)).rotation.x = 0; return [2.6, 1]; },
  barco(g) { const c = new THREE.Shape(); c.moveTo(-1.1, .55); c.lineTo(1.2, .55); c.lineTo(.8, 0); c.lineTo(-.75, 0); c.closePath(); const h = new THREE.ExtrudeGeometry(c, { depth: .8, bevelEnabled: false }); h.translate(0, 0, -.4); peca(g, h, madeiraT()); bloco(g, .09, 1.9, .09, '#6b4428', null, 0, 1.4, 0); const v = new THREE.Shape(); v.moveTo(.06, .7); v.lineTo(.9, .9); v.lineTo(.06, 2.3); v.closePath(); const m = mat('#f2ead6'); m.side = THREE.DoubleSide; peca(g, new THREE.ShapeGeometry(v), m); return [2.4, 2.4]; },
  torre(g) { peca(g, cil(.65, .8, 3.6, 14), mat('#b9ad99', 'pedra', 3, 3), 0, 1.8, 0); peca(g, cone(.9, 1.2, 14), mat('#b9502f', 'telha', 2), 0, 4.2, 0); bloco(g, .25, .4, .1, escuro, null, 0, 2.6, .7); return [4.8, 1.9]; },
  arvore(g) { arvore(g, 0, 0, 1.1); return [3.1, 2.2]; },
  casa(g) { casa(g, 0, 0, 0, .9); return [3.4, 2.8]; },
  bandeira(g, o) { peca(g, cil(.04, .04, 2.3, 8), '#6b4428', 0, 1.15, 0); const p = o.texto ? placaTexto(o.texto, .95, .6, '#f4f3ee') : bloco(g, .95, .6, .04, '#c8362f', 'liso', 0, 0, 0); p.position.set(.5, 1.95, 0); g.add(p); peca(g, esf(.08), ouro, 0, 2.34, 0); o.panos.push(p); return [2.45, 1.2]; },
  coroa(g) { bloco(g, .5, .8, .5, '#c9b896', 'pedra', 0, .4, 0); bloco(g, .46, .1, .46, '#a8243b', null, 0, .85, 0); peca(g, cil(.2, .2, .16, 18, true), ouro, 0, .99, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; peca(g, cone(.055, .16, 8), ouro, Math.cos(a) * .17, 1.14, Math.sin(a) * .17); } deitado(peca(g, cil(.04, .04, .02, 10), '#d8344a', 0, .99, .2)); return [1.3, .65]; },
  espada(g) { const pedra = peca(g, new THREE.DodecahedronGeometry(.45), '#8d8a86', 0, .2, 0); pedra.scale.y = .7; bloco(g, .11, .8, .03, '#dfe6ee', null, 0, .85, 0); bloco(g, .42, .08, .09, ouro, null, 0, 1.27, 0); bloco(g, .09, .28, .09, '#5a3b28', null, 0, 1.45, 0); peca(g, esf(.08), ouro, 0, 1.63, 0); return [1.75, 1]; },
  escudo(g) { deitado(peca(g, cil(.45, .45, .08, 24), '#a8243b', 0, .55, 0)); deitado(peca(g, cil(.14, .14, .14, 18), ouro, 0, .55, .02)); peca(g, aro(.44, .045), ouro, 0, .55, .04); return [1.05, 1]; },
  relogio(g, o) { bloco(g, .16, 1.1, .16, '#5a3b28', 'tabuas', 0, .55, -.05); deitado(peca(g, cil(.55, .55, .12, 30), '#8a5a34', 0, 1.5, 0)); deitado(peca(g, cil(.47, .47, .04, 30), '#fbf5e4', 0, 1.5, .07)); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; bloco(g, .03, .07, .02, escuro, null, Math.sin(a) * .39, 1.5 + Math.cos(a) * .39, .1).rotation.z = -a; } for (const [l, w, rapido] of [[.34, .035, 2.4], [.22, .055, .2]]) { const eixo = grupo(g, 0, 1.5, .12 + w / 4); bloco(eixo, w, l, .02, escuro, null, 0, l / 2 - .02, 0); o.ponteiros.push([eixo, rapido]); } return [2.1, 1.15]; },
  balao(g) { peca(g, esf(.8, 24, 18), '#d8453a', 0, 2.3, 0).scale.y = 1.15; for (let i = 0; i < 4; i++) peca(g, aro(.8, .03), ouro, 0, 2.3, 0).rotation.y = i * .785; bloco(g, .45, .35, .45, '#a06a3a', 'tabuas', 0, .7, 0); for (const x of [-.2, .2]) { const c = bloco(g, .02, .75, .02, escuro, null, x * 1.5, 1.2, 0); c.rotation.z = -x; } return [3.3, 1.8]; },
  carroca(g) { bloco(g, 1.5, .4, .8, madeira, 'tabuas', 0, .65, 0); for (const x of [-.55, .55]) for (const z of [-.45, .45]) { peca(g, aro(.34, .05), '#5a3b28', x, .36, z); for (let i = 0; i < 3; i++) bloco(g, .62, .04, .04, '#5a3b28', null, x, .36, z).rotation.z = i * 1.047; } bloco(g, .9, .07, .07, '#5a3b28', null, 1.15, .6, 0); return [1.1, 2.2]; },
  pedra(g) { const m = peca(g, new THREE.DodecahedronGeometry(.6, 0), '#9a9590', 0, .42, 0); m.scale.y = .8; m.rotation.y = .6; return [1, 1.2]; },
  bolo(g) { bloco(g, .9, .1, .7, madeira, 'tabuas', 0, .75, 0); bloco(g, .1, .75, .1, '#5a3b28', null, 0, .37, 0); peca(g, cil(.34, .34, .24, 20), '#f7c6d9', 0, .93, 0); peca(g, cil(.22, .22, .2, 20), '#fbf0e0', 0, 1.15, 0); peca(g, esf(.07), '#c8362f', 0, 1.3, 0); return [1.4, .95]; },
  chave(g) { bloco(g, .5, .8, .4, '#c9b896', 'pedra', 0, .4, 0); peca(g, aro(.16, .05), ouro, -.2, 1.07, 0); bloco(g, .5, .08, .08, ouro, null, .21, 1.07, 0); for (const x of [.32, .42]) bloco(g, .06, .15, .08, ouro, null, x, .98, 0); return [1.3, .9]; },
  carta(g) { bloco(g, .5, .8, .4, madeira, 'tabuas', 0, .4, 0); const c = grupo(g, 0, 1.08, 0); c.rotation.x = -.25; bloco(c, .7, .46, .03, '#fbf5e4', null, 0, 0, 0); const d = bloco(c, .42, .02, .01, '#b9a98a', null, -.17, .07, .022); d.rotation.z = -.55; const e = bloco(c, .42, .02, .01, '#b9a98a', null, .17, .07, .022); e.rotation.z = .55; deitado(peca(c, cil(.07, .07, .03, 14), '#c8362f', 0, -.04, .03)); return [1.35, .85]; },
  frasco(g) { bloco(g, .5, .8, .5, madeira, 'tabuas', 0, .4, 0); peca(g, esf(.22), '#5fe08a', 0, 1.02, 0); peca(g, cil(.07, .07, .22, 10), '#d8eef4', 0, 1.3, 0); peca(g, cil(.09, .09, .06, 10), madeira, 0, 1.43, 0); return [1.5, .6]; },
  telescopio(g) { for (let i = 0; i < 3; i++) { const p = bloco(g, .06, 1.2, .06, '#5a3b28', null, Math.cos(i * 2.094) * .24, .55, Math.sin(i * 2.094) * .24); p.rotation.set(Math.sin(i * 2.094) * .35, 0, -Math.cos(i * 2.094) * .35); } const t = grupo(g, 0, 1.25, 0); t.rotation.z = .55; t.rotation.y = -.3; peca(t, cil(.14, .14, .8, 16), ouro).rotation.z = Math.PI / 2; peca(t, cil(.18, .18, .25, 16), ouro, .5, 0, 0).rotation.z = Math.PI / 2; return [1.8, 1.2]; },
  estatua(g) { bloco(g, .9, .6, .9, '#c9b896', 'pedra', 0, .3, 0); const c = '#d9d4c8'; peca(g, cone(.42, 1.2, 14), c, 0, 1.2, 0); peca(g, esf(.27), c, 0, 1.95, 0); const b = bloco(g, .1, .7, .1, c, null, .38, 1.75, 0); b.rotation.z = -.6; return [2.3, 1.2]; },
  trono(g) { bloco(g, .9, .5, .7, '#a8243b', 'liso', 0, .4, 0); bloco(g, 1, 1.6, .18, ouro, null, 0, 1.2, -.34); bloco(g, .74, 1.2, .05, '#a8243b', 'liso', 0, 1.25, -.23); for (const x of [-.52, .52]) { bloco(g, .15, .85, .75, ouro, null, x, .42, 0); peca(g, esf(.1), ouro, x, 2.05, -.34); } return [2.15, 1.3]; },
  cama(g) { bloco(g, 2, .35, 1, madeira, 'tabuas', 0, .28, 0); bloco(g, 1.9, .2, .94, '#f4f3ee', null, 0, .55, 0); bloco(g, 1.25, .22, .98, '#3f66a8', 'liso', .34, .58, 0); bloco(g, .45, .16, .7, '#fff', null, -.68, .7, 0); bloco(g, .12, 1.05, 1.02, madeira, 'tabuas', -1.02, .52, 0); return [1.1, 2.2]; },
  porta(g) { bloco(g, 1.3, 2.4, .14, '#5a3b28', null, 0, 1.2, -.04); bloco(g, 1.05, 2.2, .1, madeira, 'tabuas', 0, 1.1, .05); for (const y of [.5, 1.7]) bloco(g, 1.05, .09, .04, escuro, null, 0, y, .12); peca(g, esf(.07), ouro, .34, 1.1, .15); return [2.45, 1.4]; },
  cerca(g) { for (let i = -3; i <= 3; i++) bloco(g, .14, .9, .08, '#b07a45', 'tabuas', i * .3, .45, 0); for (const y of [.3, .68]) bloco(g, 2, .09, .05, '#8a5a34', null, 0, y, .06); return [1, 2.1]; },
  poco(g) { peca(g, cil(.6, .62, .7, 16), mat('#a9a095', 'pedra', 4, 1), 0, .35, 0); peca(g, cil(.45, .45, .02, 16), '#16222e', 0, .71, 0); for (const x of [-.55, .55]) bloco(g, .1, 1.5, .1, madeira, 'tabuas', x, 1.05, 0); const t = peca(g, cone(.85, .55, 4), mat('#b9502f', 'telha'), 0, 2.05, 0); t.rotation.y = Math.PI / 4; return [2.35, 1.6]; },
  canhao(g) { const t = grupo(g, 0, .55, 0); t.rotation.z = .25; peca(t, cil(.17, .26, 1.3, 16), escuro).rotation.z = -Math.PI / 2; for (const z of [-.3, .3]) { peca(g, aro(.3, .07), madeira, -.15, .37, z); bloco(g, .55, .07, .07, madeira, null, -.15, .37, z); } return [1, 1.6]; },
  sino(g) { for (const x of [-.65, .65]) bloco(g, .14, 2.1, .14, madeira, 'tabuas', x, 1.05, 0); bloco(g, 1.6, .16, .2, madeira, 'tabuas', 0, 2.15, 0); peca(g, cil(.2, .42, .65, 18), ouro, 0, 1.6, 0); peca(g, esf(.2), ouro, 0, 1.9, 0); peca(g, esf(.08), escuro, 0, 1.22, 0); return [2.3, 1.6]; },
};
export const OBJETOS = Object.keys(OBJ);
export function criarObjeto(tipo, o = {}) {
  const g = new THREE.Group(), anim = { chamas: [], ponteiros: [], panos: [], texto: String(o.texto || '').slice(0, 60) };
  const [h, l] = (OBJ[tipo] || OBJ.caixa)(g, anim);
  return { g, h, l, anim };
}
