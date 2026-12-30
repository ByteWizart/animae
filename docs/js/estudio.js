/* Estúdio: ganchos antes de animar, editor com o dedo, banco de imagens, fila de vídeos e textos para publicar.
   Carregado depois do script do index.html e usa as mesmas variáveis (story, drawFrame, readStory...). */
(function () {
  'use strict';
  const el = (tag, html, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const x = esc2;
  const call = async (url, data) => { const r = await (data ? jpost(url, data) : fetch(url)); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Erro ' + r.status); return j; };

  document.head.appendChild(el('style', `
.hk{display:flex;flex-direction:column;gap:8px}
.page .hk button.pick{display:block;text-align:left;width:100%;white-space:normal;height:auto;padding:12px 14px;line-height:1.45}
.hk small{display:block;color:var(--muted);font-weight:500}
.tl{display:flex;gap:4px;width:100%}.page .tl button{min-width:0;padding:4px 0;min-height:36px;font-size:13px}
.page .tl button[aria-current=true]{background:var(--accent);color:#fff}
.page #edtime,.page #edsize{width:100%}
.medg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.page .medg button{padding:4px;aspect-ratio:1;overflow:hidden;background:var(--panel2);position:relative}
.medg img{width:100%;height:100%;object-fit:contain;display:block}
.page textarea#qtext{min-height:110px}
.page.editing #cv{touch-action:none;cursor:grab}
@media(max-width:900px){.page.editing .stage{position:sticky;top:52px;z-index:25;background:var(--bg);padding:6px 0;max-width:none}.page.editing .stage .phone{width:min(100%,calc(42vh * 9 / 16 + 16px));margin:0 auto}.page.editing .stage .muted{display:none}}
`));

  /* ---------- imagens do banco no vídeo ---------- */
  const PICS = new Map();
  function pic(src) {
    let e = PICS.get(src);
    if (!e) { e = { img: new Image(), ok: false, fail: false }; e.img.onload = () => { e.ok = true; }; e.img.onerror = () => { e.fail = true; }; e.img.src = src; PICS.set(src, e); }
    return e;
  }
  // a foto acompanha o estilo do vídeo: mesma moldura com traço dos personagens e um filtro de cor
  const FILT = { cartoon: 'saturate(1.25) contrast(1.08)', sketch: 'grayscale(1) contrast(1.25) brightness(1.08)', comic: 'saturate(1.5) contrast(1.25)', noir: 'grayscale(1) contrast(1.4)', neon: 'saturate(1.4) contrast(1.1)', retro: 'sepia(.35) saturate(1.2)', pixel: 'saturate(1.3)', blueprint: 'grayscale(1) contrast(1.1)', pastel: 'saturate(.8) brightness(1.12)', vintage: 'sepia(.75) contrast(1.05)' };
  PX.photo = (p, s) => {
    if (!/^\/api\/media\/file\/[a-f0-9]{40}\.(png|jpg|webp)$/.test(p.src || '')) return;
    const e = pic(p.src); if (!e.ok) return;
    let w = s, h = s * e.img.height / Math.max(1, e.img.width);
    if (h > s * 1.6) { w = w * s * 1.6 / h; h = s * 1.6; }
    const look = (CUR && CUR.look) || (story.style || {}).look || DEFLOOK;
    if (p.frame !== false) rr(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, '#fff', 28);
    c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, p.frame !== false ? 18 : 0); if (p.frame !== false) c.clip();
    c.filter = FILT[look] || 'none'; c.imageSmoothingEnabled = look !== 'pixel'; c.drawImage(e.img, -w / 2, -h / 2, w, h); c.restore();
  };
  // fundo 3D: "bgimg" na cena é o nome de um cenário pronto (pasta bg/) ou uma imagem do banco
  const BGS = { estudio: 'Estúdio Fala Curioso', sala: 'Sala com fogos', loteria: 'Estúdio de sorteio', cofre: 'Cofre com ouro', bolas: 'Bolas numeradas', laboratorio: 'Laboratório' };
  const bgSrc = v => BGS[v] ? 'bg/' + v + '.jpg' : /^\/api\/media\/file\/[a-f0-9]{40}\.(png|jpg|webp)$/.test(v || '') ? v : '';
  const TONED = new Map();
  function toned(e, src, look) {
    if (look === 'cartoon' || !FILT[look]) return e.img;
    const k = src + '|' + look; let q = TONED.get(k);
    if (!q) { q = document.createElement('canvas'); q.width = e.img.width; q.height = e.img.height; const g = q.getContext('2d'); g.filter = FILT[look]; g.drawImage(e.img, 0, 0); TONED.set(k, q); }
    return q;
  }
  const baseScenery = scenery;
  scenery = function (s, t) {
    const src = bgSrc(s.bgimg), e = src && pic(src);
    if (!e || !e.ok) return baseScenery(s, t);
    // cobre a tela com 20% de folga para a câmera poder aproximar e tremer sem mostrar borda
    const k = Math.max(W * 1.2 / e.img.width, H * 1.2 / e.img.height), w = e.img.width * k, h = e.img.height * k;
    c.drawImage(toned(e, src, s.look || (story.style || {}).look || DEFLOOK), (W - w) / 2, (H - h) / 2, w, h);
  };
  const basePreload = preloadIcons;
  preloadIcons = async function (st) {
    await basePreload(st);
    const list = [];
    arr(st && st.scenes).forEach(sc => { const b = sc && bgSrc(sc.bgimg); if (b) list.push(pic(b)); });
    arr(st && st.scenes).forEach(sc => arr(sc && sc.props).forEach(p => { if (p && p.type === 'photo' && p.src) list.push(pic(p.src)); }));
    await Promise.all(list.map(e => (e.ok || e.fail) ? 0 : new Promise(res => { const t = setTimeout(res, 12000), f = () => { clearTimeout(t); res(); }; e.img.addEventListener('load', f); e.img.addEventListener('error', f); })));
  };

  /* ---------- créditos do que foi usado (licenças) ---------- */
  const SETS = { noto: 'Noto Emoji (Apache 2.0)', 'fluent-emoji-flat': 'Fluent Emoji, Microsoft (MIT)', 'flat-color-icons': 'Flat Color Icons (MIT)', twemoji: 'Twemoji (CC BY 4.0)', openmoji: 'OpenMoji (CC BY-SA 4.0)' };
  function credits(st) {
    const out = new Set();
    arr(st && st.scenes).forEach(sc => arr(sc && sc.props).forEach(p => {
      if (!p) return;
      if (p.type === 'photo' && p.credit) out.add(p.credit);
      if (p.type === 'icon' && p.id) { const s = SETS[String(p.id).split(':')[0]]; if (s) out.add('Ícones: ' + s); }
    }));
    return [...out];
  }
  const creditOf = m => [m.title ? '"' + m.title + '"' : 'Imagem', m.author, m.source, m.license].filter(Boolean).join(', ');

  /* ---------- textos para publicar, com um toque ---------- */
  let lastPub = null, lastHook = '';
  const baseShowPub = showPub;
  showPub = function (j) {
    baseShowPub(j);
    const p = j.publish || {}; lastPub = p;
    const box = $('pub'); if (!p.titles && !p.description) return;
    const title = (p.titles && p.titles[0]) || j.title || '', tags = (p.hashtags || []).join(' ');
    const text = net => {
      const cr = credits(story), extra = cr.length ? '\n\nCréditos: ' + cr.join(' | ') : '';
      if (net === 'youtube') return title + '\n\n' + (p.description || '') + '\n\n' + (/#shorts/i.test(tags) ? tags : (tags + ' #shorts').trim()) + extra;
      if (net === 'tiktok') return (title + ' ' + tags).trim() + extra;
      if (net === 'instagram') return title + '\n\n' + (p.description || '') + '\n.\n' + tags + extra;
      return title + '\n\n' + (p.description || '') + '\n\n' + tags + extra;
    };
    const row = el('div', '<h3>Copiar pronto para</h3>' + [['tudo', 'Copiar tudo'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['instagram', 'Instagram']].map(a => `<button type="button" class="sec" data-net="${a[0]}">${a[1]}</button>`).join(''));
    row.onclick = e => { const b = e.target.closest('[data-net]'); if (b) copyTxt(text(b.dataset.net)); };
    box.prepend(row);
  };
  window.AnimaeExtra = () => ({ hook: lastHook, credits: credits(story).join('\n') });

  /* ---------- 3 ganchos antes de animar ---------- */
  const hookChk = el('label', '<input type="checkbox" id="hookon" checked>Escolher entre 3 ganchos antes de animar', 'chk');
  $('exactl').after(hookChk);
  const hookBox = el('div', '', 'hk'); hookBox.id = 'hooks'; hookChk.after(hookBox);
  try { $('hookon').checked = localStorage.getItem('animae.hookon') !== '0'; } catch {}
  $('hookon').onchange = () => { try { localStorage.setItem('animae.hookon', $('hookon').checked ? '1' : '0'); } catch {} hookBox.innerHTML = ''; };

  async function generate(idea, hook) {
    const h = hook ? `Fala: "${hook.line}". Texto na tela: "${hook.screen}". Abertura: ${hook.scene}` : '';
    const j = await aiCall($('aigo'), 'Gerando roteiro e história com a IA', '/api/ai/generate', { idea, hook: h, ...aiOpts() });
    if (!j) return null;
    lastHook = hook ? hook.line : '';
    if ([20, 30, 45, 60].includes(+j.seconds)) $('aisec').value = String(j.seconds);
    applyAI(j); showPub(j);
    if (window.AnimaeApp) AnimaeApp.publish(storyName, j.publish);
    log(`Pronto: "${j.title}" (${+j.story.total.toFixed(1)} s, ${j.story.scenes.length} cenas).\nAgora gere a voz no passo 2.` + (j.notice ? '\n' + j.notice : ''));
    return j;
  }
  async function bestHooks() {
    if (!window.AnimaeApp) return [];
    try {
      const list = await call('/api/app/videos');
      return list.filter(v => v.hook && v.stats && v.stats.views > 0).sort((a, b) => (b.stats.shares / b.stats.views) - (a.stats.shares / a.stats.views)).slice(0, 3).map(v => v.hook);
    } catch { return []; }
  }
  const baseGo = $('aigo').onclick;
  $('aigo').onclick = async () => {
    const idea = $('idea').value.trim();
    if (idea.length < 8 || !$('hookon').checked) { lastHook = ''; return baseGo(); }
    hookBox.innerHTML = '';
    const j = await aiCall($('aigo'), 'Criando 3 ganchos', '/api/ai/hooks', { idea, best: await bestHooks(), ...aiOpts() });
    if (!j) return;
    hookBox.innerHTML = '<div class="muted">Toque no gancho que o vídeo deve usar. Para testar outro depois, toque nele de novo.</div>' +
      j.hooks.map((h, i) => `<button type="button" class="sec pick" data-h="${i}"><b>${x(h.line)}</b><small>${x([h.type, h.screen].filter(Boolean).join(' · '))}</small><small>${x(h.scene)}</small></button>`).join('');
    hookBox.onclick = async e => { const b = e.target.closest('[data-h]'); if (b && !busy) await generate($('idea').value.trim(), j.hooks[+b.dataset.h]); };
    log('Escolha um dos ganchos.');
  };

  /* ---------- editor ---------- */
  const ed = el('details', `<summary>Editar o vídeo: tempo, posição, tamanho, imagens e cenas</summary><div class="in">
<input type="range" id="edtime" min="0" max="1000" value="0" aria-label="Linha do tempo">
<div class="tl" id="edtl" role="group" aria-label="Cenas"></div>
<div class="muted" id="edinfo">Toque em um personagem ou objeto na prévia e arraste.</div>
<div id="edsel" hidden><label class="fld">Tamanho<input type="range" id="edsize" min="40" max="1200"></label>
<div class="row"><button type="button" class="sec sm" id="eddup">Duplicar</button><button type="button" class="sec sm" id="edflip">Virar</button><button type="button" class="sec sm" id="eddel">Apagar</button></div></div>
<label class="fld">Fundo desta cena<select id="edbg"></select></label>
<label class="fld">Legenda desta cena<textarea id="edcap" rows="2"></textarea></label>
<label class="fld">Título na tela<input type="text" id="edtitle" maxlength="30"></label>
<label class="fld">Refazer só esta cena (a IA mantém a fala e o tempo)<input type="text" id="edask" maxlength="600" placeholder="Ex.: aproxime no rosto e afaste os personagens"></label>
<div class="row"><button type="button" class="sec" id="edredo" data-cost="refine">Refazer a cena</button><button type="button" class="sec" id="edundo">Desfazer</button></div>
<details class="more" id="med"><summary>Adicionar imagem, ícone ou item de jogo</summary><div class="in">
<div class="row"><label class="fld">Fonte<select id="msrc"><option value="openmoji">OpenMoji (traço preto)</option><option value="iconify">Iconify (colorido)</option><option value="pexels">Pexels (fotos)</option><option value="pixabay">Pixabay (fotos e desenhos)</option><option value="lib">Minhas imagens</option></select></label>
<label class="fld grow">Procurar<input type="text" id="mq" maxlength="60" placeholder="ícones: em inglês (rocket)"></label><button type="button" class="sec" id="mgo">Buscar</button></div>
<label class="chk"><input type="checkbox" id="masbg"> Usar a imagem tocada como fundo da cena</label>
<div class="medg" id="mres"></div><div class="muted" id="mmsg"></div>
<div class="row"><label class="fld">Itens do Kenney (kenney.nl, CC0)<input type="file" id="mkenney" accept="image/png,image/jpeg,image/webp" multiple></label>
<label class="fld">Imagem sua<input type="file" id="mown" accept="image/png,image/jpeg,image/webp" multiple></label></div>
<details class="more"><summary>Chaves do Pexels e do Pixabay</summary><div class="in">
<label class="fld">Chave do Pexels<input type="password" id="kpex" autocomplete="off"></label><label class="fld">Chave do Pixabay<input type="password" id="kpix" autocomplete="off"></label>
<div class="row"><button type="button" class="sec sm" id="ksave">Salvar chaves</button></div><div class="muted" id="kst"></div></div></details></div></details></div>`, 'more');
  $('extras').before(ed);

  let sel = null, time = 0, drag = null;
  const scenes = () => arr(story.scenes);
  const sceneAt = t => { const s = scenes(); let i = s.findIndex(q => t >= q.t0 && t < q.t1); return i < 0 ? s.length - 1 : i; };
  const cur = () => scenes()[sceneAt(time)];
  const local = () => Math.max(0, time - cur().t0);
  function remember() {
    const s = hsnap();
    if (!hsame(s, UNDO[UNDO.length - 1])) { UNDO.push(s); if (UNDO.length > 12) UNDO.shift(); }
    REDO.length = 0; hUI();
  }
  function anchor(o, isActor) { // ponto central do elemento e raio de toque, em coordenadas do desenho
    const tt = local(); CUR = cur();
    if (isActor) { const p = track(o, tt), h = (o.h || 460) * bodyOf(o).sc * (o.floor === false ? 1 : dS(p.y)); return { x: p.x, y: p.y - h / 2, r: h / 2 }; }
    const s = o.s || 200, onFloor = FLOOR.has(o.type);
    return { x: o.x, y: onFloor ? o.y - s / 2 : o.y, r: Math.max(70, s / 2) };
  }
  function paint() {
    if (busy || !scenes().length) return;
    drawFrame(story, Math.min(time, story.total - .01));
    if (!sel || sel.scene !== sceneAt(time) || !CAMM) return;
    const a = anchor(sel.o, sel.actor);
    c.save(); c.setTransform(CAMM); c.strokeStyle = '#fff'; c.lineWidth = 8; c.setLineDash([24, 18]); c.beginPath(); c.arc(a.x, a.y, a.r, 0, 7); c.stroke(); c.strokeStyle = '#5e38e8'; c.lineDashOffset = 21; c.stroke(); c.restore();
  }
  function select(o, actor) {
    sel = o ? { o, actor, scene: sceneAt(time) } : null;
    $('edsel').hidden = !sel;
    if (sel) $('edsize').value = Math.round(actor ? (o.h || 460) : (o.s || 200));
    $('edinfo').textContent = sel ? 'Selecionado: ' + (actor ? (o.tag || 'personagem') : o.type) + '. Arraste na prévia ou mude o tamanho.' : 'Toque em um personagem ou objeto na prévia e arraste.';
    paint();
  }
  function timeline() {
    $('edtl').innerHTML = scenes().map((s, i) => `<button type="button" class="sec sm" style="flex:${Math.max(.2, s.t1 - s.t0)}" data-i="${i}">${i + 1}</button>`).join('');
    syncScene();
  }
  function syncScene() {
    const i = sceneAt(time), s = cur(); if (!s) return;
    $('edtl').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === i ? 'true' : 'false'));
    $('edtime').value = Math.round(time / Math.max(.01, story.total) * 1000);
    $('edbg').innerHTML = '<option value="">Desenho do cenário</option>' + Object.entries(BGS).map(([v, t]) => `<option value="${v}">3D: ${t}</option>`).join('') + (s.bgimg && !BGS[s.bgimg] ? `<option value="${typeof s.bgimg === 'string' ? x(s.bgimg) : '__json'}">${typeof s.bgimg === 'string' && s.bgimg.startsWith('/') ? 'Imagem escolhida' : 'Fundo criado no JSON'}</option>` : '');
    $('edbg').value = typeof s.bgimg === 'object' && s.bgimg ? '__json' : s.bgimg || '';
    if (document.activeElement !== $('edcap')) $('edcap').value = s.caption || '';
    if (document.activeElement !== $('edtitle')) $('edtitle').value = (s.title && s.title.t) || '';
  }
  function goTime(t) { const before = sceneAt(time); time = Math.max(0, Math.min(story.total - .01, t)); if (sceneAt(time) !== before) select(null); syncScene(); paint(); }
  const midOf = i => { const s = scenes()[i]; return s.t0 + Math.min((s.t1 - s.t0) * .6, s.t1 - s.t0 - .05); };
  async function open() { if (!readStory()) return; await preloadIcons(story); time = Math.min(time || midOf(0), story.total - .01); sel = null; $('edsel').hidden = true; timeline(); paint(); }

  ed.addEventListener('toggle', () => { document.body.classList.toggle('editing', ed.open); if (ed.open) open(); else sel = null; });
  $('edtime').oninput = () => goTime($('edtime').value / 1000 * story.total);
  $('edtl').onclick = e => { const b = e.target.closest('[data-i]'); if (b) goTime(midOf(+b.dataset.i)); };

  function canvasPoint(e) {
    const r = cv.getBoundingClientRect(), p = new DOMPoint((e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height);
    return CAMM ? p.matrixTransform(CAMM.inverse()) : p;
  }
  cv.addEventListener('pointerdown', e => {
    if (!ed.open || busy || !readStory()) return;
    paint();
    const p = canvasPoint(e), s = cur(), tt = local();
    const all = [...arr(s.actors).map(o => [o, true]), ...arr(s.props).map(o => [o, false])]
      .filter(([o]) => o && tt >= (o.at || 0) && (o.end === undefined || tt <= o.end))
      .map(([o, a]) => { const q = anchor(o, a); return { o, a, d: Math.hypot(q.x - p.x, q.y - p.y) / q.r }; })
      .filter(q => q.d <= 1).sort((m, n) => m.d - n.d);
    const hit = all[0];
    select(hit ? hit.o : null, hit && hit.a);
    if (hit) { drag = { p, moved: false }; cv.setPointerCapture(e.pointerId); }
  });
  cv.addEventListener('pointermove', e => {
    if (!drag || !sel) return;
    const p = canvasPoint(e), dx = p.x - drag.p.x, dy = p.y - drag.p.y;
    if (!drag.moved) { if (Math.hypot(dx, dy) < 8) return; remember(); drag.moved = true; }
    move(sel.o, dx, dy); if (sel.actor) sel.o.manual = true;
    drag.p = p; paint();
  });
  function move(o, dx, dy) {
    o.x = Math.round(o.x + dx); o.y = Math.round(o.y + dy);
    for (const q of (Array.isArray(o.to) ? o.to : o.to ? [o.to] : [])) { if (q.x != null) q.x = Math.round(q.x + dx); if (q.y != null) q.y = Math.round(q.y + dy); }
  }
  const drop = () => { if (drag && drag.moved) { show(); draftSoon(); } drag = null; };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);

  // cada mudança: guarda para desfazer, aplica, grava no JSON e redesenha
  function change(fn) { if (busy) return; remember(); fn(); show(); draftSoon(); paint(); }
  let sizing = false;
  $('edsize').oninput = () => { if (!sel) return; if (!sizing) { remember(); sizing = true; } if (sel.actor) { sel.o.h = +$('edsize').value; sel.o.manual = true; } else sel.o.s = +$('edsize').value; show(); paint(); };
  $('edsize').onchange = () => { sizing = false; draftSoon(); };
  $('edbg').onchange = async () => {
    const v = $('edbg').value; if (v === '__json' || !readStory()) return;
    change(() => { const s = cur(); delete s.bgcredit; if (v) s.bgimg = v; else delete s.bgimg; });
    await preloadIcons(story); paint();
  };
  $('eddel').onclick = () => { if (!sel) return; change(() => { const s = cur(), k = sel.actor ? 'actors' : 'props'; s[k] = arr(s[k]).filter(o => o !== sel.o); sel = null; $('edsel').hidden = true; }); };
  $('eddup').onclick = () => { if (!sel) return; change(() => { const s = cur(), k = sel.actor ? 'actors' : 'props', n = JSON.parse(JSON.stringify(sel.o)); move(n, 90, 40); if (sel.actor) n.manual = true; s[k].push(n); sel = { o: n, actor: sel.actor, scene: sceneAt(time) }; }); };
  $('edflip').onclick = () => { if (sel) change(() => { sel.o.flip = !sel.o.flip; }); };
  $('edcap').onchange = () => { if (!readStory()) return; change(() => { const s = cur(); s.caption = $('edcap').value.trim(); delete s.capT; const all = scenes().map(q => q.caption || '').join(' ').trim(); $('script').value = all; }); scriptInfo(); log('Legenda mudada. Gere a voz de novo para ela acompanhar o texto.'); };
  $('edtitle').onchange = () => { if (!readStory()) return; change(() => { const s = cur(), t = $('edtitle').value.trim(); if (!t) delete s.title; else s.title = { anim: 'slam', at: .2, y: .2, ...(s.title || {}), t }; }); };
  $('edundo').onclick = () => { $('hundo').click(); sel = null; $('edsel').hidden = true; if (readStory()) { time = Math.min(time, story.total - .01); timeline(); paint(); } };
  $('edredo').onclick = async () => {
    if (!readStory()) return;
    const index = sceneAt(time);
    const j = await aiCall($('edredo'), 'Refazendo a cena ' + (index + 1), '/api/ai/scene', { story, script: $('script').value, index, instruction: $('edask').value.trim(), ...aiOpts() });
    if (!j) return;
    applyAI({ story: j.story, title: storyName }, { keepOpen: true });
    await preloadIcons(story); time = midOf(index); select(null); timeline(); paint();
    log('Cena ' + (index + 1) + ' refeita. Se não gostar, toque em Desfazer.');
  };

  /* ---------- banco de imagens ---------- */
  let found = [];
  const msg = t => { $('mmsg').textContent = t; };
  async function status() { try { const s = await call('/api/media/status'); $('kst').textContent = 'Pexels: ' + (s.pexels ? 'chave salva' : 'sem chave') + ' · Pixabay: ' + (s.pixabay ? 'chave salva' : 'sem chave'); } catch {} }
  $('med').addEventListener('toggle', () => { if ($('med').open) status(); });
  $('ksave').onclick = async () => {
    try { const r = await fetch('/api/admin/media', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pexels: $('kpex').value, pixabay: $('kpix').value }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error); $('kpex').value = $('kpix').value = ''; status(); }
    catch (e) { $('kst').textContent = e.message; }
  };
  function results(list, library) {
    found = list;
    $('mres').innerHTML = list.map((m, i) => {
      const src = library ? m.src : m.kind === 'icon' ? '/api/icon?id=' + encodeURIComponent(m.id) : '/api/media/preview?t=' + m.token;
      return `<button type="button" class="sec" data-m="${i}" title="${x([m.title, m.author, m.license].filter(Boolean).join(', '))}"><img src="${x(src)}" alt="${x(m.title || 'imagem')}" loading="lazy"></button>`;
    }).join('');
    msg(list.length ? 'Toque para colocar na cena atual. ' + [...new Set(list.map(m => m.license).filter(Boolean))].slice(0, 3).join(' · ') : library ? 'Você ainda não tem imagens salvas.' : 'Nada encontrado.');
  }
  async function library() { try { results((await call('/api/media/library')).items, true); } catch (e) { msg(e.message); } }
  $('msrc').onchange = () => { $('mres').innerHTML = ''; msg(''); $('mq').placeholder = /pexels|pixabay/.test($('msrc').value) ? 'ex.: fliperama antigo' : 'em inglês (rocket)'; if ($('msrc').value === 'lib') library(); };
  $('mgo').onclick = async () => {
    const src = $('msrc').value, q = $('mq').value.trim();
    if (src === 'lib') return library();
    if (q.length < 2) return msg('Escreva o que procurar.');
    msg('Buscando...');
    try { results((await call('/api/media/search?src=' + src + '&q=' + encodeURIComponent(q))).results, false); } catch (e) { $('mres').innerHTML = ''; msg(e.message); }
  };
  $('mq').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('mgo').click(); } };
  $('mres').onclick = async e => {
    const b = e.target.closest('[data-m]'); if (!b || busy || !readStory()) return;
    let m = found[+b.dataset.m];
    try {
      const land = ASP === '16:9', base = { x: land ? 960 : 540, y: land ? 400 : 620, at: Math.max(0, +(local() - .5).toFixed(2)), anim: 'pop' };
      let prop;
      if ($('masbg').checked && m.kind !== 'icon') {
        if (m.token) { msg('Baixando...'); m = await call('/api/media/save', { token: m.token }); }
        change(() => { const s = cur(); s.bgimg = m.src; if (m.source === 'Seu arquivo') delete s.bgcredit; else s.bgcredit = creditOf(m); });
        await preloadIcons(story); syncScene(); paint(); return msg('Colocada como fundo desta cena.');
      }
      if (m.kind === 'icon') prop = { type: 'icon', id: m.id, s: 300, ...base };
      else {
        if (m.token) { msg('Baixando...'); m = await call('/api/media/save', { token: m.token }); }
        prop = { type: 'photo', src: m.src, s: m.source === 'Kenney' ? 260 : 520, frame: !(m.source === 'Kenney' || /\.png$/.test(m.src)), credit: m.source === 'Seu arquivo' ? undefined : creditOf(m), ...base };
      }
      change(() => { const s = cur(); s.props = arr(s.props); s.props.push(prop); });
      await preloadIcons(story); select(arr(cur().props)[cur().props.length - 1], false);
      msg('Colocado na cena. Arraste na prévia para ajustar.');
    } catch (err) { msg(err.message); }
  };
  async function upload(input, source) {
    let n = 0;
    for (const f of [...input.files].slice(0, 40)) {
      try {
        const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
        await call('/api/media/upload', { data, source, title: f.name.replace(/\.\w+$/, '') }); n++;
      } catch (e) { msg(f.name + ': ' + e.message); }
    }
    input.value = ''; $('msrc').value = 'lib'; await library(); if (n) msg(n + ' imagem(ns) salva(s). Toque para usar.');
  }
  $('mkenney').onchange = () => upload($('mkenney'), 'kenney');
  $('mown').onchange = () => upload($('mown'), 'own');

  /* ---------- fila: vários vídeos de uma vez ---------- */
  const q = el('details', `<summary>Fila: gerar vários vídeos</summary><div class="in">
<div class="muted">Uma ideia por linha (até 10). Para cada uma: roteiro, voz e gravação. Deixe o app aberto e a tela ligada.</div>
<textarea id="qtext" placeholder="Por que o céu é azul&#10;A história do controle de videogame"></textarea>
<div class="row"><button type="button" class="sec" id="qgo">Gerar a fila</button><button type="button" class="sec" id="qstop" hidden>Parar depois deste</button></div>
<div class="muted" id="qst" aria-live="polite"></div></div>`, 'more');
  $('ideas').before(q);
  let stop = false, running = false;
  const step = n => { const b = document.querySelector('.steps button[data-s="' + n + '"]'); if (b) b.click(); };
  $('qstop').onclick = () => { stop = true; $('qst').textContent += ' Vai parar quando este terminar.'; };
  $('qgo').onclick = async () => {
    const ideas = $('qtext').value.split('\n').map(s => s.trim()).filter(s => s.length >= 8).slice(0, 10);
    if (running || busy) return;
    if (!ideas.length) { $('qst').textContent = 'Escreva uma ideia por linha (pelo menos 8 letras).'; return; }
    running = true; stop = false; $('qgo').disabled = true; $('qstop').hidden = false;
    const done = [], failed = [];
    for (let i = 0; i < ideas.length && !stop; i++) {
      const say = t => { $('qst').textContent = `${i + 1} de ${ideas.length}: ${t}`; };
      try {
        step(1); $('idea').value = ideas[i];
        say('escrevendo o roteiro...');
        if (!await generate(ideas[i], null)) throw new Error($('log').textContent);
        say('gerando a voz...'); step(2);
        voiceBuf = null; voiceRaw = null;
        await $('ttsgo').onclick();
        if (!voiceBuf) throw new Error($('ttsst').textContent || 'a voz falhou');
        say('gravando o vídeo...'); step(3);
        log(''); await run(true);
        if (!/^Pronto: short\./.test($('log').textContent)) throw new Error($('log').textContent);
        done.push(ideas[i]);
      } catch (e) { failed.push(ideas[i] + ' (' + String(e.message).split('\n')[0].slice(0, 120) + ')'); }
    }
    running = false; $('qgo').disabled = false; $('qstop').hidden = true; step(1);
    $('qtext').value = ideas.filter(s => !done.includes(s)).join('\n');
    $('qst').textContent = `${done.length} vídeo(s) pronto(s).` + (failed.length ? ' Falharam e continuam na lista: ' + failed.join('; ') : '');
  };
})();
