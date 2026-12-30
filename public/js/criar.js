/* Fundos 3D e animações descritos no próprio JSON. Carrega depois de estudio.js e antes de canal.js. */
'use strict';
(() => {
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);

  // ---------- fundo 3D pelo JSON ----------
  const CACHE = new Map(), TONED = new Map();
  let libP = null;
  const lib = () => window.Fundo3D ? Promise.resolve() : libP || (libP = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'vendor/fundo3d.js'; s.onload = ok; s.onerror = () => { libP = null; no(new Error('não carregou o motor 3D')); }; document.head.appendChild(s);
  }));
  // "bgimg" (ou "fundo") pode ser a descrição em si ou o nome de uma descrição em style.fundos
  const specOf = (st, v) => obj(v) ? v : typeof v === 'string' && obj(st && st.style && st.style.fundos) && obj(st.style.fundos[v]) ? st.style.fundos[v] : null;
  let ST = null;
  const basePreload = preloadIcons;
  preloadIcons = async function (st) {
    await basePreload(st);
    const specs = [];
    for (const s of (st && st.scenes) || []) for (const v of [s.bgimg ?? s.fundo, ...(Array.isArray(s.trocas) ? s.trocas.map(q => q && q.bgimg) : [])]) { const p = specOf(st, v); if (p) specs.push(p); }
    for (const t of Object.values((st && st.style && st.style.temas) || {})) { const p = t && specOf(st, t.bgimg); if (p) specs.push(p); }
    if (!specs.length) return;
    try {
      await lib();
      for (const p of specs) {
        const k = JSON.stringify(p); if (CACHE.has(k)) continue;
        if (CACHE.size >= 14) { CACHE.clear(); TONED.clear(); }
        CACHE.set(k, window.Fundo3D.render(p));
      }
    } catch (e) { console.warn('fundo 3D:', e); log('Este aparelho não conseguiu montar o fundo 3D; usei o cenário desenhado.'); }
  };
  const baseScenery = scenery;
  scenery = function (s, t) {
    const p = specOf(ST || story, s.bgimg ?? s.fundo), k0 = p && JSON.stringify(p), img = p && CACHE.get(k0);
    if (!img) return baseScenery(s, t);
    const look = s.look || ((ST || story).style || {}).look || DEFLOOK;
    let src = img;
    if (look !== 'cartoon' && FILT[look]) { const k = k0 + '|' + look; src = TONED.get(k); if (!src) { src = document.createElement('canvas'); src.width = img.width; src.height = img.height; const g = src.getContext('2d'); g.filter = FILT[look]; g.drawImage(img, 0, 0); TONED.set(k, src); } }
    const f = Math.max(W * 1.2 / img.width, H * 1.2 / img.height), w = img.width * f, h = img.height * f;
    c.drawImage(src, (W - w) / 2, (H - h) / 2, w, h);
  };

  // ---------- animações pelo JSON ----------
  // ângulos em graus: braços 0 = abaixado, 90 = aberto, 180 = para cima; pernas 0 = reta, positivo = abre
  const RAD = Math.PI / 180;
  // acima de 100° o braço sobe mais devagar (180 vira 144): reto para cima ele sumiria atrás da cabeça
  const arm = v => (v > 100 && v <= 180 ? 100 + (v - 100) * .55 : v) * RAD;
  const FIELDS = {
    bracoE: ['AL', arm], bracoD: ['AR', arm], cotoveloE: ['eL', v => v * RAD], cotoveloD: ['eR', v => v * RAD],
    pernaE: ['L', v => -v * RAD], pernaD: ['R', v => v * RAD], joelhoE: ['kL', v => v * RAD], joelhoD: ['kR', v => -v * RAD],
    tronco: ['lean', v => v * RAD], cabeca: ['tilt', v => v * RAD], giro: ['rot', v => v * RAD], achatar: ['sq', v => v],
  };
  const PX = { pulo: 'lift', lado: 'sx', quadril: 'bob' }; // em "cabeças pequenas" (u): a cabeça tem 4 u
  const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
  function sample(def, lt, u, base) {
    const fr = (Array.isArray(def.quadros) ? def.quadros : []).filter(obj).slice(0, 60).map(q => ({ ...q, t: +q.t || 0 })).sort((a, b) => a.t - b.t);
    if (!fr.length) return base;
    const last = fr[fr.length - 1].t, dur = Math.max(.1, +def.dur || last || 1);
    const loop = def.repetir !== false;
    const tt = loop ? lt % dur : Math.min(lt, dur);
    const out = { ...base };
    for (const key of [...Object.keys(FIELDS), ...Object.keys(PX)]) {
      const pts = fr.filter(q => Number.isFinite(+q[key]));
      if (!pts.length) continue;
      let a = pts[pts.length - 1], b = pts[0], ta = a.t - dur, tb = b.t;
      if (!loop) { a = b = pts[0]; ta = tb = pts[0].t; }
      for (let i = 0; i < pts.length; i++) if (pts[i].t <= tt) { a = pts[i]; ta = a.t; b = pts[i + 1] || (loop ? pts[0] : a); tb = pts[i + 1] ? b.t : loop ? b.t + dur : a.t; }
      const k = tb > ta ? clampN((tt - ta) / (tb - ta), 0, 1) : 1, v = +a[key] + (+b[key] - +a[key]) * eio(k);
      if (FIELDS[key]) out[FIELDS[key][0]] = key === 'achatar' ? clampN(v, .4, 1.8) : FIELDS[key][1](clampN(v, -1080, 1080));
      else out[PX[key]] = key === 'pulo' ? clampN(v, -2, 12) : clampN(v, -12, 12) * u;
    }
    // braço levantado sem cotovelo definido fica esticado, para a mão aparecer
    for (const [b, e, k] of [['bracoE', 'cotoveloE', 'eL'], ['bracoD', 'cotoveloD', 'eR']]) if (fr.some(q => +q[b] > 100) && !fr.some(q => Number.isFinite(+q[e]))) out[k] = 0;
    const m = [...fr].reverse().find(q => q.t <= tt && typeof q.humor === 'string'); if (m) out.mood = m.humor;
    return out;
  }
  let ANIMS = {};
  const basePose = pose2;
  pose2 = function (an, t, u, mv, dist, talk, lt = 0) {
    const def = obj(an) ? an : Object.prototype.hasOwnProperty.call(ANIMS, an) ? ANIMS[an] : null;
    if (!obj(def)) return basePose(an, t, u, mv, dist, talk, lt);
    return sample(def, Math.max(0, lt), u, basePose(def.base || 'idle', t, u, mv, dist, talk, lt));
  };
  const baseDraw = drawFrame;
  drawFrame = function (st, t) {
    ST = st; ANIMS = (st.style && obj(st.style.animacoes)) ? st.style.animacoes : {};
    baseDraw(st, t);
  };
})();
