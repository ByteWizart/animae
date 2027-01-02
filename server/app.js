// Modo aplicativo (Android). Só liga quando APP_TOKEN está definido: o site na web continua igual.
// - Só quem tem o cookie "appk" (o WebView do app) acessa o servidor; outros apps do celular levam 403.
// - O dono do celular é o administrador: o painel abre sem pedir senha.
// - "Meus vídeos": guarda título, descrição, hashtags e status de postagem em DATA_DIR/videos.json.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const TOKEN = process.env.APP_TOKEN || '';
const on = TOKEN.length >= 16;
const PUB = path.join(__dirname, '..', 'public', 'app');
const FILES = { '/videos': ['videos.html', 'text/html'], '/app/app.js': ['app.js', 'text/javascript'], '/app/app.css': ['app.css', 'text/css'], '/app/mediabunny.min.js': ['mediabunny.min.js', 'text/javascript'], '/app/videos.js': ['videos.js', 'text/javascript'], '/app/nuvem.js': ['nuvem.js', 'text/javascript'], '/app/tema.js': ['tema.js', 'text/javascript'] };
const nuvem = require('./nuvem.js');

const sha = v => crypto.createHash('sha256').update(String(v)).digest();
function allowed(req) {
  const m = /(?:^|;\s*)appk=([^;]+)/.exec(req.headers.cookie || '');
  return on && !!m && crypto.timingSafeEqual(sha(m[1]), sha(TOKEN));
}
// O app é de uma pessoa só: contas, créditos, cupons, suporte, tutorial e as páginas do site ficam de fora.
const UNUSED = /^\/(?:docs|ajuda|privacidade|termos)(?:\.html)?$|^\/api\/(?:support|coupon|admin\/(?:supabase|credits|coupons|support))(?:\/|$)/;
function unused(req, res, p) {
  if (p === '/') { res.writeHead(302, { Location: '/gerar' }); res.end(); return true; }
  if (!UNUSED.test(p)) return false;
  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' }); res.end('{"error":"Não existe no aplicativo."}');
  return true;
}
const slim = html => html.replace(/<script src="\/?js\/(?:auth|cupom|suporte|guia)\.js"><\/script>\s*/g, '').replace('<html', '<html data-app="1"');
const inject = html => on ? slim(html).replace('</head>', '<link rel="stylesheet" href="/app/app.css"><script src="/app/tema.js"></script></head>').replace(/<\/body>(?![\s\S]*<\/body>)/i, '<script src="/app/mediabunny.min.js"></script><script src="/app/app.js"></script><script src="/app/nuvem.js"></script></body>') : html;

