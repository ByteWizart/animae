/* Canal Fala Curioso: mascote fixo, temas com troca no meio da cena e marca no vídeo.
   Carrega depois de estudio.js e estende o motor sem mudar o que já existe. */
'use strict';
(() => {
  // ---------- mascote ----------
  const MASCOTE = { build: 'curioso', hair: 'curioso', hairc: '#ff8a1f', outfit: 'curioso', color: '#6c3ff5', skin: '#ffd9b3', glasses: 'round', pants: '#2b2460', shoes: '#ffffff', sleeves: '#6c3ff5', hat: undefined, beard: undefined, mustache: undefined, species: undefined };
  BODY.curioso = { sc: 1, bw: 1.14, tl: 1.06, lf: .98, af: 1, hs: 1.18 };
  // topete em forma de interrogação (a cabeça faz o papel do ponto)
  HAIRX.curioso = (a, hd, u, hc) => {
    const path = () => { c.beginPath(); c.moveTo(hd[0] + .1 * u, hd[1] - 2.1 * u); c.quadraticCurveTo(hd[0] - .1 * u, hd[1] - 2.9 * u, hd[0] + .55 * u, hd[1] - 3.2 * u); c.bezierCurveTo(hd[0] + 1.6 * u, hd[1] - 3.8 * u, hd[0] + .8 * u, hd[1] - 5 * u, hd[0] - .2 * u, hd[1] - 4.75 * u); c.bezierCurveTo(hd[0] - .9 * u, hd[1] - 4.55 * u, hd[0] - 1 * u, hd[1] - 4 * u, hd[0] - .65 * u, hd[1] - 3.75 * u); };
    c.save(); c.lineCap = c.lineJoin = 'round';
    path(); c.strokeStyle = K; c.lineWidth = u * 1.05; c.stroke();
    path(); c.strokeStyle = hc; c.lineWidth = u * .65; c.stroke();
    c.restore();
  };
  // moletom do canal com a interrogação no peito
  OUTX.curioso = (a, cx, hy, u) => {
    c.save(); c.lineWidth = u * .18; c.strokeStyle = K;
    c.beginPath(); c.arc(cx, hy - 3 * u, .95 * u, 0, Math.PI); c.fillStyle = '#4c25c4'; c.fill(); c.stroke();
    c.beginPath(); c.arc(cx, hy - 1.15 * u, .82 * u, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); c.stroke();
    c.scale(a.flip ? -1 : 1, 1);
    c.fillStyle = '#2b1670'; c.font = `900 ${1.25 * u}px "Arial Black",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', a.flip ? -cx : cx, hy - 1.08 * u);
    c.restore();
  };
  const baseFigure = figure;
  figure = (a, t) => baseFigure(a.mascote ? { ...a, ...MASCOTE } : a, t);

  // ---------- temas ----------
  const TEMAS = {
    curioso: { nome: 'Fala Curioso', bgimg: 'estudio', cor: '#ffd23f', look: 'cartoon' },
    medicina: { nome: 'Medicina', bgimg: 'laboratorio', cor: '#38d39f', look: 'cartoon' },
    dinheiro: { nome: 'Dinheiro', bgimg: 'cofre', cor: '#ffd23f', look: 'cartoon' },
    sorteio: { nome: 'Sorteio', bgimg: 'loteria', cor: '#37e0ff', look: 'cartoon' },
    sorte: { nome: 'Chances', bgimg: 'bolas', cor: '#ff8ad8', look: 'cartoon' },
    casa: { nome: 'Em casa', bgimg: 'sala', cor: '#ffd23f', look: 'cartoon' },
    misterio: { nome: 'Mistério', bgimg: 'sala', cor: '#4de1ff', look: 'noir', tint: '#10204044', fx: ['fog'] },
    neon: { nome: 'Neon', bgimg: 'estudio', cor: '#ff5db1', look: 'neon' },
    historia: { nome: 'História', bgimg: 'sala', cor: '#e8c58a', look: 'vintage' },
  };
  const KEYS = ['bgimg', 'look', 'cor', 'tint', 'fx'];
  const themeOf = (st, name) => (st && st.style && st.style.temas && st.style.temas[name]) || TEMAS[name] || null;
  const patch = (st, o) => { // tema + campos avulsos escritos junto (os avulsos mandam)
    const out = {}, th = o && o.tema ? themeOf(st, o.tema) : null;
    for (const k of KEYS) { if (th && th[k] !== undefined) out[k] = th[k]; if (o && o[k] !== undefined && o !== st.style) out[k] = o[k]; }
    if (th && !th.bgimg && !(o && o.bgimg)) out.bgimg = ''; // tema sem fundo 3D volta ao desenho
    return out;
  };
  const dress = (s, p) => {
    const e = { ...s };
    if (p.bgimg !== undefined) e.bgimg = p.bgimg;
    if (p.look) e.look = p.look;
    if (p.tint !== undefined) e.tint = p.tint;
    if (p.fx !== undefined) e.fx = p.fx;
    if (p.cor) { e.cs = { alt: p.cor, ...(s.cs || {}) }; if (s.title) e.title = { color: p.cor, ...s.title }; }
    return e;
  };
  // cena como ela está no instante tt (com as trocas já aplicadas)
  function effective(st, s, tt) {
    const global = st.style && st.style.tema ? patch(st, { tema: st.style.tema }) : {};
    // o que está escrito na própria cena vale mais que o tema geral; o tema da cena vale mais que os dois
    const own = {}; for (const k of KEYS) if (s[k] !== undefined) own[k] = s[k];
    let now = { ...global, ...own, ...(s.tema ? patch(st, s) : {}) }, prev = null, k = 1, tr = '';
    const list = (Array.isArray(s.trocas) ? s.trocas : []).filter(q => q && typeof q === 'object').sort((a, b) => (+a.t || 0) - (+b.t || 0));
    for (const q of list) {
      if (tt < (+q.t || 0)) break;
      prev = now; now = { ...now, ...patch(st, q) };
      tr = q.tr || 'circulo'; const d = +q.dur || .45; k = tr === 'nenhuma' ? 1 : Math.min(1, (tt - (+q.t || 0)) / d);
    }
    const e = dress(s, now);
    if (k < 1 && prev) { e._from = dress(s, prev); e._k = k; e._tr = tr; }
    return e;
  }
  const baseScenery = scenery;
  scenery = function (s, t) {
    if (!s._from) return baseScenery(s, t);
    baseScenery(s._from, t);
    const k = 1 - Math.pow(1 - s._k, 3);
    c.save(); c.beginPath();
    if (s._tr === 'deslizar') c.rect(W + 600 - (W + 1200) * k, -900, W + 1200, H + 1800);
    else if (s._tr === 'flash') c.rect(-900, -900, W + 1800, H + 1800);
    else c.arc(W / 2, H * .5, Math.hypot(W, H) * .65 * k, 0, 7);
    c.clip(); baseScenery(s, t); c.restore();
    if (s._tr === 'flash') { c.save(); c.globalAlpha = 1 - s._k; c.fillStyle = '#fff'; c.fillRect(-900, -900, W + 1800, H + 1800); c.restore(); }
    else if (s._tr !== 'deslizar') { c.save(); c.strokeStyle = '#fff'; c.lineWidth = 26 * (1 - s._k); c.beginPath(); c.arc(W / 2, H * .5, Math.hypot(W, H) * .65 * k, 0, 7); c.stroke(); c.restore(); }
  };

  // ---------- marca do canal ----------
  const LS = 'canal.fala';
  let cfg = { marca: true, arroba: '@FalaCurioso' };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(LS) || '{}')); } catch { /* sem armazenamento */ }
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch { /* sem armazenamento */ } };
  function watermark(st) {
    const v = st.style && st.style.canal;
    const text = typeof v === 'string' ? v : cfg.arroba;
    if (v === false || (v === undefined && !cfg.marca) || !text) return;
    c.save(); c.setTransform(S, 0, 0, S, 0, 0);
    c.font = '900 38px "Arial Black",Impact,sans-serif';
    const w = c.measureText(text).width + 108, x = 36, y = ASP === '16:9' ? 36 : 96;
    c.globalAlpha = .92; c.beginPath(); c.roundRect(x, y, w, 72, 36); c.fillStyle = 'rgba(22,10,58,.72)'; c.fill();
    c.beginPath(); c.arc(x + 36, y + 36, 27, 0, 7); c.fillStyle = '#ffd23f'; c.fill();
    c.fillStyle = '#2b1670'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x + 36, y + 39);
    c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(text, x + 78, y + 39); c.restore();
  }
  const baseDraw = drawFrame;
  drawFrame = function (st, t) {
    const sc = st.scenes, s = sc.find(q => t >= q.t0 && t < q.t1) || sc[sc.length - 1];
    const themed = (st.style && st.style.tema) || s.tema || s.trocas;
    baseDraw(themed ? { ...st, scenes: sc.map(q => (q === s ? effective(st, q, Math.max(0, t - q.t0)) : q)) } : st, t);
    watermark(st);
  };
  const basePreload = preloadIcons;
  preloadIcons = async function (st) {
    // carrega também os fundos que só aparecem por causa de um tema ou de uma troca
    const extra = [];
    for (const s of (st && st.scenes) || []) {
      const times = [0, ...(Array.isArray(s.trocas) ? s.trocas.map(q => (+(q && q.t) || 0)) : [])];
      for (const tt of times) { const e = effective(st, s, tt); if (e.bgimg) extra.push({ bgimg: e.bgimg, props: [] }); }
    }
    await basePreload({ ...st, scenes: [...((st && st.scenes) || []), ...extra] });
  };

  // ---------- controles na tela ----------
  const brand = document.querySelector('.topnav .brand'); if (brand) brand.innerHTML = '<i></i>Fala Curioso';
  const box = document.createElement('details'); box.className = 'more';
  box.innerHTML = `<summary>Canal Fala Curioso: marca, tema e mascote</summary><div class="in">
<label class="chk"><input type="checkbox" id="cmarca"> Mostrar a marca do canal no vídeo</label>
<label class="fld">Nome que aparece<input type="text" id="carroba" maxlength="24"></label>
<div class="row"><label class="fld grow">Tema do vídeo todo<select id="ctema"><option value="">Como está no JSON</option>${Object.entries(TEMAS).map(([v, t]) => `<option value="${v}">${t.nome}</option>`).join('')}</select></label></div>
<div class="row"><button type="button" class="sec" id="cmasc">Usar o mascote como narrador</button></div>
<div class="muted" id="cmsg">No JSON: "style":{"tema":"curioso"}, "tema" na cena, ou "trocas":[{"t":2,"tema":"dinheiro"}] para mudar no meio.</div></div>`;
  const anchor = document.getElementById('extras');
  if (anchor) anchor.before(box);
  const $ = id => document.getElementById(id);
  const redraw = async () => { if (typeof busy !== 'undefined' && busy) return; if (!readStory()) return; await preloadIcons(story); drawFrame(story, Math.min(story.total * .2, story.total - .01)); };
  if ($('cmarca')) {
    $('cmarca').checked = cfg.marca; $('carroba').value = cfg.arroba;
    $('cmarca').onchange = () => { cfg.marca = $('cmarca').checked; save(); redraw(); };
    $('carroba').oninput = () => { cfg.arroba = $('carroba').value.trim(); save(); redraw(); };
    $('ctema').onchange = () => { if (!readStory()) return; const v = $('ctema').value; story.style = { ...(story.style || {}) }; if (v) story.style.tema = v; else delete story.style.tema; show(); draftSoon(); redraw(); };
    $('cmasc').onclick = () => {
      if (!readStory()) { $('cmsg').textContent = 'Crie ou cole um roteiro primeiro.'; return; }
      let n = 0; for (const s of story.scenes) { const a = (s.actors || [])[0]; if (a) { a.mascote = true; delete a.tag; n++; } }
      show(); draftSoon(); redraw(); $('cmsg').textContent = n ? 'Mascote colocado em ' + n + ' cena(s).' : 'Não há personagem nas cenas.';
    };
  }
  // no editor: troca o tema da cena inteira, ou a partir do ponto escolhido na linha do tempo
  const bg = $('edbg');
  if (bg) {
    const row = document.createElement('div'); row.className = 'row';
    row.innerHTML = `<label class="fld grow">Tema<select id="edtema">${Object.entries(TEMAS).map(([v, t]) => `<option value="${v}">${t.nome}</option>`).join('')}</select></label><button type="button" class="sec sm" id="edtcena">Na cena toda</button><button type="button" class="sec sm" id="edtaqui">A partir daqui</button>`;
    bg.closest('label').before(row);
    const apply = async here => {
      if ((typeof busy !== 'undefined' && busy) || !readStory()) return;
      const t = $('edtime').value / 1000 * story.total, sc = story.scenes.find(q => t >= q.t0 && t < q.t1) || story.scenes[story.scenes.length - 1], tema = $('edtema').value;
      if (here) sc.trocas = [...(Array.isArray(sc.trocas) ? sc.trocas : []).filter(q => Math.abs(q.t - (t - sc.t0)) > .2), { t: +Math.max(0, t - sc.t0).toFixed(2), tema }].sort((p, q) => p.t - q.t);
      else { sc.tema = tema; delete sc.trocas; delete sc.bgimg; delete sc.look; }
      show(); draftSoon(); await preloadIcons(story); drawFrame(story, Math.min(here ? t + .5 : t, story.total - .01));
    };
    $('edtcena').onclick = () => apply(false); $('edtaqui').onclick = () => apply(true);
  }
  window.CANAL = { TEMAS, MASCOTE };
})();
