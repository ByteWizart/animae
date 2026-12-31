// Atuação: cada ação é uma pose no tempo. A mesma pose serve para o herói e para os outros personagens.
import { lim, suave, mist } from './base.js';

const { sin, cos, abs, max, PI } = Math;
export const NEUTRA = () => ({ aL: [.05, .28], aR: [.05, .28], eL: .25, eR: .25, lL: [0, .05], lR: [0, .05], kL: 0, kR: 0, lean: 0, tilt: 0, twist: 0, hy: 0, hp: 0, y: 0, x: 0, rot: 0, roll: 0, deita: 0, humor: 'smile', fala: false });
const P = o => ({ ...NEUTRA(), ...o });
const passo = (t, v, amp, corre) => {
  const s = sin(t * v), c = cos(t * v);
  return { lL: [s * amp, .04], lR: [-s * amp, .04], kL: max(0, c) * amp * 1.5, kR: max(0, -c) * amp * 1.5, aL: [-s * amp * .9, .22], aR: [s * amp * .9, .22], eL: corre ? 1.4 : .4, eR: corre ? 1.4 : .4, y: abs(c) * amp * .12, lean: corre ? .3 : .06 };
};
/* golpe: prepara, acerta em 0.35 s e volta */
const golpe = k => ({ prep: lim(k / .25) * (1 - lim((k - .25) / .1)), ida: suave((k - .25) / .1) * (1 - suave((k - .75) / .35)) });