const text = (v, max) => String(v == null ? '' : v).slice(0, max);
const num = (v, max) => Math.max(0, Math.min(max, +v || 0));
const list = (v, n, max) => (Array.isArray(v) ? v : []).map(x => text(x, max).trim()).filter(Boolean).slice(0, n);
const tags = v => list(typeof v === 'string' ? v.split(/[\s,;]+/) : v, 30, 60).map(t => '#' + t.replace(/^#+/, '')).filter(t => t.length > 1);
// Só copia os campos que vieram no pedido, para uma edição parcial não apagar o resto.
const FIELDS = {
  name: v => text(v, 120), title: v => text(v, 200), titles: v => list(v, 5, 200), description: v => text(v, 3000),
  hashtags: tags, thumb: v => text(v, 120), facts: v => text(v, 1000), notes: v => text(v, 3000),
  script: v => text(v, 20000), story: v => text(v, 500000), uri: v => text(v, 500), file: v => text(v, 160),
  format: v => (v === 'mp4' ? 'mp4' : v === 'webm' ? 'webm' : ''), look: v => text(v, 30), res: v => text(v, 6),
  duration: v => num(v, 36000), bytes: v => num(v, 5e9), scenes: v => num(v, 999),
  fixed: v => !!v, hook: v => text(v, 300), credits: v => text(v, 3000),
  stats: v => ({ views: num(v && v.views, 1e12), retention: num(v && v.retention, 100), shares: num(v && v.shares, 1e12), likes: num(v && v.likes, 1e12), comments: num(v && v.comments, 1e12) }),
  posted: v => ({ tiktok: !!(v && v.tiktok), youtube: !!(v && v.youtube), instagram: !!(v && v.instagram) }),
};
const clean = b => Object.fromEntries(Object.entries(FIELDS).filter(([k]) => b[k] !== undefined).map(([k, f]) => [k, f(b[k])]));

function store(dataDir) {
  const file = path.join(dataDir, 'videos.json');
  const read = () => {
    let raw; try { raw = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return []; throw e; }
    const a = JSON.parse(raw); // arquivo ilegível: erro, para nunca sobrescrever a lista com uma vazia
    return Array.isArray(a) ? a : [];
  };
  const write = a => { fs.writeFileSync(file + '.tmp', JSON.stringify(a), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); };
  return { read, write };
}

// Backup: os registros de "Meus vídeos" entram no arquivo de configurações do app.
const dump = dataDir => store(dataDir).read();
// Junta com o que já existe (nada é apagado): mesmo id atualiza, id novo é acrescentado.
function restore(dataDir, items) {
  const db = store(dataDir), all = db.read(), by = new Map(all.map(v => [v.id, v]));
  let n = 0;
  for (const x of items.slice(0, 5000)) {
    if (!x || typeof x !== 'object' || !/^[a-f0-9]{12}$/.test(x.id)) continue;
    const at = isNaN(Date.parse(x.at)) ? new Date().toISOString() : new Date(x.at).toISOString();
    by.set(x.id, { posted: FIELDS.posted(), hashtags: [], titles: [], ...by.get(x.id), ...clean(x), id: x.id, at }); n++;
  }
  db.write([...by.values()].sort((a, b) => String(b.at).localeCompare(String(a.at))));
  return n;
}

// Devolve true se o pedido era do modo aplicativo (e já foi respondido).
function handle(req, res, p, { dataDir, send, body, page, adminPath }) {
  if (unused(req, res, p)) return true;
  if (p === '/adm') { res.writeHead(302, { Location: '/' + adminPath, 'Cache-Control': 'no-store' }); res.end(); return true; }
  if (FILES[p]) {
    const [name, type] = FILES[p];
    const data = fs.readFileSync(path.join(PUB, name), 'utf8');
    if (type === 'text/html') page(res, data);
    else { res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(data); }
    return true;
  }
  if (p === '/api/app/nuvem' || p.startsWith('/api/app/nuvem/')) {
    (async () => {
      if (p === '/api/app/nuvem') return send(res, 200, req.method === 'POST' ? await nuvem.configurar(dataDir, await body(req)) : nuvem.situacao(dataDir));
      if (p === '/api/app/nuvem/enviar' && req.method === 'POST') return send(res, 200, await nuvem.enviar(dataDir, await body(req, 3e7)));
      if (p === '/api/app/nuvem/video' && req.method === 'GET') {
        const r = await nuvem.buscar(dataDir, new URL(req.url, 'http://x').searchParams.get('id') || '');
        if (r.mp4) { res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': r.mp4.length, 'Cache-Control': 'no-store' }); return res.end(r.mp4); }
        return send(res, r.falha ? 500 : 202, r.falha ? { error: r.falha } : {});
      }
      send(res, 404, { error: 'Não existe.' });
    })().catch(e => { console.error(e.message); if (!res.headersSent) send(res, e.msg ? e.code : 502, { error: e.msg || 'Sem conexão com o GitHub.' }); });
    return true;
  }
  const m = /^\/api\/app\/videos(?:\/([a-f0-9]{12}))?$/.exec(p);
  if (!m) return false;
  const db = store(dataDir), id = m[1];
  (async () => {
    if (req.method === 'GET' && !id) return send(res, 200, db.read().map(({ story, ...v }) => v));
    if (req.method === 'GET') { const v = db.read().find(x => x.id === id); return v ? send(res, 200, v) : send(res, 404, { error: 'Vídeo não encontrado.' }); }
    if (req.method === 'POST' && !id) {
      const b = await body(req);
      const v = { id: crypto.randomBytes(6).toString('hex'), at: new Date().toISOString(), posted: FIELDS.posted(), hashtags: [], titles: [], ...clean(b) };
      db.write([v, ...db.read()]);
      return send(res, 201, v);
    }
    if (req.method === 'PUT' && id) {
      const b = await body(req), a = db.read(), i = a.findIndex(x => x.id === id);
      if (i < 0) return send(res, 404, { error: 'Vídeo não encontrado.' });
      a[i] = { ...a[i], ...clean(b) }; db.write(a);
      return send(res, 200, a[i]);
    }
    if (req.method === 'DELETE' && id) { db.write(db.read().filter(x => x.id !== id)); return send(res, 200, { ok: true }); }
    send(res, 405, { error: 'Método não permitido.' });
  })().catch(e => { console.error(e); if (!res.headersSent) send(res, e.code && +e.code ? e.code : 500, { error: e.msg || 'Não consegui acessar os vídeos salvos.' }); });
  return true;
}
module.exports = { on, allowed, inject, handle, dump, restore };
