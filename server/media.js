// Banco de imagens: Pexels e Pixabay (com a chave do usuário), ícones do Iconify/OpenMoji (sem chave) e imagens
// enviadas do aparelho (ex.: pacotes do Kenney). Tudo é copiado para DATA_DIR/media e servido no mesmo endereço,
// para o canvas não ficar "contaminado" na gravação. Cada arquivo guarda autor, licença e página de origem.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const MAX_BYTES = 8e6, MAX_FILES = 300;
const PHOTO_HOSTS = new Set(['images.pexels.com', 'pixabay.com', 'cdn.pixabay.com']);
const ICON_SETS = {
  noto: ['Noto Emoji (Google)', 'Apache 2.0'], 'fluent-emoji-flat': ['Fluent Emoji (Microsoft)', 'MIT'], 'flat-color-icons': ['Flat Color Icons (Icons8)', 'MIT'],
  twemoji: ['Twemoji', 'CC BY 4.0'], openmoji: ['OpenMoji', 'CC BY-SA 4.0'],
};
const seen = new Map(); // ficha do resultado -> dados (só baixamos endereços que a própria busca devolveu)
const fail = (code, msg) => ({ code, msg });
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);

function remember(item) {
  const token = crypto.createHash('sha1').update(item.full).digest('hex');
  seen.set(token, item);
  while (seen.size > 600) seen.delete(seen.keys().next().value);
  return token;
}
const okUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' && PHOTO_HOSTS.has(x.hostname) ? x.href : ''; } catch { return ''; } };

function sniff(buf) {
  if (buf.length > 12 && buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') return 'png';
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8) return 'jpg';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return '';
}
async function get(url, opts) {
  let r;
  try { r = await fetch(url, { signal: AbortSignal.timeout(12000), ...opts }); } catch { throw fail(502, 'Sem resposta do banco de imagens. Confira a internet.'); }
  if (r.status === 401 || r.status === 403) throw fail(400, 'O banco de imagens recusou a chave. Confira a chave salva.');
  if (r.status === 429) throw fail(429, 'Limite do banco de imagens atingido. Tente mais tarde.');
  if (!r.ok) throw fail(502, 'O banco de imagens respondeu ' + r.status + '.');
  return r;
}