export const ATOS = {
  parado: t => P({ y: sin(t * 2.2) * .012, aL: [.05, .28 + sin(t * 2.2) * .03], aR: [.05, .28 + sin(t * 2.2) * .03] }),
  pronto: t => P({ lL: [.15, .3], lR: [-.15, .3], kL: .25, kR: .25, aL: [.5, .5], aR: [.3, .5], eL: 1.3, eR: 1.1, y: sin(t * 5) * .02 - .06, humor: 'angry' }),
  orgulhoso: () => P({ aL: [0, .75], aR: [0, .75], eL: -1.5, eR: -1.5, lL: [0, .16], lR: [0, .16], hp: -.15, lean: -.04, humor: 'smirk' }),
  bracoscruzados: () => P({ aL: [.55, .05], aR: [.55, .05], eL: -1.7, eR: -1.7, hp: -.05, humor: 'deadpan' }),
  sorrir: t => P({ hp: -.05, tilt: sin(t * 1.5) * .05, humor: 'happy' }),
  mostrar: () => P({ aR: [.9, .5], eR: .25, aL: [.2, .35], humor: 'smile' }),
  apontar: () => P({ aR: [1.5, .2], eR: .05, lean: .06, humor: 'angry' }),
  alcancar: t => P({ aR: [2, .25], eR: .1, aL: [.3, .3], lean: .16 + sin(t * 2) * .02, humor: 'worry' }),
  olharcima: () => P({ hp: -.6, lean: -.1, humor: 'shock' }),
  olharbaixo: () => P({ hp: .55, lean: .1, humor: 'worry' }),
  olharvolta: t => P({ hy: sin(t * 2.4) * .9, humor: 'worry' }),
  andar: t => P(passo(t, 6.5, .5)),
  correr: t => P({ ...passo(t, 11, .95, true), humor: 'angry' }),
  esgueirar: t => P({ ...passo(t, 4, .45), lean: .55, y: -.14, hp: -.3, humor: 'deadpan' }),
  escalar: t => { const s = sin(t * 5); return P({ aL: [2.4 + s * .4, .3], aR: [2.4 - s * .4, .3], eL: .6, eR: .6, lL: [.7 + s * .5, .2], lR: [.7 - s * .5, .2], kL: 1, kR: 1, humor: 'angry' }); },
  pular: (t, k, o) => { const d = o.ar || 1, u = lim(k / d), alt = (o.altura || 1.6) * 4 * u * (1 - u); return P({ y: alt, lL: [.8 * sin(u * PI), .1], lR: [.2, .1], kL: 1.5 * sin(u * PI), kR: 1.2 * sin(u * PI), aL: [.2, 2.2], aR: [.2, 2.2], humor: 'grin' }); },
  aterrissar: (t, k) => { const a = 1 - suave(k / .8); return P({ y: -.35 * a, lL: [.5 * a, .45], lR: [-.4 * a, .45], kL: 1.3 * a, kR: .9 * a, lean: .4 * a, aL: [.3, 1.1], aR: [1.2 * a, .5], hp: .2 * a, humor: 'angry' }); },
  cair: (t, k) => P({ rot: -suave(k / .55) * 1.5, y: -suave(k / .55) * .72 + sin(lim(k / .55) * PI) * .5, aL: [.6, 1.7], aR: [1, 1.5], lL: [.5, .2], lR: [.9, .2], kR: .7, humor: 'shock' }),
  carregar: (t, k, o) => { const q = o.andando ? passo(t, 4.6, .42) : {}; return P({ ...q, lean: .46, hp: -.32, y: (q.y || 0) - .06 + sin(t * 3) * .01, lL: q.lL || [.22, .14], lR: q.lR || [-.2, .14], kL: q.kL ?? .4, kR: q.kR ?? .3, aL: [-.35, .42], aR: [-.35, .42], eL: 1.5, eR: 1.5, humor: 'angry' }); },
  segurar: () => P({ aL: [1, .1], aR: [1, .1], eL: .9, eR: .9 }),
  esforcar: t => P({ aL: [.3, .9], aR: [.3, .9], eL: 1.9, eR: 1.9, y: -.12 + sin(t * 40) * .012, lL: [.1, .35], lR: [-.1, .35], kL: .5, kR: .5, humor: 'angry', fala: true }),
  levantar: (t, k) => { const u = suave(k / .5); return P({ aL: [.25, mist(.6, 2.5, u)], aR: [.25, mist(.6, 2.5, u)], eL: mist(1.6, .25, u), eR: mist(1.6, .25, u), y: -.18 * (1 - u), kL: .7 * (1 - u), kR: .7 * (1 - u), lL: [.1, .28], lR: [-.1, .28], hp: -.2, humor: 'angry' }); },
  empurrar: t => P({ ...passo(t, 3.4, .35), aL: [1.5, .2], aR: [1.5, .2], eL: .15, eR: .15, lean: .55, hp: -.35, humor: 'angry' }),
  puxar: t => P({ aL: [1.3, .15], aR: [1.3, .15], eL: .5, eR: .5, lean: -.38, lL: [.55, .12], lR: [-.2, .12], kR: .3, y: -.08 + sin(t * 3) * .03, humor: 'angry' }),
  pendurar: t => P({ aL: [.1, 2.6], aR: [.1, 2.6], eL: .1, eR: .1, y: .9 + sin(t * 2) * .05, lL: [.15 + sin(t * 2) * .2, .06], lR: [-.1, .06], kR: .4, humor: 'angry' }),
  flexao: t => { const u = (sin(t * 3.2) + 1) / 2; return P({ rot: 1.38, y: -.72 - u * .14, aL: [1.5, .3], aR: [1.5, .3], eL: u * 1.1, eR: u * 1.1, hp: -.5, humor: 'angry' }); },
  agachar: t => { const u = (sin(t * 3) + 1) / 2; return P({ y: -.34 * u, lL: [.9 * u, .28], lR: [.9 * u, .28], kL: 1.7 * u, kR: 1.7 * u, lean: .3 * u, aL: [1.4, .2], aR: [1.4, .2], humor: 'angry' }); },
  soco: (t, k) => { const g = golpe(k); return P({ aR: [mist(-.5 * g.prep, 1.55, g.ida), .2], eR: mist(1.8, .02, g.ida), aL: [.7, .35], eL: 1.7, twist: .35 * g.prep - .55 * g.ida, lean: .22 * g.ida, lL: [.45 * g.ida, .2], lR: [-.4 * g.ida, .2], kL: .4 * g.ida, x: 0, humor: 'angry', fala: g.ida > .5 }); },
  chute: (t, k) => { const g = golpe(k); return P({ lR: [mist(-.3 * g.prep, 1.55, g.ida), .1], kR: mist(1.4 * g.prep, 0, g.ida), lean: -.35 * g.ida, aL: [.4, 1.3], aR: [-.5, 1], eL: .5, eR: .5, y: .08 * g.ida, humor: 'angry', fala: g.ida > .5 }); },
  palma: (t, k) => { const g = golpe(k); return P({ aL: [mist(-.3 * g.prep, 1.55, g.ida), .12], aR: [mist(-.3 * g.prep, 1.55, g.ida), .12], eL: mist(1.7, .05, g.ida), eR: mist(1.7, .05, g.ida), lL: [.5 * g.ida, .2], lR: [-.45 * g.ida, .2], kL: .45 * g.ida, y: -.1, lean: .2 * g.ida, humor: 'angry' }); },
  bloquear: () => P({ aL: [1.1, .1], aR: [1.1, .1], eL: 1.9, eR: 1.9, lL: [.3, .2], lR: [-.3, .2], kL: .35, kR: .35, lean: .1, y: -.1, humor: 'angry' }),
  desviar: (t, k) => { const u = suave(k / .2) * (1 - suave((k - .7) / .3)); return P({ tilt: .75 * u, x: -.45 * u, y: -.18 * u, kL: .8 * u, kR: .3 * u, lL: [.1, .4 * u], lR: [0, .5 * u], aL: [.3, .9], aR: [.3, .9], humor: 'shock' }); },
  pegar: () => P({ aL: [.3, 2.35], aR: [.3, 2.35], eL: .55, eR: .55, lL: [.1, .35], lR: [-.1, .35], kL: .55, kR: .55, y: -.14, humor: 'angry' }),
  arremessar: (t, k) => { const u = suave((k - .18) / .16); return P({ aR: [mist(-1.4, 2, u), .3], eR: mist(.9, .1, u), aL: [mist(1.2, -.4, u), .3], twist: mist(.6, -.6, u), lean: .35 * u, lL: [.45 * u, .2], lR: [-.35 * u, .2], humor: 'angry', fala: u > .3 && k < .8 }); },
  sentar: () => P({ y: -.46, lL: [1.55, .3], lR: [1.55, .3], kL: 1.55, kR: 1.55, aL: [.35, .2], aR: [.35, .2], eL: .6, eR: .6, humor: 'smile' }),
  meditar: t => P({ y: -.5 + sin(t * 1.4) * .02, lL: [1.35, .8], lR: [1.35, .8], kL: 2.4, kR: 2.4, aL: [.45, .45], aR: [.45, .45], eL: .9, eR: .9, humor: 'happy' }),
  comer: t => { const u = (sin(t * 5) + 1) / 2; return P({ ...ATOS.sentar(), aR: [.55 + u * .35, .02], eR: 1.1 + u * .9, hp: .18, humor: u > .6 ? 'happy' : 'smile' }); },
  dormir: t => P({ roll: 1.48, deita: 1, y: sin(t * 1.6) * .02, aL: [.3, .25], aR: [.6, .05], eR: 1.4, lL: [.15, .08], kL: .3, humor: 'sleepy' }),
  escrever: t => P({ ...ATOS.sentar(), aR: [.95, .05], eR: .8 + sin(t * 14) * .14, aL: [.8, .1], eL: .9, lean: .26, hp: .4, humor: 'deadpan' }),
  deitar: () => P({ roll: 1.48, deita: 1, aL: [0, .5], aR: [0, .5], humor: 'worry' }),
  gritar: t => P({ aL: [-.35, .85], aR: [-.35, .85], eL: .5, eR: .5, hp: -.35, lean: .12 + sin(t * 30) * .012, lL: [.15, .25], lR: [-.15, .25], humor: 'angry', fala: true }),
  comemorar: t => { const u = abs(sin(t * 6)); return P({ aL: [.2, 2.5], aR: [.2, 2.5], eL: .2 + u * .4, eR: .2 + u * .4, y: u * .28, lL: [0, .2], lR: [0, .2], humor: 'laugh' }); },
  chorar: t => P({ aL: [1.15, -.05], aR: [1.15, -.05], eL: 2, eR: 2, hp: .4, lean: .16 + sin(t * 9) * .025, humor: 'cry' }),
  assustado: t => P({ aL: [.8, .7], aR: [.8, .7], eL: 1.9, eR: 1.9, lean: -.25, x: sin(t * 45) * .018, lL: [-.2, .1], lR: [.25, .1], kR: .3, humor: 'scared' }),
  cansado: t => P({ lean: .55, hp: -.1, y: -.1 + sin(t * 4) * .02, aL: [.7, .15], aR: [.7, .15], eL: .15, eR: .15, kL: .35, kR: .35, lL: [.15, .2], lR: [.15, .2], humor: 'worry', fala: sin(t * 6) > .4 }),
  ajoelhar: () => P({ y: -.3, lL: [1.45, .08], kL: 1.5, lR: [-.1, .08], kR: 1.55, lean: .08, hp: .22, aL: [.3, .18], aR: [.6, .1], eR: .7, humor: 'deadpan' }),
  derrotado: t => P({ y: -.42, lL: [.2, .2], lR: [-.05, .2], kL: 1.7, kR: 1.7, lean: .75 + sin(t * 3) * .02, hp: .3, aL: [1.1, .25], aR: [1.1, .25], eL: .1, eR: .1, humor: 'sad' }),
  falar: t => P({ aR: [.7 + sin(t * 4) * .15, .35], eR: .9, aL: [.2, .3], hp: sin(t * 3) * .06, humor: 'smile', fala: true }),
  rir: t => P({ aL: [0, .6], aR: [.4, .1], eL: -1.3, eR: 1.5, hp: -.3, lean: -.14, y: abs(sin(t * 9)) * .035, humor: 'laugh' }),
  guarda: () => P({ aL: [.05, .25], aR: [.45, .4], eR: 1.1, lL: [0, .2], lR: [0, .2], humor: 'deadpan' }),
  poder: t => P({ aL: [.2, 1], aR: [.2, 1], eL: 1.4, eR: 1.4, lL: [.1, .45], lR: [-.1, .45], kL: .5, kR: .5, y: -.14 + sin(t * 38) * .014, hp: -.2, humor: 'angry', fala: true }),
  erguer: () => P({ aL: [.3, 2.5], aR: [.3, 2.5], eL: .15, eR: .15, lean: -.14, hp: -.15, lL: [.2, .2], lR: [-.2, .2], humor: 'angry' }),
  atacar: (t, k) => { const u = suave((k - .35) / .14); return P({ aR: [mist(2.9, .65, u), .2], aL: [mist(2.9, .65, u), -.05], eR: mist(.6, .1, u), eL: mist(.9, .3, u), lean: mist(-.28, .5, u), lL: [mist(-.1, .6, u), .2], lR: [mist(.1, -.35, u), .2], kL: .4 * u, y: -.14 * u, humor: 'angry', fala: true }); },
  acenar: t => P({ aR: [.1, 2.4], eR: .4 + sin(t * 9) * .4, humor: 'grin' }),
  curvar: (t, k) => { const u = suave(k / .5); return P({ lean: .85 * u, hp: .2 * u, aL: [.35 * u, .2], aR: [.9 * u, -.1], eR: 1.4 * u, humor: 'deadpan' }); },
  dar: () => P({ aL: [1.15, .08], aR: [1.15, .08], eL: .45, eR: .45, lean: .12, humor: 'smile' }),
  ensinar: t => P({ aR: [1.1 + sin(t * 2.6) * .2, .4], eR: 1.3, aL: [-.3, .2], eL: .9, hp: sin(t * 2) * .08, humor: 'smile', fala: true }),
  negar: t => P({ hy: sin(t * 8) * .5, aL: [0, .25], aR: [0, .25], humor: 'deadpan' }),
  assentir: t => P({ hp: max(0, sin(t * 6)) * .4, humor: 'smile' }),
  trabalhar: t => { const u = (sin(t * 6) + 1) / 2; return P({ aR: [.6 + u * 1.3, .15], eR: .5, aL: [.8, .1], eL: .8, lean: .35 - u * .12, humor: 'deadpan' }); },
  horror: () => P({ aL: [1.3, .35], aR: [1.3, .35], eL: 2.2, eR: 2.2, lean: -.22, hp: -.1, humor: 'shock' }),
  caido: () => P({ roll: -1.5, deita: 1, aL: [.4, 1.3], aR: [.2, 1], lL: [.2, .25], kR: .4, humor: 'sleepy' }),
  preso: () => P({ aL: [-.5, -.05], aR: [-.5, -.05], eL: .8, eR: .8, hp: .35, lean: .15, humor: 'sad' }),
};
ATOS.sorriso = ATOS.sorrir; ATOS.ficar = ATOS.parado;
export const NOMES_ATOS = Object.keys(ATOS);
export const ANDANDO = new Set(['andar', 'correr', 'esgueirar', 'carregar', 'empurrar']);

