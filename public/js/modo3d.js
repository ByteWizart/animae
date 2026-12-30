/* Modo 3D: cenário, personagem e câmera em 3D de verdade, quadro a quadro. Carrega depois de criar.js e antes de canal.js. */
'use strict';
(() => {
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const lst = v => (Array.isArray(v) ? v : []);
  const num = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = (v, d) => (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v || '') ? v : d);
  const I = (tipo, x, o) => ({ tipo, x, ...o });

  // ---------- cenários prontos ----------
  const predios = [60, 250, 440, 640, 840, 1030].map((x, i) => I('predio', x, { z: 13 + (i % 2) * 2 }));
  const SETS = {
    banheiro: { parede: '#2b3a52', tipoParede: 'azulejo', chao: '#eef1f4', chao2: '#171a22', tipoChao: 'xadrez', itens: [I('escotilha', 540, { y: 600, z: 'fundo', tam: 1.1 }), I('vaso', 830, { z: 9.3, tam: 1.25 }), I('rolo', 965, { y: 1060, z: 'fundo' }), I('pia', 150, { z: 'meio' })] },
    nave: { parede: '#30384c', tipoParede: 'painel', chao: '#3a4358', tipoChao: 'liso', itens: [I('escotilha', 230, { y: 640, z: 'fundo', tam: .85 }), I('escotilha', 850, { y: 640, z: 'fundo', tam: .85 }), I('console', 870, { z: 'meio' }), I('caixa', 120, { z: 'meio' }), I('relogio', 540, { y: 300, z: 'fundo' })] },
    espaco: { ceu: ['#04030d', '#161b48'], estrelas: true, chao: false, luz: 1.15, itens: [I('planeta', 620, { y: 1900, z: 17, anim: 'rodar' }), I('nave', 420, { y: 700, z: 11.5, tam: .62, giro: 8, fogo: true, anim: 'voar', vel: .2 }), I('lua', 930, { y: 130, z: 'fundo' })] },
    controle: { parede: '#232a4d', tipoParede: 'painel', chao: '#48528c', tipoChao: 'liso', itens: [I('telao', 540, { y: 560, z: 'fundo', tam: 1.15 }), I('relogio', 540, { y: 150, z: 'fundo' }), I('console', 150, { z: 'meio' }), I('console', 930, { z: 'meio' }), I('cadeira', 330, { z: 'fundo', cor: '#3b4357' })] },
    sala: { parede: '#b8642f', tipoParede: 'ripas', chao: '#7a4a2a', tipoChao: 'madeira', itens: [I('janela', 190, { y: 600, ceu: 'noite' }), I('sofa', 800, { z: 'fundo' }), I('abajur', 90, { z: 'meio' }), I('quadro', 700, { y: 500 }), I('tapete', 540, { z: 9 }), I('planta', 990, { z: 'meio' })] },
    quarto: { parede: '#4a6fb5', tipoParede: 'ripas', chao: '#8a5530', tipoChao: 'madeira', itens: [I('janela', 820, { y: 600, ceu: 'noite' }), I('cama', 220, { z: 'fundo' }), I('estante', 950, { z: 'fundo' }), I('abajur', 90, { z: 'meio' }), I('tapete', 540, { z: 9 })] },
    parque: { ceu: ['#4f9dff', '#d9f1ff'], chao: '#5aa63c', tipoChao: 'grama', itens: [I('arvore', 90, { z: 'meio' }), I('arvore', 990, { z: 'fundo', tam: 1.15 }), I('pinheiro', 300, { z: 16 }), I('pinheiro', 780, { z: 18, tam: 1.2 }), I('nuvem', 220, { y: 300, z: 15 }), I('nuvem', 800, { y: 170, z: 17 }), I('pedra', 900, { z: 'meio' }), I('sol', 900, { y: 120, z: 19 })] },
    cidade: { ceu: ['#2a2d6e', '#ff9a6b'], chao: '#555b6b', tipoChao: 'liso', itens: [...predios, I('arvore', 60, { z: 'meio', tam: .8 }), I('lua', 850, { y: 150, z: 18 })] },
    blocos: { ceu: ['#4f9dff', '#cfeaff'], chao: '#5aa63c', chao2: '#468a2f', tipoChao: 'xadrez', itens: [I('cubo', 900, { y: 420, z: 'fundo', cor: '#ffe14a', tam: 1.3 }), I('cubo', 170, { y: 340, z: 14, cor: '#ffffff', tam: 1.2 }), I('cubo', 290, { y: 340, z: 14, cor: '#ffffff', tam: 1.2 }), I('cilindro', 130, { z: 'fundo', cor: '#7a4f2a', tam: 1.3 }), I('cubo', 130, { y: 830, z: 'fundo', cor: '#2f8f3a', tam: 2.1 }), I('cilindro', 950, { z: 'fundo', cor: '#7a4f2a', tam: 1.3 }), I('cubo', 950, { y: 830, z: 'fundo', cor: '#2f8f3a', tam: 1.9 }), I('cubo', 80, { z: 'meio', cor: '#8a5a36', tam: 1.1 }), I('cubo', 1010, { z: 'meio', cor: '#8f959c', tam: 1.2 })] },
    caverna: { parede: '#3b3f46', tipoParede: 'blocos', chao: '#3f4a42', tipoChao: 'xadrez', luz: .8, itens: [I('cubo', 100, { z: 'meio', cor: '#8f959c', tam: 1.4 }), I('cubo', 970, { z: 'meio', cor: '#8a5a36', tam: 1.3 }), I('pedra', 250, { z: 'fundo', tam: 1.4 }), I('pedra', 850, { z: 'fundo' })] },
    estudio: { parede: '#33208a', tipoParede: 'cortina', chao: '#41309a', tipoChao: 'liso', itens: [I('interrogacao', 160, { y: 560, z: 'fundo' }), I('interrogacao', 930, { y: 420, z: 'fundo', tam: .8, giro: -12 }), I('anel', 540, { y: 640, z: 'fundo', tam: 1.3 }), I('refletor', 180, { y: 90 }), I('refletor', 900, { y: 90 })] },
    loteria: { parede: '#1f6b45', tipoParede: 'cortina', chao: '#4a2b18', tipoChao: 'liso', itens: [I('globo', 850, { z: 'fundo' }), I('letreiro', 540, { y: 330, z: 'fundo', texto: 'SORTEIO' }), I('moedas', 170, { z: 'meio' }), I('estrela', 160, { y: 620 })] },
    cofre: { parede: '#2b3140', tipoParede: 'painel', chao: '#33394a', tipoChao: 'liso', itens: [I('cofre', 540, { y: 620, z: 'fundo' }), I('ouro', 160, { z: 'meio' }), I('moedas', 900, { z: 'meio', tam: 1.3 }), I('ouro', 950, { z: 'fundo' })] },
    bolas: { parede: '#5b21b6', tipoParede: 'lisa', chao: '#2e1065', tipoChao: 'liso', itens: [I('bolas', 190, { z: 'meio' }), I('bolas', 890, { z: 'meio' }), I('bolas', 540, { z: 'fundo', tam: 1.3 }), I('estrela', 200, { y: 420 }), I('estrela', 880, { y: 420 })] },
    laboratorio: { parede: '#cfe8ee', tipoParede: 'azulejo', chao: '#8fb3bd', tipoChao: 'xadrez', itens: [I('armario', 800, { z: 'fundo' }), I('prateleira', 220, { y: 560 }), I('prateleira', 220, { y: 760 }), I('mesa', 130, { z: 'meio' }), I('frasco', 130, { y: 1090, z: 'meio' }), I('planta', 990, { z: 'meio' })] },
  };
  const BY_SCENERY = { room: 'sala', kitchen: 'sala', cafe: 'sala', classroom: 'sala', hills: 'parque', park: 'parque', forest: 'parque', mountains: 'parque', farm: 'parque', sunset: 'parque', sky: 'parque', jungle: 'parque', city: 'cidade', street: 'cidade', nightcity: 'cidade', rooftop: 'cidade', space: 'espaco', lunar: 'espaco', mars: 'espaco', spaceship: 'nave', subway: 'nave', cyber: 'controle', office: 'controle', lab: 'laboratorio', cave: 'caverna' };
  // objetos 2D que viram objetos 3D: [tipo, largura natural, fica no chão]
  const PROP3D = { pig: ['porco', 1.3], cat: ['gato', .8], bomb: ['bomba', .9], box: ['caixa', .95], money: ['moedas', 1.3], coin: ['moedas', 1.3], sofa: ['sofa', 2.8, 1], bed: ['cama', 2, 1], table: ['mesa', 2, 1], desk: ['mesa', 2, 1], chair: ['cadeira', .9, 1], plant: ['planta', 1.1, 1], lamp: ['abajur', 1, 1], door: ['porta', 1.5, 1], tv: ['tv', 1.9, 1], tree: ['arvore', 2.2, 1], pine: ['pinheiro', 1.8, 1], cloud: ['nuvem', 2.2], sun: ['sol', 1.4], moon: ['lua', 1.3], window: ['janela', 2.3], shelf: ['prateleira', 1.9], frame: ['quadro', 1] };
  const PROPANIM = { float: 'flutuar', spin: 'girar', bounce: 'pular', shake: 'tremer', swing: 'balancar', wobble: 'balancar', pulse: 'pulsar', jelly: 'pulsar', beat: 'pulsar', fall: 'cair' };

  function fromProp(p) {
    const m = PROP3D[p.type]; if (!m) return null;
    const [tipo, natural, floor] = m, s = num(p.s, 200), d = floor ? 10.2 : 9;
    // mesma composição do desenho 2D: posição e tamanho na escala em que o boneco é montado
    const x = 540 + (num(p.x, 540) - 540) * .0029 * 2400 / d;
    const it = { tipo, x, z: d, tam: cl(s * .0027 / natural, .2, 3), giro: num(p.rot, 0), at: num(p.at, 0) };
    if (!floor) { const alto = 1.3 + (960 - num(p.y, 640)) * .0026 - s * .0012; it.y = (1.5 - alto) * 2400 / d + 900; }
    if (p.end !== undefined) it.fim = +p.end;
    if (PROPANIM[p.anim]) it.anim = PROPANIM[p.anim];
    if (hex(p.color)) it.cor = p.color;
    return it;
  }

  // ---------- quando usar e qual cenário ----------
  const LS = 'modo3d';
  let auto = true;
  try { auto = localStorage.getItem(LS) !== '0'; } catch { /* sem armazenamento */ }
  const on = st => {
    const m = st && st.style && st.style.modo;
    if (m === '3d') return true;
    if (m === '2d') return false;
    return auto && lst(st && st.scenes).some(s => lst(s && s.actors).some(a => a && a.mascote));
  };
  function specFor(st, s) {
    const custom = (st && st.style && obj(st.style.fundos)) ? st.style.fundos : {};
    const pick = (v, depth = 0) => {
      if (obj(v)) { const base = v.base && depth < 2 ? pick(v.base, depth + 1) : null; return base ? { ...base, ...v, base: undefined, itens: [...lst(base.itens), ...lst(v.itens)] } : v; }
      if (typeof v !== 'string' || !v) return null;
      if (Object.prototype.hasOwnProperty.call(custom, v)) return pick(custom[v], depth + 1);
      return Object.prototype.hasOwnProperty.call(SETS, v) ? SETS[v] : null;
    };
    const v = s.cenario ?? s.bgimg ?? s.fundo;
    if (typeof v === 'string' && /^(https?:|data:|blob:|\/)|\.(jpe?g|png|webp)$/i.test(v)) return null; // foto de fundo: fica em 2D
    return pick(v) || SETS[BY_SCENERY[s.scenery]] || SETS.estudio;
  }

  // ---------- personagem ----------
  const ROUPA = { suit: '#25346b', hoodie: '#c0453b', leather: '#2b2b33', shirt: '#f2f2f2', blazer: '#7a3b66', dress: '#d6408a', lab: '#f4f6f8', police: '#27418f', chef: '#f4f6f8', tux: '#1f1f28', jacket: '#2f6f73', astronaut: '#e8ecf2', ninja: '#23232c', pajama: '#8fb6ff', raincoat: '#ffc933', armor: '#8d99a6', robe: '#6a3fa0', tank: '#e8e8e8', scrubs: '#3bb39b', sweater: '#b5523b', stripe: '#3b6fd9', hawaii: '#f07f1a', vest: '#5b4636', overalls: '#3f63b5', cape: '#b32d3f', jersey: '#1f9d55' };
  function lookOf(a) {
    if (a.mascote) return { mascote: true, cor: '#6c3ff5', pele: '#ffd9b3', cabelo: '#ff8a1f', calca: '#2b2460', sapato: '#ffffff', oculos: true };
    const cor = hex(a.color, ROUPA[a.outfit] || '#e6e6ee');
    return { cor, gola: cor, pele: hex(skinOf(a), '#f7e2d0'), cabelo: hex(a.hairc, a.hair === 'grey' ? '#b9b9c4' : '#4a3425'), tipo: a.hair || 'none', calca: hex(a.pants, '#2a2a36'), sapato: hex(a.shoes, '#1d1a26'), oculos: !!a.glasses, chapeu: a.hat || '', chapeuCor: hex(a.hatc, '#e23b3b') };
  }
  const U = .22; // um "u" do desenho 2D (1/10 da altura) em unidades do boneco 3D
  function actorState(a, i, t, giroCam) {
    if (t < (a.at || 0) || (a.end !== undefined && t > a.end)) return null;
    const pp = track(a, t), B = bodyOf(a), upx = Math.max(10, (a.h || 460) * B.sc / 10);
    // as mesmas poses e a mesma passagem suave entre elas que o desenho 2D usa
    const ks = [{ t: 0, anim: a.anim || 'idle', mood: a.mood, look: a.look }, ...lst(a.seq).filter(q => q && typeof q === 'object')].sort((p, q) => (+p.t || 0) - (+q.t || 0));
    let k = 0, mood0 = null, look = a.look || 0;
    ks.forEach((q, n) => { if (t >= q.t) { k = n; if (q.mood) mood0 = q.mood; if (q.look !== undefined) look = q.look; } });
    const cu = ks[k], pv = ks[k - 1], w = pv ? eio((t - cu.t) / .3) : 1, fix = n => (LOCO.has(n) && !pp.mv ? 'idle' : (n === 'idle' && pp.mv && !a.still ? 'walk' : n));
    const an = fix(cu.anim || 'idle'), talking = !!(a.talk && t >= a.talk[0] && t <= a.talk[1]);
    let o = pose2(an, t, upx, pp.mv, pp.dist, talking, t - cu.t);
    if (pv && w < 1) { const p0 = pose2(fix(pv.anim || 'idle'), t, upx, pp.mv, pp.dist, talking, t - pv.t), mix = {}; for (const n in o) mix[n] = typeof o[n] === 'number' ? lerp(p0[n], o[n], w) : o[n]; o = mix; }
    const s = cl((a.h || 460) * B.sc / 560 * .9, .4, 1.6);
    const x = (pp.x - 540) * .0029, z = -8.6 + cl((pp.y - 1500) / 600, -1.4, .6);
    const pose = { ...o, bob: o.bob / upx * U, sx: cl(x + o.sx / upx * U * s, -1.05, 1.05) - x, lift: o.lift * U }; // sem sair da tela
    let mood = mood0 || o.mood || 'smile'; if (mood === 'happy') mood = 'smile'; if (mood === 'sad') mood = 'worry';
    const walking = pp.mv && !a.still && LOCO.has(an);
    const grow = back((t - (a.at || 0)) / .45);
    return {
      id: i, x, z, s: s * (a.at ? grow : 1), look: lookOf(a), pose, andando: walking,
      rotY: walking ? pp.dir * 1.25 : (a.flip ? -.22 : 0) + (x > .35 ? -.16 : x < -.35 ? .16 : 0) + giroCam * .6,
      face: { mood, olhar: cl(look + (o.lkk || 0), -1, 1), falando: talking, boca: talking ? mouthOpen(t) : 0, fechado: o.cl > .5, piscar: (t + i * 1.3) % 3.4 < .13, choro: o.tear > 0 || mood === 'cry', tempo: t },
    };
  }

  // ---------- câmera ----------
  // [distância, giro em graus, altura da câmera, altura para onde olha] no começo e no fim do plano
  const PLANOS = {
    geral: [[8.6, 0, 2.3, 1.25], [7.6, 0, 2.2, 1.25]], medio: [[6.5, -5, 1.8, 1.3], [5.7, 4, 1.75, 1.35]],
    close: [[4.1, 6, 1.9, 1.75], [3.6, -3, 1.85, 1.78]], rosto: [[3.2, 0, 1.85, 1.8], [2.8, 0, 1.82, 1.8]],
    orbita: [[6.4, -28, 2, 1.3], [6, 26, 1.9, 1.35]], aproximar: [[8.4, 0, 2.3, 1.25], [4.6, 0, 1.85, 1.6]],
    afastar: [[4.2, 0, 1.8, 1.65], [8.2, 0, 2.3, 1.25]], baixo: [[6, -14, .35, 1.45], [5.4, -6, .45, 1.5]],
    cima: [[7.4, 14, 4.6, .95], [6.6, 4, 4.2, 1]], lateral: [[6.6, 34, 1.8, 1.3], [6, 14, 1.8, 1.35]],
  };
  const AUTO = [['medio', 'close'], ['orbita', 'medio'], ['lateral', 'close'], ['baixo', 'medio'], ['aproximar', 'rosto'], ['geral', 'medio']];
  function shots(s, i, dur) {
    const cam = s.camera;
    const norm = q => (typeof q === 'string' ? { tipo: q } : q);
    if (typeof cam === 'string') return [{ t: 0, tipo: cam }];
    if (Array.isArray(cam) && cam.length) return cam.map(norm).filter(obj).sort((a, b) => num(a.t, 0) - num(b.t, 0));
    if (obj(cam)) return [{ t: 0, ...cam }];
    const pair = AUTO[i % AUTO.length]; // sem "camera" no JSON: planos que se alternam, com um corte no meio das cenas longas
    return dur >= 4 ? [{ t: 0, tipo: pair[0] }, { t: dur * .55, tipo: pair[1] }] : [{ t: 0, tipo: pair[0] }];
  }
  const PAINEIS = new Set(['chat', 'chart', 'checklist', 'counter', 'headline', 'notification', 'callout', 'codewin', 'browser', 'podium', 'steps', 'calendar', 'clock', 'stamp']);
  function camera(s, i, t, actors) {
    // com um painel na tela (conversa, gráfico...), a câmera não chega perto nem tira o boneco do lugar dele
    const painel = lst(s._3d.src.props).some(p => p && PAINEIS.has(p.type) && t >= (p.at || 0) - .2);
    const objetos = lst(s._3d.src.props).some(p => p && PROP3D[p.type]); // objetos ao lado do boneco: mantém a composição
    const dur = Math.max(.1, s.t1 - s.t0), list = shots(s._3d.src, i, dur);
    let n = 0; list.forEach((q, k) => { if (t >= num(q.t, 0)) n = k; });
    const q = list[n], t0 = num(q.t, 0), t1 = n + 1 < list.length ? num(list[n + 1].t, dur) : dur;
    const u = eio(cl((t - t0) / Math.max(.1, t1 - t0), 0, 1)) * .75 + cl((t - t0) / Math.max(.1, t1 - t0), 0, 1) * .25;
    const base = PLANOS[q.tipo] || PLANOS.medio;
    const end = (side, from) => [num(side && side.dist, from[0]), num(side && side.giro, from[1]), num(side && side.altura, from[2]), num(side && side.olhar, from[3])];
    const a = end(q.de || q, base[0]), b = end(q.ate || q, base[1]);
    let [dist, giro, alt, olhar] = a.map((v, k) => lerp(v, b[k], u));
    if (painel || objetos) { dist = Math.max(dist, painel ? 6.4 : 5.8); giro *= .3; olhar = Math.min(olhar, 1.35); }
    dist = cl(dist, 2, 14); giro = cl(giro, -40, 40) * Math.PI / 180;
    const near = dist < 4.6 && !painel && !objetos ? (actors.filter(p => p.face.falando)[0] || actors[0]) : null;
    const mx = p => p.x + (p.pose.sx || 0);
    const tx = near ? mx(near) : actors.length ? actors.reduce((v, p) => v + mx(p), 0) / actors.length * (painel || objetos ? .15 : .75) : 0;
    const tz = near ? near.z : -8.6;
    if (near) olhar = olhar * near.s + (1 - near.s) * .2;
    for (const p of lst(s._3d.src.punch)) { const k = (t - p.t) / .4; if (k > 0 && k < 1) dist *= 1 - cl(num(p.z, .12) * 1.6, 0, .4) * Math.sin(k * Math.PI); }
    if (ASP === '16:9') { alt = lerp(alt, olhar, .2); }
    const pos = [tx + Math.sin(giro) * dist + Math.sin(t * 1.3) * .03, alt + Math.sin(t * 1.9) * .018, tz + Math.cos(giro) * dist];
    const alvo = [tx, olhar, tz];
    const shk = lst(s._3d.src.shakes).concat(s._3d.src.shake ? [{ t: 0, dur: +s._3d.src.shake, amp: 1 }] : []);
    for (const h of shk) { const d = (h && h.dur) || .4; if (h && t >= h.t && t < h.t + d) { const k = (1 - (t - h.t) / d) * cl(num(h.amp, 1), 0, 30) * .006; pos[0] += Math.sin(t * 90) * k; pos[1] += Math.cos(t * 77) * k; alvo[0] += Math.cos(t * 83) * k * .5; } }
    return { pos, alvo, fov: ASP === '16:9' ? 31 : 45, giro };
  }

  let ST = null, last = null;
  function options(s, t) {
    const i = s._3d.i, src = s._3d.src, spec0 = specFor(ST, s);
    if (!spec0) return null;
    const extra = [...lst(src.objetos), ...lst(src.props).map(p => p && fromProp(p)).filter(Boolean)];
    const spec = extra.length ? { ...spec0, itens: [...lst(spec0.itens), ...extra].slice(0, 48) } : spec0;
    const list = lst(src.actors).filter(Boolean);
    const pre = list.map((a, k) => actorState(a, k, t, 0));
    const cam = camera(s, i, t, pre.filter(Boolean));
    const actors = [], refs = [];
    list.forEach((a, k) => { const st = pre[k] && actorState(a, k, t, cam.giro); if (st) { actors.push(st); refs.push(a); } });
    // gravação em 3D: a resolução do vídeo, limitada a 1080x1920
    return { key: JSON.stringify(spec), spec, t, w: cv.width, h: cv.height, cam, actors, refs };
  }

  // ---------- ligação com o motor ----------
  let libP = null;
  const lib = () => (window.Fundo3D ? Promise.resolve() : libP || (libP = new Promise((ok, no) => {
    const e = document.createElement('script'); e.src = 'vendor/fundo3d.js'; e.onload = ok; e.onerror = () => { libP = null; no(new Error('não carregou o motor 3D')); }; document.head.appendChild(e);
  })));
  let broken = false;
  const ready = () => !broken && !!(window.Fundo3D && window.Fundo3D.vivo);
  const convert = (st, s, i) => {
    if (!specFor(st, s)) return s;
    const props = lst(s.props).filter(p => p && !PROP3D[p.type]);
    const cs = (st.style && st.style.caption) ? s.cs : { size: ASP === '16:9' ? 62 : 84, y: ASP === '16:9' ? .86 : .71, ...(s.cs || {}) };
    const out = { ...s, props, cs, cam: { z0: 1, z1: 1 }, shake: 0, shakes: [], punch: [], _3d: { i, src: s } };
    if (s._from) out._from = convert(st, s._from, i);
    return out;
  };

  const baseScenery = scenery;
  scenery = function (s, t) {
    if (!s._3d || !ready()) return baseScenery(s, t);
    try {
      const o = options(s, t), r = window.Fundo3D.vivo.frame(o);
      last = { refs: o.refs, pts: r.pts };
      c.save(); c.setTransform(S, 0, 0, S, 0, 0); c.drawImage(r.canvas, 0, 0, W, H); c.restore();
    } catch (e) {
      console.warn('modo 3D:', e); broken = true; last = null;
      log('Este aparelho não conseguiu rodar o modo 3D; usei o desenho 2D.');
      baseScenery(s, t);
    }
  };

  const baseFigure = figure;
  figure = function (a, t) {
    if (!CUR || !CUR._3d || !ready() || !last) return baseFigure(a, t);
    const k = last.refs.findIndex(q => q.x === a.x && q.y === a.y && q.h === a.h);
    if (k < 0) return;
    const p = last.pts[k], feet = p.pes[1] * H, top = p.topo[1] * H, u = Math.max(8, (feet - top) / 11);
    c.save(); c.setTransform(S, 0, 0, S, 0, 0);
    if (a.hold) holdItem(a.hold, [p.maoD[0] * W, p.maoD[1] * H], u, a.holdT);
    if (a.holdL) holdItem(a.holdL, [p.maoE[0] * W, p.maoE[1] * H], u, a.holdLT);
    bubbles(a, p.topo[0] * W, top + 12.8 * u - u * 2, u, t);
    if (a.tag) nameTag(a, p.pes[0] * W, feet, u * .8);
    c.restore();
  };

  const baseDraw = drawFrame;
  drawFrame = function (st, t) {
    ST = st;
    if (!on(st)) return baseDraw(st, t);
    if (!ready() && !broken) lib().catch(() => {});
    if (!ready()) return baseDraw(st, t);
    baseDraw({ ...st, scenes: st.scenes.map((s, i) => convert(st, s, i)) }, t);
  };

  const basePreload = preloadIcons;
  preloadIcons = async function (st) {
    await basePreload(st);
    if (!on(st)) return;
    try {
      await lib();
      ST = st; broken = false;
      // monta cada cenário antes de gravar, para não engasgar na troca de cena
      const scenes = lst(st.scenes);
      for (let i = 0; i < scenes.length && i < 14 && ready(); i++) {
        if (!scenes[i] || !lst(scenes[i].actors).length) continue;
        const s = convert(st, scenes[i], i); if (!s._3d) continue;
        CUR = s; window.Fundo3D.vivo.frame(options(s, 0));
      }
    } catch (e) { console.warn('modo 3D:', e); broken = true; log('Este aparelho não conseguiu rodar o modo 3D; usei o desenho 2D.'); }
  };

  // ---------- botão na tela ----------
  setTimeout(() => {
    const ref = document.getElementById('cmarca');
    if (!ref) return;
    const row = document.createElement('label'); row.className = 'chk';
    row.innerHTML = '<input type="checkbox" id="c3d"> Vídeo em 3D: personagem e câmera se movendo no cenário';
    ref.closest('label').before(row);
    const box = document.getElementById('c3d'); box.checked = auto;
    box.onchange = async () => {
      auto = box.checked; try { localStorage.setItem(LS, auto ? '1' : '0'); } catch { /* sem armazenamento */ }
      if ((typeof busy !== 'undefined' && busy) || !readStory()) return;
      await preloadIcons(story); drawFrame(story, Math.min(story.total * .2, story.total - .01));
    };
  }, 0);
  window.MODO3D = { SETS, on };
})();