async function search(src, q, keys) {
  if (src === 'pexels') {
    if (!keys.pexels) throw fail(400, 'Salve primeiro a sua chave do Pexels (é grátis em pexels.com/api).');
    const j = await (await get('https://api.pexels.com/v1/search?per_page=12&locale=pt-BR&query=' + encodeURIComponent(q), { headers: { Authorization: keys.pexels } })).json();
    return (j.photos || []).map(p => ({ full: okUrl(p.src && p.src.large), preview: okUrl(p.src && p.src.tiny), title: clean(p.alt, 80), author: clean(p.photographer, 60), license: 'Licença Pexels', page: clean(p.url, 300), source: 'Pexels' }))
      .filter(x => x.full && x.preview).map(x => ({ kind: 'photo', token: remember(x), title: x.title, author: x.author, license: x.license, source: x.source }));
  }
  if (src === 'pixabay') {
    if (!keys.pixabay) throw fail(400, 'Salve primeiro a sua chave do Pixabay (é grátis em pixabay.com/api/docs).');
    const j = await (await get('https://pixabay.com/api/?per_page=12&safesearch=true&lang=pt&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(keys.pixabay))).json();
    return (j.hits || []).map(p => ({ full: okUrl(p.webformatURL), preview: okUrl(p.previewURL), title: clean(p.tags, 80), author: clean(p.user, 60), license: 'Licença de Conteúdo Pixabay', page: clean(p.pageURL, 300), source: 'Pixabay' }))
      .filter(x => x.full && x.preview).map(x => ({ kind: 'photo', token: remember(x), title: x.title, author: x.author, license: x.license, source: x.source }));
  }
  if (src === 'iconify' || src === 'openmoji') { // a busca do Iconify entende inglês
    const prefixes = src === 'openmoji' ? 'openmoji' : 'noto,fluent-emoji-flat,flat-color-icons,twemoji';
    const j = await (await get('https://api.iconify.design/search?limit=48&prefixes=' + prefixes + '&query=' + encodeURIComponent(q))).json();
    return (j.icons || []).filter(i => /^[a-z0-9-]+:[a-z0-9-]+$/.test(i)).slice(0, 24).map(id => {
      const set = ICON_SETS[id.split(':')[0]] || ['Iconify', 'ver iconify.design'];
      return { kind: 'icon', id, title: id.split(':')[1].replace(/-/g, ' '), author: set[0], license: set[1], source: 'Iconify' };
    });
  }
  throw fail(400, 'Fonte desconhecida.');
}

async function preview(token) {
  const it = seen.get(token);
  if (!it) throw fail(404, 'Busque de novo.');
  const buf = Buffer.from(await (await get(it.preview)).arrayBuffer()), ext = sniff(buf);
  if (!ext || buf.length > MAX_BYTES) throw fail(502, 'Imagem inválida.');
  return { buf, ext };
}

function store(dataDir) {
  const dir = path.join(dataDir, 'media'), index = path.join(dir, 'index.json');
  const list = () => { try { const a = JSON.parse(fs.readFileSync(index, 'utf8')); return Array.isArray(a) ? a : []; } catch { return []; } };
  const write = a => { fs.writeFileSync(index + '.tmp', JSON.stringify(a)); fs.renameSync(index + '.tmp', index); };
  function add(buf, meta) {
    const ext = sniff(buf);
    if (!ext) throw fail(415, 'Use uma imagem PNG, JPG ou WEBP.');
    if (buf.length > MAX_BYTES) throw fail(413, 'Imagem grande demais (máximo 8 MB).');
    const name = crypto.createHash('sha1').update(buf).digest('hex') + '.' + ext;
    fs.mkdirSync(dir, { recursive: true });
    const all = list().filter(x => x.name !== name);
    if (all.length >= MAX_FILES) throw fail(409, 'O banco está cheio (' + MAX_FILES + ' imagens). Apague algumas.');
    fs.writeFileSync(path.join(dir, name), buf);
    const item = { name, src: '/api/media/file/' + name, title: clean(meta.title, 80), author: clean(meta.author, 60), license: clean(meta.license, 80), source: clean(meta.source, 30), page: clean(meta.page, 300) };
    write([item, ...all]);
    return item;
  }
  async function save(token) {
    const it = seen.get(token);
    if (!it) throw fail(404, 'Busque de novo.');
    const r = await get(it.full);
    if (!okUrl(r.url || it.full)) throw fail(502, 'Endereço de imagem inesperado.');
    return add(Buffer.from(await r.arrayBuffer()), it);
  }
  function upload(b) {
    const m = /^data:image\/[a-z+.-]+;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || ''));
    if (!m) throw fail(400, 'Arquivo de imagem inválido.');
    const kenney = b.source === 'kenney';
    return add(Buffer.from(m[1], 'base64'), { title: b.title, source: kenney ? 'Kenney' : 'Seu arquivo', author: kenney ? 'Kenney (kenney.nl)' : '', license: kenney ? 'CC0 1.0' : 'Enviado por você', page: kenney ? 'https://kenney.nl/assets' : '' });
  }
  function file(name) {
    if (!/^[a-f0-9]{40}\.(png|jpg|webp)$/.test(name)) return null;
    try { return { buf: fs.readFileSync(path.join(dir, name)), ext: name.split('.')[1] }; } catch { return null; }
  }
  function remove(name) {
    if (!file(name)) return;
    try { fs.unlinkSync(path.join(dir, name)); } catch {}
    write(list().filter(x => x.name !== name));
  }
  return { list, save, upload, file, remove };
}

const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
module.exports = { search, preview, store, MIME };