export function pose(nome, t, k, o) { return (ATOS[nome] || ATOS.parado)(t, k, o || {}); }
/* passagem suave de uma pose para outra */
export function misturar(a, b, p) {
  const r = {};
  for (const n in b) r[n] = typeof b[n] === 'number' ? mist(a[n], b[n], p) : Array.isArray(b[n]) ? [mist(a[n][0], b[n][0], p), mist(a[n][1], b[n][1], p)] : p < .5 ? a[n] : b[n];
  return r;
}

/* ---------- lutas prontas ----------
   tau = tempo em relação ao golpe principal. h = herói, f = inimigo. */
const arco = (u, alt) => 4 * alt * u * (1 - u);
export const LUTAS = {
  martelo: { antes: 1.4, depois: 2.8, inimigo: 'gigante', golpes: [0, 1.45], passo: tau => {
    const voo = lim((tau - 1.45) / 1.2);
    return {
      h: { x: -.75, olha: 68, faz: tau < -.25 ? 'pronto' : tau < 1.2 ? (tau < .35 ? 'pegar' : 'levantar') : 'arremessar', k: tau < 1.2 ? tau + .25 : tau - 1.2 },
      f: { x: tau < -.6 ? 1.55 : tau < 1.45 ? mist(1.55, 1.0, suave((tau + .6) / .6)) : mist(1.0, 6.5, voo), y: voo ? arco(voo * .85, 2.6) : 0, olha: -68, faz: tau < -.45 ? 'erguer' : tau < .1 ? 'atacar' : tau < 1.45 ? 'esforcar' : 'cair', k: tau < .1 ? tau + .45 : tau - 1.45, gira: voo * 5 },
    };
  } },
  arremesso: { antes: .5, depois: 1.2, inimigo: 'ladrao', golpes: [0], passo: tau => {
    const vem = lim((tau + .5) / .5), vai = lim(tau / .9);
    return {
      h: { x: -.3, olha: 70, faz: tau < -.25 ? 'pronto' : tau < .12 ? 'pegar' : 'arremessar', k: tau - .0 },
      f: tau < 0 ? { x: mist(3.2, .3, vem), y: arco(vem * .5, 1.8), olha: -70, faz: 'atacar', k: vem * .3, gira: 0 } : { x: mist(.3, -3.6, vai), y: mist(1.8, 0, vai) + arco(vai, 1.4), olha: -70, faz: 'cair', k: tau, gira: -vai * 4 },
    };
  } },
  chute: { antes: .7, depois: 1.2, inimigo: 'guarda', escudo: true, golpes: [0], passo: tau => {
    const ida = lim((tau + .7) / .7), volta = lim(tau / .9);
    return {
      h: tau < 0 ? { x: mist(-3, .1, ida), y: ida > .5 ? arco((ida - .5) * 1, 2) : 0, olha: 80, faz: ida > .55 ? 'chute' : 'correr', k: (ida - .55) * .8 + .2 } : { x: .1, y: max(0, 1 - tau * 3.5), olha: 80, faz: tau < .2 ? 'chute' : 'aterrissar', k: tau < .2 ? .45 : tau - .25 },
      f: { x: mist(1.35, 4.6, suave(volta)), y: arco(volta, .8), olha: -75, faz: tau < 0 ? 'bloquear' : 'cair', k: tau },
    };
  } },
  gancho: { antes: .8, depois: 1.2, inimigo: 'guerreiro', golpes: [0], passo: tau => {
    const ida = suave((tau + .8) / .75), sobe = lim(tau / .85);
    return {
      h: { x: mist(-3, .1, ida), olha: 75, faz: tau < -.2 ? 'esgueirar' : 'soco', k: tau + .35, y: tau > 0 ? arco(lim(tau / .5), .5) : 0 },
      f: { x: mist(1.2, 3, sobe), y: arco(sobe, 2), olha: -75, faz: tau < 0 ? 'guarda' : 'cair', k: tau },
    };
  } },
  espada: { antes: .7, depois: 1.6, inimigo: 'rei', golpes: [0, .75], passo: tau => {
    const voo = lim((tau - .75) / 1);
    return {
      h: { x: -.45, olha: 68, faz: tau < -.2 ? 'pronto' : tau < .55 ? 'palma' : 'arremessar', k: tau < .55 ? tau + .3 : tau - .55 },
      f: { x: mist(1.05, 6, voo), y: arco(voo * .9, 2.4), olha: -68, faz: tau < .75 ? (tau < .05 ? 'atacar' : 'esforcar') : 'cair', k: tau < .05 ? tau + .45 : tau - .75, gira: voo * 4.5 },
    };
  } },
  flecha: { antes: 1, depois: 1, inimigo: 'arqueiro', golpes: [0], passo: tau => ({
    h: { x: -1.1, olha: 65, faz: tau < -.15 ? 'parado' : 'segurar', k: tau },
    f: { x: 1.9, olha: -70, faz: tau < -.5 ? 'apontar' : tau < .4 ? 'parado' : 'horror', k: tau },
    flecha: tau > -.5 ? { x: mist(1.6, -.6, lim((tau + .5) / .5)), y: 2.1 } : null,
  }) },
};
export const NOMES_LUTAS = Object.keys(LUTAS);
