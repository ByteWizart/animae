/* Faz no navegador o que o server.js fazia: intercepta os pedidos /api/... da página. */
(() => {
  'use strict';
  const AI = __mod('ai'), PROV = __mod('providers');
  const real = window.fetch.bind(window);
  const DEF = { provider: 'gemini', keys: {}, models: {}, customUrl: '', extra: '', ttsModel: 'gemini-3.8-flash-tts', res: '1080', fps: '30' };
  const cfg = async () => ({ ...DEF, ...(await DB.get('cfg') || {}) });
  window.AnimaeCfg = { get: cfg, set: v => DB.set('cfg', v) };
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  const fail = (code, msg) => ({ code, msg });

  function chain(c) {
    return [c.provider, ...PROV.IDS.filter(i => i !== c.provider && c.keys[i])].filter(id => PROV.isId(id)).map(id => {
      const P = PROV.PROVIDERS[id];
      return { id, pid: id, label: P.label, url: P.editableUrl ? PROV.validUrl(c.customUrl) : P.url, key: c.keys[id] || '', model: c.models[id] || P.model, tpm: P.tpm, tune: P.tune, keyOptional: P.keyOptional };
    }).filter(p => p.url && p.model && (p.key || p.keyOptional));
  }

  /* ---------- voz do Gemini ---------- */
  const VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Aoede', 'Leda', 'Orus', 'Zephyr'];
  function toWav(bytes) { // alguns modelos devolvem PCM cru (24 kHz, mono, 16 bits)
    if (String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF') return new Blob([bytes], { type: 'audio/wav' });
    const h = new DataView(new ArrayBuffer(44)), s = (o, t) => [...t].forEach((ch, i) => h.setUint8(o + i, ch.charCodeAt(0)));
    s(0, 'RIFF'); h.setUint32(4, 36 + bytes.length, true); s(8, 'WAVE'); s(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
    h.setUint32(24, 24000, true); h.setUint32(28, 48000, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); s(36, 'data'); h.setUint32(40, bytes.length, true);
    return new Blob([h, bytes], { type: 'audio/wav' });
  }
  async function tts(b) {
    const c = await cfg();
    if (!c.keys.gemini) throw fail(503, 'Para a voz, salve a chave do Gemini em Configurações (ou envie seu áudio em Avançado).');
    const text = String(b.text || '').replace(/(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d+)?\s*[–-]?\s*/g, '').slice(0, 6000);
    const voice = VOICES.includes(b.voice) ? b.voice : 'Kore';
    let r, j;
    for (const voiceConfig of [{ voice }, { prebuiltVoiceConfig: { voiceName: voice } }]) { // formato novo e o anterior
      r = await real('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(c.ttsModel) + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.keys.gemini },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig } } }),
      });
      j = await r.json().catch(() => ({}));
      if (r.status !== 400) break;
    }
    const d = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts.find(p => p.inlineData);
    if (!r.ok || !d) throw fail(502, 'Voz do Gemini falhou: ' + String((j.error && j.error.message) || r.status).slice(0, 200));
    return new Response(toWav(Uint8Array.from(atob(d.inlineData.data), ch => ch.charCodeAt(0))), { headers: { 'Content-Type': 'audio/wav' } });
  }

  /* ---------- IA ---------- */
  async function ai(op, b) {
    const c = await cfg(), ch = chain(c);
    if (!ch.length) throw fail(503, 'Salve uma chave de IA em Configurações.');
    const llm = { chain: ch }, common = { llm, maxTokens: 12000, extra: c.extra, tpm: ch[0].tpm };
    const opt = { aspect: b.aspect === '16:9' ? '16:9' : '9:16', seconds: +b.seconds, look: b.look || '', format: b.format || '', tone: b.tone || '', lang: b.lang || '', music: b.music || '', cast: +b.cast, wps: +b.wps };
    const idea = String(b.idea || '').trim().slice(0, 6000), script = String(b.script || '').slice(0, 6000);
    const ops = {
      generate: () => AI.generate({ ...common, ...opt, idea, hook: b.hook }),
      hooks: () => AI.hooks({ llm, idea, lang: opt.lang, tone: opt.tone, format: opt.format, best: b.best || [] }),
      ideas: () => AI.ideas({ llm, topic: b.topic, count: +b.count, format: opt.format, tone: opt.tone, seconds: opt.seconds }),
      refine: () => AI.refine({ ...common, ...opt, story: b.story, script, instruction: b.instruction }),
      scene: () => AI.scene({ ...common, ...opt, story: b.story, script, index: Math.floor(+b.index), instruction: b.instruction }),
      review: () => AI.review({ llm, story: b.story, script, tpm: common.tpm }),
      fit: () => AI.fit({ ...common, story: b.story, script, want: +b.want, seconds: +b.seconds }),
      translate: () => AI.translate({ ...common, story: b.story, script, lang: b.lang }),
      historia: () => AI.historia({ llm, titulo: String(b.titulo || '').slice(0, 6000), seconds: +b.seconds, estilo: String(b.estilo || '').slice(0, 12), extra: c.extra }),
    };
    if (!ops[op]) throw fail(404, 'Operação desconhecida.');
    const out = await ops[op]();
    out.provider = llm.lastUsed || '';
    return json(out);
  }

  /* ---------- banco de imagens ---------- */
  const SETS = { noto: ['Noto Emoji', 'Apache 2.0'], 'fluent-emoji-flat': ['Fluent Emoji', 'MIT'], 'flat-color-icons': ['Flat Color Icons', 'MIT'], twemoji: ['Twemoji', 'CC BY 4.0'], openmoji: ['OpenMoji', 'CC BY-SA 4.0'] };
  const get = async (u, o) => { const r = await real(u, o); if (!r.ok) throw fail(502, 'O banco de imagens respondeu ' + r.status + '. Confira a chave.'); return r.json(); };
  async function search(src, q) {
    const c = await cfg(), e = encodeURIComponent(q);
    if (src === 'iconify' || src === 'openmoji') {
      const j = await get('https://api.iconify.design/search?limit=48&prefixes=' + (src === 'openmoji' ? 'openmoji' : 'noto,fluent-emoji-flat,flat-color-icons,twemoji') + '&query=' + e);
      return (j.icons || []).slice(0, 24).map(id => { const s = SETS[id.split(':')[0]] || ['Iconify', '']; return { kind: 'icon', id, title: id.split(':')[1], author: s[0], license: s[1], source: 'Iconify' }; });
    }
    const key = c.keys[src];
    if (!key) throw fail(400, 'Salve a chave do ' + src + ' em Configurações.');
    const found = src === 'pexels'
      ? (await get('https://api.pexels.com/v1/search?per_page=12&locale=pt-BR&query=' + e, { headers: { Authorization: key } })).photos.map(p => ({ full: p.src.large, preview: p.src.tiny, title: p.alt, author: p.photographer, license: 'Licença Pexels', source: 'Pexels', page: p.url }))
      : (await get('https://pixabay.com/api/?per_page=12&safesearch=true&lang=pt&q=' + e + '&key=' + encodeURIComponent(key))).hits.map(p => ({ full: p.webformatURL, preview: p.previewURL, title: p.tags, author: p.user, license: 'Licença de Conteúdo Pixabay', source: 'Pixabay', page: p.pageURL }));
    const out = [];
    for (const m of found) { const token = crypto.randomUUID(); await DB.set('tok:' + token, m); out.push({ kind: 'photo', token, title: m.title, author: m.author, license: m.license, source: m.source }); }
    return out;
  }
  const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
  async function addImage(blob, meta) {
    const ext = EXT[blob.type];
    if (!ext || blob.size > 8e6) throw fail(415, 'Use uma imagem PNG, JPG ou WEBP de até 8 MB.');
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-1', await blob.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
    const name = hash + '.' + ext, item = { ...meta, name, src: '/api/media/file/' + name };
    await DB.set('media:' + name, { blob, item, at: Date.now() });
    return json(item);
  }

  /* ---------- meus vídeos ---------- */
  async function videos(method, id, b) {
    const all = await DB.get('videos') || [];
    if (method === 'GET') { if (!id) return json(all.map(({ story, ...v }) => v)); const v = all.find(x => x.id === id); return v ? json(v) : json({ error: 'Vídeo não encontrado.' }, 404); }
    if (method === 'POST') { const v = { posted: {}, hashtags: [], titles: [], ...b, id: crypto.randomUUID().replace(/-/g, '').slice(0, 12), at: new Date().toISOString() }; await DB.set('videos', [v, ...all]); return json(v, 201); }
    if (method === 'DELETE') { await DB.set('videos', all.filter(x => x.id !== id)); return json({ ok: true }); }
    const i = all.findIndex(x => x.id === id); if (i < 0) return json({ error: 'Vídeo não encontrado.' }, 404);
    if (typeof b.hashtags === 'string') b.hashtags = b.hashtags.split(/[\s,;]+/).filter(Boolean).map(t => '#' + t.replace(/^#+/, ''));
    all[i] = { ...all[i], ...b }; await DB.set('videos', all); return json(all[i]);
  }

  async function route(p, q, method, b) {
    const c = await cfg();
    if (p === 'settings') return json({ look: 'cartoon', res: c.res, fps: c.fps, aspects: ['9:16', '16:9'], aspectDefault: '9:16', caption: { size: 110, color: '#ffffff', alt: '#ffd93b', y: .69, stroke: '#000000', upper: false } });
    if (p === 'credits') return json({ enabled: false });
    if (p === 'history') return json({ ok: true });
    if (p === 'ai/status') return json({ available: chain(c).length > 0, perHour: 'o limite do seu provedor de' });
    if (p === 'ai/prompt') return json({ prompt: AI.systemPrompt({ ...Object.fromEntries(q), seconds: +q.get('seconds') || 30, cast: +q.get('cast') || 0 }) });
    if (p.startsWith('ai/')) return ai(p.slice(3), b);
    if (p === 'tts/status') return json({ available: !!c.keys.gemini, installed: true });
    if (p === 'tts/voices') return json({ voices: VOICES.map(v => ({ id: v, label: v, lang: 'Gemini' })), default: 'Kore' });
    if (p === 'tts') return tts(b);
    if (p === 'media/status') return json({ admin: true, pexels: !!c.keys.pexels, pixabay: !!c.keys.pixabay });
    if (p === 'admin/media') { for (const k of ['pexels', 'pixabay']) if (b[k] && b[k].trim()) c.keys[k] = b[k].trim(); await DB.set('cfg', c); return json({ ok: true }); }
    if (p === 'media/search') return json({ results: await search(q.get('src'), q.get('q')) });
    if (p === 'media/library') { const all = await Promise.all((await DB.keys('media:')).map(k => DB.get(k))); return json({ items: all.sort((a, z) => z.at - a.at).map(m => m.item) }); }
    if (p === 'media/save') { const m = await DB.get('tok:' + b.token); if (!m) throw fail(404, 'Busque de novo.'); const r = await real(m.full); if (!r.ok) throw fail(502, 'Não consegui baixar a imagem.'); const { full, preview, ...meta } = m; return addImage(await r.blob(), meta); }
    if (p === 'media/upload') { const k = b.source === 'kenney'; return addImage(await (await real(b.data)).blob(), { title: b.title, source: k ? 'Kenney' : 'Seu arquivo', author: k ? 'Kenney (kenney.nl)' : '', license: k ? 'CC0 1.0' : 'Enviado por você' }); }
    const v = /^app\/videos(?:\/([a-f0-9]{12}))?$/.exec(p);
    if (v) return videos(method, v[1], b);
    return json({ error: 'Não existe na versão estática.' }, 404);
  }

  window.fetch = async (input, init = {}) => {
    const u = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (u.origin !== location.origin || !u.pathname.startsWith('/api/')) return real(input, init);
    try { return await route(u.pathname.slice(5), u.searchParams, init.method || 'GET', init.body ? JSON.parse(init.body) : {}); }
    catch (e) { console.warn(e); return json({ error: e.msg || e.message || 'Falhou.' }, e.code >= 400 && e.code < 600 ? e.code : 500); }
  };

  // as imagens passam pelo service worker; na primeira visita é preciso recarregar uma vez para ele assumir
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker', e));
    if (!had) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  }
})();
