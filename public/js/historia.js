/* Modos com roteiro por linhas ("E se você... por 10 anos?" e "Desenho 3D"): planos em 3D, desenhos a giz e tempos tirados da voz.
   Carrega por último, para desenhar por cima de tudo. */
'use strict';
(() => {
  const lst = v => (Array.isArray(v) ? v : []);
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const num = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const r2 = v => +v.toFixed(2);
  const palavras = t => String(t || '').split(/\s+/).filter(Boolean);
  const simples = t => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

  const desenhado = h => !!h && h.estilo === 'desenho';
  const codigo = h => !!h && h.estilo === 'codigo';
  const eh = o => obj(o) && (obj(o.historia) || (Array.isArray(o.linhas) && Array.isArray(o.planos)));

  /* tempos de cada linha sem a voz pronta (estimativa) */
  function estimar(h) {
    let t = .15;
    const tempos = h.linhas.map(l => { const d = Math.max(.7, palavras(l).length / 2.7); const r = [r2(t), r2(t + d)]; t += d + .28; return r; });
    return comPausas(h, tempos);
  }
  function comPausas(h, tempos) {
    let extra = 0;
    return tempos.map((x, i) => { const r = [r2(x[0] + extra), r2(x[1] + extra)]; extra += lim(num(obj(h.pausas) ? h.pausas[i] : 0, 0), 0, 6); return r; });
  }
  const total = (h, tempos) => r2(tempos[tempos.length - 1][1] + lim(num(obj(h.pausas) ? h.pausas[tempos.length - 1] : 0, 0), 0, 6) + lim(num(h.fim, 1.8), .3, 6));

  /* "L3", "L3end", "L3+0.4", "L3:palavra", "L3@50%", "S+0.5" ou segundos depois do começo do plano */
  function quando(h, T, a, base) {
    if (typeof a === 'number') return base + a;
    const s = String(a || '').trim();
    let m = /^S\s*([+-]\s*[\d.]+)?$/i.exec(s);
    if (m) return base + (m[1] ? +m[1].replace(/\s/g, '') : 0);
    m = /^L(\d+)(?:(end)|:([^+]+?)|@([\d.]+)%)?\s*([+-]\s*[\d.]+)?$/i.exec(s);
    if (!m) return base + num(s, 0);
    const i = lim(+m[1], 0, T.length - 1), [t0, t1] = T[i];
    let t = t0;
    if (m[2]) t = t1;
    else if (m[4]) t = t0 + (t1 - t0) * +m[4] / 100;
    else if (m[3]) {
      const ws = palavras(h.linhas[i]), alvo = simples(m[3]), k = ws.findIndex(w => simples(w) === alvo);
      const letras = n => ws.slice(0, n).join(' ').length;
      t = t0 + (t1 - t0) * (k < 0 ? .5 : letras(k) / Math.max(1, letras(ws.length)));
    }
    return t + (m[5] ? +m[5].replace(/\s/g, '') : 0);
  }

  /* junta roteiro, tempos e planos no que o desenho 3D usa */
  function compilar(h) {
    const T = Array.isArray(h.tempos) && h.tempos.length === h.linhas.length ? h.tempos : estimar(h);
    const fim = total(h, T), LUTAS = (window.Fundo3D && window.Fundo3D.historia.LUTAS) || {};
    let mundo = desenhado(h) ? 'vila' : 'montanha', hora = 'dia', ultimo = 0;
    const planos = lst(h.planos).filter(obj).map((p, i) => {
      let t0 = quando(h, T, p.em ?? p.at ?? 0, ultimo);
      if (p.luta && obj(p.luta)) { const L = LUTAS[p.luta.golpe], hit = quando(h, T, p.luta.em ?? t0 + (L ? L.antes : 1), t0); if (L) t0 = Math.min(t0, hit - L.antes); p = { ...p, luta: { ...p.luta, em: hit } }; }
      t0 = i ? lim(t0, ultimo + .3, fim - .3) : 0; ultimo = t0;
      mundo = p.mundo || mundo; hora = p.hora || hora;
      return { ...p, mundo, hora, t0: r2(t0), t1: fim };
    });
    if (!planos.length) planos.push(desenhado(h) ? { mundo, hora, t0: 0, t1: fim, elenco: [{ quem: 'curioso' }] } : { mundo, hora, t0: 0, t1: fim, heroi: { faz: 'parado' } });
    planos.forEach((p, i) => { if (planos[i + 1]) p.t1 = planos[i + 1].t0; });
    // legendas de 1 a 3 palavras, no ritmo de cada linha
    const legendas = [];
    h.linhas.forEach((l, i) => {
      const ws = palavras(l), grupos = [];
      for (const w of ws) { const g = grupos[grupos.length - 1]; if (g && g.length < 3 && (g.join(' ') + ' ' + w).length <= 16 && !/[.!?:,]$/.test(g[g.length - 1])) g.push(w); else grupos.push([w]); }
      const tudo = grupos.reduce((a, g) => a + g.join(' ').length + 2, 0); let t = T[i][0];
      for (const g of grupos) { const d = (T[i][1] - T[i][0]) * (g.join(' ').length + 2) / tudo; legendas.push({ t0: t, t1: t + d, texto: g.join(' ') }); t += d; }
    });
    const giz = [];
    for (const p of planos) lst(p.giz).filter(obj).forEach(g => { const a = lim(quando(h, T, g.em ?? 'S+0.15', p.t0), 0, fim); giz.push({ ...g, t0: a, t1: Math.min(p.t1, a + num(g.dura, 6)) }); });
    return { ...h, planos, total: fim, linhasT: T, legendas, gizes: giz };
  }

  /* história -> formato do app (cenas = linhas, para legendas .srt, voz e exportação) */
  function converter(o) {
    const h = obj(o.historia) ? o.historia : { estilo: o.estilo, titulo: o.titulo, fardo: o.fardo, linhas: o.linhas, planos: o.planos, pausas: o.pausas, fim: o.fim, formato: o.formato };
    h.linhas = lst(h.linhas).map(String).filter(s => s.trim()).slice(0, 140);
    if (!h.linhas.length) return o;
    const c = compilar(h), T = c.linhasT;
    const sfx = [];
    for (const p of c.planos) {
      if (p.corte) sfx.push({ t: r2(p.t0), type: 'whoosh' });
      if (p.luta) sfx.push({ t: r2(p.luta.em), type: 'boom' });
      for (const g of lst(p.golpes)) sfx.push({ t: r2(p.t0 + num(g, 0)), type: 'boom' });
      for (const f of lst(p.fx)) {
        const tipo = obj(f) ? f.tipo : f, som = { onda: 'boom', pedras: 'boom', explosao: 'explosion', exclamacao: 'pop', interrogacao: 'pop', moedas: 'coin', brilho: 'ding', confete: 'success' }[tipo];
        if (som) sfx.push({ t: r2(p.t0 + num(obj(f) ? f.em : 0, 0)), type: som });
      }
    }
    // "sons": efeitos sonoros por frase, para a cena em código (que não tem planos)
    if (codigo(h)) for (const s of lst(h.sons).filter(obj)) {
      const i = Math.trunc(num(s.frase, -1));
      if (T[i] && ['whoosh', 'boom', 'pop', 'coin', 'ding', 'explosion', 'success'].includes(s.tipo)) sfx.push({ t: r2(T[i][0]), type: s.tipo });
    }
    const style = obj(o.style) ? o.style : { music: { type: desenhado(h) || codigo(h) ? 'mystery' : 'epic', vol: .55 } };
    if (h.formato === '16:9') style.aspect = '16:9';
    const roteiro = $('script');
    if (roteiro && !roteiro.value.trim()) roteiro.value = h.linhas.join('\n');
    return { total: c.total, style, historia: h, scenes: h.linhas.map((l, i) => ({ t0: i ? r2(T[i][0]) : 0, t1: i + 1 < T.length ? r2(T[i + 1][0]) : c.total, scenery: 'hills', caption: l, actors: [], props: [] })), sfx };
  }

  /* ---------- tempos a partir da voz ---------- */
  const originais = new WeakMap(); // voz já com as pausas -> voz como foi gravada
  /* Acha onde cada frase começa: escolhe, entre as pausas da voz, o conjunto que dá a cada frase uma duração coerente
     com o seu tamanho (programação dinâmica). Onde o narrador emenda duas frases, aceita um corte no meio da fala. */
  const silabas = t => palavras(t).reduce((a, w) => a + (/\d/.test(w) ? 2 * w.replace(/\D/g, '').length : Math.max(1, (w.toLowerCase().match(/[aeiouáéíóúâêôãõàü]+/g) || []).length)), 0);
  function linhasDaVoz(h, buf) {
    let fala = analyzeVoice(buf).speech;
    if (!fala.length) fala = [[.1, Math.max(.5, buf.duration - .1)]];
    const ini = fala[0][0], fim = fala[fala.length - 1][1], N = h.linhas.length;
    // candidatos: [fim de uma frase, começo da próxima, custo]
    const cand = [];
    fala.forEach(([a, z], i) => {
      for (let x = a + .25; x < z - .2; x += .1) cand.push([x, x, 1.6]);
      if (i + 1 < fala.length) cand.push([z, fala[i + 1][0], -3 * Math.min(.5, fala[i + 1][0] - z)]);
    });
    const pesos = h.linhas.map(l => silabas(l) + 1.2);
    const falado = fala.reduce((a, [x, z]) => a + z - x, 0), ritmo = falado / pesos.reduce((a, b) => a + b, 0);
    // tempo de fala (sem os silêncios) desde o começo até o instante x
    const ate = x => fala.reduce((a, [p, q]) => a + Math.max(0, Math.min(q, x) - p), 0);
    const C = [[ini, ini, 0], ...cand, [fim, fim, 0]], F = C.map(c => [ate(c[0]), ate(c[1])]), K = C.length, U = K - 1;
    const custo = (j, k, e) => { const d = F[k][0] - F[j][1]; return d <= .15 ? 1e9 : 3 * (d - e) * (d - e) / (e + .25); };
    let ant = new Float64Array(K).fill(Infinity); ant[0] = 0;
    const de = [];
    for (let i = 0; i < N; i++) {
      const e = ritmo * pesos[i], atual = new Float64Array(K).fill(Infinity), volta = new Int32Array(K).fill(-1);
      for (let k = 1; k < K; k++) {
        if ((i === N - 1) !== (k === U)) continue;
        for (let j = k - 1; j >= 0; j--) {
          if (F[k][0] - F[j][1] > 3 * e + 4) break;
          if (ant[j] === Infinity) continue;
          const v = ant[j] + custo(j, k, e) + C[k][2];
          if (v < atual[k]) { atual[k] = v; volta[k] = j; }
        }
      }
      de.push(volta); ant = atual;
    }
    const T = [];
    if (de[N - 1][U] >= 0) for (let i = N - 1, k = U; i >= 0; i--) { const j = de[i][k]; T.unshift([C[j][1], C[k][0]]); k = j; }
    else { let t = ini; for (const w of pesos) { const d = (fim - ini) * w / pesos.reduce((a, b) => a + b, 0); T.push([t, t + d]); t += d; } } // voz curta demais para o roteiro
    return T.map(x => [r2(x[0]), r2(x[1])]);
  }
  /* coloca silêncio na voz depois das linhas que pedem ação sem fala */
  function abrirPausas(h, buf, T) {
    const sr = buf.sampleRate, cortes = [];
    h.linhas.forEach((_, i) => { const d = lim(num(obj(h.pausas) ? h.pausas[i] : 0, 0), 0, 6); if (d > 0) cortes.push({ em: i + 1 < T.length ? (T[i][1] + T[i + 1][0]) / 2 : buf.duration, d }); });
    const fimFala = T[T.length - 1][1], cauda = Math.max(0, total(h, comPausas(h, T)) - (buf.duration + cortes.reduce((a, c) => a + c.d, 0)));
    const n = buf.length + cortes.reduce((a, c) => a + Math.round(c.d * sr), 0) + Math.round(cauda * sr);
    const novo = ac.createBuffer(buf.numberOfChannels, Math.max(n, Math.ceil(fimFala * sr)), sr);
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const de = buf.getChannelData(ch), para = novo.getChannelData(ch);
      let a = 0, b = 0;
      for (const c of [...cortes, { em: buf.duration, d: 0 }]) {
        const ate = Math.min(de.length, Math.max(a, Math.round(c.em * sr)));
        para.set(de.subarray(a, ate).subarray(0, para.length - b), b); b += ate - a + Math.round(c.d * sr); a = ate;
      }
    }
    return novo;
  }
  function ajustar() {
    if (!story || !story.historia) return '';
    const h = story.historia;
    if (!voiceBuf) return 'Falta a voz: gere a voz no passo 2 ou envie sua gravação em Avançado.';
    const bruta = originais.get(voiceBuf) || voiceBuf;
    const T = linhasDaVoz(h, bruta);
    const novo = abrirPausas(h, bruta, T);
    originais.set(novo, bruta); voiceBuf = novo;
    h.tempos = comPausas(h, T);
    const o = converter(story);
    o.total = r2(Math.max(o.total, 1)); o.scenes[o.scenes.length - 1].t1 = o.total;
    story = o; FITV = voiceBuf; show();
    return `História sincronizada com a voz: ${h.linhas.length} frases, ${o.total.toFixed(1)} s.`;
  }

  /* ---------- desenhos a giz ---------- */
  const circ = (cx, cy, r, a0 = 0, a1 = 6.283, n = 36) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const estrela = (n, r, q, giro = -Math.PI / 2) => Array.from({ length: n * 2 + 1 }, (_, i) => { const a = giro + i * Math.PI / n, d = i % 2 ? q : r; return [Math.cos(a) * d, Math.sin(a) * d]; });
  const CORACAO = [[0, .85], [-.9, .05], [-.95, -.45], [-.6, -.8], [-.2, -.75], [0, -.4], [.2, -.75], [.6, -.8], [.95, -.45], [.9, .05], [0, .85]];
  const GIZ = {
    relogio: [circ(0, 0, .95), [[0, -.65], [0, 0], [.45, .25]], ...[0, 1, 2, 3].map(i => [circ(0, 0, .95, i * 1.5708, i * 1.5708, 1)[0], circ(0, 0, .75, i * 1.5708, i * 1.5708, 1)[0]])],
    ampulheta: [[[-.6, -.95], [.6, -.95]], [[-.6, .95], [.6, .95]], [[-.5, -.95], [-.5, -.55], [0, 0], [-.5, .55], [-.5, .95]], [[.5, -.95], [.5, -.55], [0, 0], [.5, .55], [.5, .95]], [[-.3, .7], [0, .4], [.3, .7]]],
    coroa: [[[-.9, .6], [-.95, -.5], [-.45, -.05], [0, -.75], [.45, -.05], [.95, -.5], [.9, .6], [-.9, .6]], circ(0, -.92, .1), circ(-.97, -.66, .09), circ(.97, -.66, .09)],
    coracao: [CORACAO], coracaoPartido: [CORACAO, [[0, -.4], [-.18, -.05], [.14, .2], [-.08, .5], [0, .85]]],
    interrogacao: [[[-.45, -.55], [-.3, -.9], [.15, -.98], [.5, -.7], [.45, -.3], [.05, -.02], [0, .35]], circ(0, .78, .1)],
    exclamacao: [[[-.35, -.9], [-.28, .3]], [[.1, -.95], [.05, .35]], circ(-.26, .72, .1), circ(.08, .75, .1)],
    caveira: [circ(0, -.2, .8, 2.45, 6.98), [[-.5, .42], [-.45, .85], [.45, .85], [.5, .42]], circ(-.32, -.15, .22), circ(.32, -.15, .22), [[-.1, .35], [0, .15], [.1, .35]], [[-.15, .62], [-.15, .85]], [[.15, .62], [.15, .85]]],
    sol: [circ(0, 0, .45), ...Array.from({ length: 8 }, (_, i) => [[Math.cos(i * .785) * .65, Math.sin(i * .785) * .65], [Math.cos(i * .785) * .98, Math.sin(i * .785) * .98]])],
    lua: [circ(0, 0, .9, 1.1, 5.18), circ(.42, -.02, .72, 4.55, 1.72)],
    estrela: [estrela(5, 1, .42)], explosao: [estrela(12, 1, .62)],
    raio: [[[.3, -1], [-.45, .15], [.02, .12], [-.3, 1], [.5, -.2], [.02, -.17], [.3, -1]]],
    montanha: [[[-1, .65], [-.35, -.55], [0, .05], [.35, -.75], [1, .65], [-1, .65]], [[.17, -.4], [.3, -.25], [.4, -.4], [.53, -.3]]],
    setaCima: [[[0, .9], [0, -.85]], [[-.45, -.4], [0, -.9], [.45, -.4]]], setaBaixo: [[[0, -.9], [0, .85]], [[-.45, .4], [0, .9], [.45, .4]]],
    xis: [[[-.75, -.75], [.75, .75]], [[.75, -.75], [-.75, .75]]], certo: [[[-.8, 0], [-.25, .6], [.85, -.65]]], circulo: [circ(0, 0, .95, -1.3, 5.2)],
    olho: [[[-1, 0], [-.5, -.45], [0, -.6], [.5, -.45], [1, 0], [.5, .45], [0, .6], [-.5, .45], [-1, 0]], circ(0, 0, .3), circ(0, 0, .1)],
    punho: [[[-.55, .95], [-.55, .35], [-.75, 0], [-.72, -.45], [-.45, -.55], [-.35, -.3], [-.35, -.75], [-.05, -.82], [0, -.4], [.05, -.85], [.35, -.82], [.38, -.4], [.43, -.72], [.7, -.62], [.68, .2], [.45, .5], [.45, .95]]],
  };
  const POS = { cima: [.5, .25], baixo: [.5, .66], centro: [.5, .45], cimaEsq: [.2, .25], cimaDir: [.8, .25], esq: [.18, .45], dir: [.82, .45] };
  function desenharGiz(g, t) {
    const k = t - g.t0, dura = g.t1 - g.t0;
    if (k < 0 || k > dura) return;
    const p = lim(k / .35), some = lim((dura - k) / .18);
    let [u, v] = POS[g.pos] || POS.cima;
    const x = u * W, y = v * H, escala = lim(num(g.escala, 1), .4, 2);
    c.save(); c.globalAlpha = some; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.shadowColor = 'rgba(20,10,40,.8)'; c.shadowBlur = 14;
    if (g.texto) {
      let txt = String(g.texto).slice(0, 24);
      if (Array.isArray(g.contar)) txt = txt.replace('{n}', Math.round(num(g.contar[0], 0) + (num(g.contar[1], 0) - num(g.contar[0], 0)) * lim(k / .9)).toLocaleString('pt-BR'));
      let s = 120 * escala; c.font = `900 ${s}px "Comic Sans MS","Arial Black",Impact,sans-serif`;
      const max = W * .62, w = c.measureText(txt).width; if (w > max) c.font = `900 ${s = s * max / w}px "Comic Sans MS","Arial Black",Impact,sans-serif`;
      const lw = c.measureText(txt).width, cx = lim(x, lw / 2 + 30, W - lw / 2 - 30);
      c.beginPath(); c.rect(cx - lw / 2 - 20, y - s, (lw + 40) * p, s * 2); c.clip();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.lineWidth = s * .14; c.strokeStyle = 'rgba(24,12,44,.85)'; c.strokeText(txt, cx, y); c.fillText(txt, cx, y);
    } else {
      const linhas = GIZ[g.desenho]; if (linhas) {
        const R = Math.min(W, H) * .11 * escala, tam = linhas.map(l => l.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) : 0), 0)), tudo = tam.reduce((a, b) => a + b, 0);
        let resta = tudo * p; c.lineWidth = R * .075;
        linhas.forEach((l, n) => {
          if (resta <= 0) return;
          c.beginPath();
          const pt = q => [x + q[0] * R + Math.sin(q[1] * 37 + q[0] * 11) * R * .012, y + q[1] * R + Math.cos(q[0] * 41) * R * .012];
          c.moveTo(...pt(l[0]));
          for (let i = 1; i < l.length && resta > 0; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]), f = d ? lim(resta / d) : 1; c.lineTo(...pt([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * f, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * f])); resta -= d; }
          c.stroke();
        });
      }
    }
    c.restore();
  }

  /* ---------- camadas por cima do 3D ---------- */
  function contorno(texto, x, y, s, cor, larg) {
    c.font = `900 ${s}px "Arial Black",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = larg || s * .2; c.strokeStyle = '#140a26'; c.strokeText(texto, x, y); c.fillStyle = cor; c.fillText(texto, x, y);
  }
  function titulo(texto) {
    if (!texto) return;
    const vert = H > W; let s = vert ? 66 : 54;
    c.font = `900 ${s}px "Arial Black",Impact,sans-serif`;
    const max = W * (vert ? .88 : .7), linhas = [''];
    for (const w of palavras(texto.toUpperCase())) { const n = linhas.length - 1, t = (linhas[n] + ' ' + w).trim(); if (c.measureText(t).width <= max || !linhas[n]) linhas[n] = t; else linhas.push(w); }
    const y0 = vert ? 215 : 66;
    linhas.slice(0, 3).forEach((l, i) => contorno(l, W / 2, y0 + i * s * 1.14, s, i ? '#ffd23f' : '#fff'));
  }
  function camadas(h, q, t) {
    const P = h.planos[q.plano], k = t - P.t0, fx = lst(P.fx).map(f => (typeof f === 'string' ? { tipo: f } : f || {}));
    const tem = n => fx.find(f => f.tipo === n);
    if (tem('quente')) { c.fillStyle = 'rgba(255,150,60,.14)'; c.fillRect(0, 0, W, H); }
    if (tem('escuro')) { c.fillStyle = 'rgba(12,6,34,.38)'; c.fillRect(0, 0, W, H); }
    const meu = codigo(h) ? window.CENA3D.tela() : {}; // o código da cena pode tirar o que o app põe por cima
    const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.max(W, H) * .72);
    g.addColorStop(0, 'rgba(20,8,44,0)'); g.addColorStop(1, 'rgba(20,8,44,.42)'); c.fillStyle = g; if (meu.vinheta !== false) c.fillRect(0, 0, W, H);
    const raios = (n, dentro, cor, seed) => { c.fillStyle = cor; const R = Math.hypot(W, H); for (let i = 0; i < n; i++) { const a = (i + Math.sin(i * 91.7 + seed) * .4) / n * 6.283, r0 = dentro * (1 + .35 * Math.sin(i * 57.3 + seed * 3)); c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a - .012) * R, H / 2 + Math.sin(a - .012) * R); c.lineTo(W / 2 + Math.cos(a + .012) * R, H / 2 + Math.sin(a + .012) * R); c.fill(); } };
    if (tem('riscos')) raios(46, Math.min(W, H) * .5, 'rgba(255,255,255,.55)', Math.floor(t * 18));
    if (tem('foco')) raios(70, Math.min(W, H) * .46, 'rgba(20,8,40,.6)', Math.floor(t * 12));
    for (const hit of q.golpes) {
      const x = hit.p[0] * W, y = hit.p[1] * H, a = 1 - hit.k / .3, R = 90 + hit.k * 900;
      c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(hit.k * 2);
      for (const [r, cor] of [[R, '#ffffff'], [R * .66, '#ffd23f']]) { c.beginPath(); estrela(11, r, r * .42).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.fillStyle = cor; c.fill(); }
      c.restore();
    }
    for (const gz of h.gizes) desenharGiz(gz, t);
    if (tem('flash') && k < .28) { c.fillStyle = `rgba(255,255,255,${1 - k / .28})`; c.fillRect(0, 0, W, H); }
    if (P.corte && k < .22) {
      const a = 1 - k / .22;
      if (P.corte === 'preto') { c.fillStyle = `rgba(8,4,18,${a})`; c.fillRect(0, 0, W, H); }
      else if (P.corte === 'branco') { c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(0, 0, W, H); }
      else { c.globalAlpha = a; raios(60, 40, '#ffffff', 5); c.globalAlpha = 1; }
    }
    if (h.mostrarTitulo !== false && meu.titulo !== false && t < 2.2) titulo(h.titulo); // o título é só o gancho: depois a tela fica com a cena e a legenda
    if (meu.legenda !== false && h.mostrarLegendas !== false) {
      const l = h.legendas.find(x => t >= x.t0 && t < x.t1);
      if (l) { const zoom = 1 + .18 * (1 - lim((t - l.t0) / .12)); let s = (H > W ? 92 : 70) * zoom; c.font = `900 ${s}px "Arial Black",Impact,sans-serif`; const w = c.measureText(l.texto.toUpperCase()).width; if (w > W * .9) s *= W * .9 / w; contorno(l.texto.toUpperCase(), W / 2, H * (H > W ? .775 : .86), s, h.legendaCor !== 'branca' && /\d|dez|mil|nunca/i.test(l.texto) ? '#ffd23f' : '#ffffff'); }
    }
    let marca = '@FalaCurioso', ligada = true;
    try { const cfg = JSON.parse(localStorage.getItem('canal.fala') || '{}'); if (cfg.arroba !== undefined) marca = cfg.arroba; if (cfg.marca === false) ligada = false; } catch { /* sem armazenamento */ }
    if (ligada && marca && meu.marca !== false) { c.globalAlpha = .9; contorno(marca, W / 2, H * .95, 38, '#fff', 8); c.globalAlpha = 1; }
  }

  /* ---------- ligação com o app ---------- */
  let libP = null;
  const pronto = () => !!(window.Fundo3D && window.Fundo3D.historia);
  const carregar = () => (pronto() ? Promise.resolve() : libP || (libP = new Promise((ok, no) => {
    const e = document.createElement('script'); e.src = 'vendor/fundo3d.js';
    e.onload = () => ok(); e.onerror = () => { libP = null; no(new Error('não carregou o motor 3D')); }; document.head.appendChild(e);
  })));
  let feito = null, chave = null;
  const compilada = st => {
    const k = JSON.stringify([st.historia, pronto()]);
    if (k !== chave) { chave = k; feito = compilar(st.historia); }
    return feito;
  };
  const aviso = msg => { c.save(); c.setTransform(S, 0, 0, S, 0, 0); c.fillStyle = '#1d1240'; c.fillRect(0, 0, W, H); contorno(msg, W / 2, H / 2, 52, '#fff'); c.restore(); };

  const baseDraw = drawFrame;
  drawFrame = function (st, t) {
    // o editor e os estilos visuais mexem nas cenas do vídeo explicativo: nos outros modos eles saem da tela
    document.body.classList.toggle('ehistoria', !!(st && st.historia));
    if (!st || !st.historia) return baseDraw(st, t);
    if (codigo(st.historia)) return doCodigo(st, t);
    if (!pronto()) { carregar().then(() => drawFrame(st, t)).catch(() => {}); return aviso('Carregando o 3D…'); }
    const h = compilada(st), tt = lim(t, 0, h.total - .001);
    let q;
    try { q = window.Fundo3D[desenhado(h) ? 'desenho' : 'historia'].quadro(h, tt, cv.width, cv.height); }
    catch (e) { console.warn('modo história:', e); return aviso('Este aparelho não rodou o 3D.'); }
    c.save(); c.setTransform(S, 0, 0, S, 0, 0); c.drawImage(q.canvas, 0, 0, W, H); camadas(h, q, tt); c.restore();
  };

  /* cena em JavaScript: o quadro vem de um Worker, então chega um instante depois */
  const compiladaCodigo = st => compilar(st.historia);
  function doCodigo(st, t) {
    const h = compiladaCodigo(st), tt = lim(t, 0, h.total - .001);
    const r = window.CENA3D.olhar(h, tt, cv.width, cv.height, () => drawFrame(st, t));
    erroCodigo(h, r.erro);
    if (r.erro) return aviso('Erro no código: ' + r.erro.slice(0, 40));
    if (!r.bitmap) return aviso('Carregando o 3D…');
    c.save(); c.setTransform(S, 0, 0, S, 0, 0); c.drawImage(r.bitmap, 0, 0, W, H); camadas(h, { plano: 0, golpes: [] }, tt); c.restore();
  }
  // erro no código: mostra inteiro e oferece o pedido de correção pronto para colar na IA
  let erroDito = '', botao = null;
  function erroCodigo(h, erro) {
    if (!botao) {
      botao = document.createElement('button'); botao.type = 'button'; botao.className = 'sec sm'; botao.id = 'corrigir'; botao.hidden = true; botao.textContent = 'Copiar pedido de correção para a IA';
      $('story').after(botao);
      botao.onclick = async () => {
        const pedido = `${window.CODIGO_GUIA}\n\nO código abaixo deu este erro: ${erroDito}\nCorrija e responda com os dois blocos completos.\n\n\`\`\`json\n${JSON.stringify({ historia: { estilo: 'codigo', titulo: story.historia.titulo, linhas: story.historia.linhas } })}\n\`\`\`\n\`\`\`js\n${story.historia.codigo}\n\`\`\``;
        try { await navigator.clipboard.writeText(pedido); log('Pedido copiado. Cole na IA e traga a resposta para "História em JSON".'); } catch { log('Não consegui copiar.'); }
      };
    }
    botao.hidden = !erro;
    if (erro && erro !== erroDito) { log('Erro no código da cena: ' + erro); $('advanced').open = true; }
    if (erro) erroDito = erro;
  }
  // usado na exportação: espera o quadro exato ficar pronto antes de desenhar
  async function preparar(st, t) {
    if (!st || !codigo(st.historia)) return;
    const h = compiladaCodigo(st);
    await window.CENA3D.preparar(h, lim(t, 0, h.total - .001), cv.width, cv.height);
  }

  const basePreload = preloadIcons;
  preloadIcons = async function (st) {
    if (!st || !st.historia) return basePreload(st);
    if (!codigo(st.historia)) await carregar();
  };

  /* ---------- painel: escolher o tipo de vídeo ---------- */
  const LS = 'animae.modo';
  const MODOS = {
    normal: { nome: 'Explicativo' },
    desenho: { nome: 'Desenho 3D', guia: 'DESENHO_GUIA', exemplo: 'desenho-exemplo.json', ex: 'Ex.: o rei que proibiu os relógios', dica: 'Bonecos redondos num mundo 3D com contorno preto, um plano por frase.' },
    codigo: { nome: '3D em código', guia: 'CODIGO_GUIA', exemplo: 'codigo-exemplo.json', ex: 'Ex.: como um balão levou o homem ao céu', dica: 'A IA programa a cena em JavaScript (Three.js). Roteiro e textos seguem em JSON.' },
    ese: { nome: 'E se…', guia: 'HISTORIA_GUIA', exemplo: 'historia-exemplo.json', ex: 'Ex.: E se você carregasse um sino por 10 anos?', dica: 'História em 3D com lutas, giz e vários cenários.' },
  };
  let modo = 'normal';
  try { if (MODOS[localStorage.getItem(LS)]) modo = localStorage.getItem(LS); } catch { /* sem armazenamento */ }

  function abrir(texto) {
    $('story').value = texto; $('script').value = '';
    if (typeof storyName !== 'undefined') { try { storyName = JSON.parse(texto).historia.titulo; openId = null; } catch { /* sem nome */ } }
    voiceBuf = null; FITV = null;
    if (readStory()) { $('script').value = story.historia.linhas.join('\n'); $('script').dispatchEvent(new Event('input')); show(); preloadIcons(story).then(() => drawFrame(story, Math.min(1.2, story.total - .1))); }
  }
  const s1 = document.getElementById('s1'), ideia = document.getElementById('idea');
  if (s1 && ideia) {
    const barra = document.createElement('div'); barra.className = 'seg modos'; barra.setAttribute('role', 'radiogroup'); barra.setAttribute('aria-label', 'Tipo de vídeo');
    barra.innerHTML = Object.entries(MODOS).map(([v, m]) => `<button type="button" role="radio" data-m="${v}">${m.nome}</button>`).join('');
    const extra = document.createElement('div'); extra.id = 'modoextra';
    extra.innerHTML = '<div class="muted" id="mdica"></div><div class="row"><button type="button" class="sec sm" id="hex">Ver um exemplo</button><button type="button" class="sec sm" id="hcop">Copiar pedido para outra IA</button><button type="button" class="sec sm" id="hrap" hidden>Pedido: história longa, vários cenários</button></div>';
    ($('tplh') || ideia).before(barra); $('aigo').closest('.row').after(extra);

    const exNormal = ideia.placeholder;
    const escolher = m => {
      modo = m; const M = MODOS[m], especial = m !== 'normal';
      $('hrap').hidden = m !== 'codigo';
      try { localStorage.setItem(LS, m); } catch { /* sem armazenamento */ }
      barra.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === m)));
      // o que só vale para o vídeo explicativo sai da tela nos outros modos
      const hk = $('hookon');
      for (const e of [$('tplh'), $('tpls'), $('aspfld'), $('exactl'), hk && hk.closest('label'), $('hooks'), $('aiopt'), $('fila'), $('ideas')]) if (e) e.classList.toggle('forademodo', especial);
      extra.hidden = !especial; ideia.placeholder = especial ? M.ex : exNormal; $('mdica').textContent = M.dica || '';
      for (const o of $('aisec').options) o.disabled = especial && o.value !== '30' && o.value !== '60';
      if (especial && $('aisec').selectedOptions[0].disabled) $('aisec').value = +$('aisec').value > 30 ? '60' : '30';
    };
    barra.onclick = e => { const b = e.target.closest('[data-m]'); if (b) escolher(b.dataset.m); };
    const pedido = () => `Título ou ideia: ${ideia.value.trim() || 'crie um título novo'}\nDuração: ${$('aisec').value} segundos.`;
    $('hex').onclick = async () => { if (busy) return; try { const r = await fetch(MODOS[modo].exemplo); if (!r.ok) throw new Error('arquivo não encontrado'); abrir(await r.text()); log('Exemplo carregado. Gere a voz no passo 2 e depois toque em "Gerar vídeo".'); } catch (e) { log('Não consegui abrir o exemplo: ' + e.message); } };
    $('hrap').onclick = async () => {
      const t = window.CODIGO_RAPIDA + '\n\n' + pedido().replace(/Duração:.*$/m, 'Duração: 50 segundos.');
      try { await navigator.clipboard.writeText(t); log('Pedido copiado. Cole em qualquer IA e traga a resposta inteira para "História em JSON", em Avançado.'); } catch { log('Não consegui copiar.'); }
    };
    $('hcop').onclick = async () => { const t = (window[MODOS[modo].guia] || '') + '\n\n' + pedido(); try { await navigator.clipboard.writeText(t); log('Pedido copiado. Cole em qualquer IA e traga a resposta inteira para "História em JSON", em Avançado.'); } catch { log('Não consegui copiar.'); } };
    const gerarNormal = $('aigo').onclick;
    $('aigo').onclick = async () => {
      if (modo === 'normal') return gerarNormal();
      const titulo = ideia.value.trim();
      const j = await aiCall($('aigo'), 'Escrevendo a história com a IA', '/api/ai/historia', { titulo, seconds: +$('aisec').value, estilo: modo });
      if (!j || !j.historia) return;
      abrir(JSON.stringify({ historia: j.historia }));
      if (j.publish) { showPub(j); if (window.AnimaeApp) AnimaeApp.publish(storyName, j.publish); }
      else if (window.AnimaeApp) AnimaeApp.publish(storyName);
      log(`Pronto: "${j.historia.titulo}". Agora gere a voz no passo 2.`);
    };
    escolher(modo);
  }
  // resposta de outra IA em dois blocos (JSON + JavaScript) vira um JSON só
  let esperando = 0;
  $('story').addEventListener('input', () => {
    clearTimeout(esperando);
    esperando = setTimeout(() => {
      const o = window.juntarCodigo($('story').value, $('script').value.split('\n').map(s => s.trim()).filter(Boolean));
      if (!o) return;
      abrir(JSON.stringify(o, null, 1));
      log('Código recebido: ' + o.historia.linhas.length + ' frases no roteiro. Agora gere a voz.');
    }, 400);
  });
  window.HISTORIA = { eh, converter, ajustar, compilar, preparar };
})();
