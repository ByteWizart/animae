// Renderização na nuvem: manda o pedido para um repositório PRIVADO do dono no GitHub e busca o MP4 pronto.
// O token fica só no aparelho (DATA_DIR/nuvem.json) e nunca volta para a página.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const arquivo = dir => path.join(dir, 'nuvem.json');
const ler = dir => { try { return JSON.parse(fs.readFileSync(arquivo(dir), 'utf8')); } catch { return {}; } };
const erro = (code, msg) => Object.assign(new Error(msg), { code, msg });

async function gh(cfg, caminho, o = {}) {
  const r = await fetch('https://api.github.com/repos/' + cfg.repo + caminho, { ...o, headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'User-Agent': 'animae', ...(o.headers || {}) } });
  if (r.status === 401) throw erro(400, 'O GitHub recusou o token. Crie outro e salve de novo.');
  return r;
}

async function configurar(dir, b) {
  const repo = String(b.repo || '').trim().replace(/^https:\/\/github\.com\//, '').replace(/\/+$/, ''), token = String(b.token || '').trim() || ler(dir).token;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) throw erro(400, 'Informe o repositório (usuario/nome) e o token.');
  const r = await gh({ repo, token }, '');
  if (!r.ok) throw erro(400, 'Não encontrei esse repositório com esse token.');
  if (!(await r.json()).private) throw erro(400, 'Use um repositório PRIVADO: num público, qualquer pessoa veria seus vídeos.');
  fs.writeFileSync(arquivo(dir), JSON.stringify({ repo, token }), { mode: 0o600 });
  return { repo, pronto: true };
}
const situacao = dir => { const c = ler(dir); return { repo: c.repo || '', pronto: !!(c.repo && c.token) }; };

async function enviar(dir, b) {
  const cfg = ler(dir);
  if (!cfg.token) throw erro(400, 'Configure a nuvem primeiro.');
  if (typeof b.story !== 'string' || typeof b.audio !== 'string') throw erro(400, 'Pedido incompleto.');
  const id = crypto.randomBytes(6).toString('hex');
  const pedido = JSON.stringify({ story: b.story, audio: b.audio, total: +b.total, fps: +b.fps, res: String(b.res), aspect: String(b.aspect), canal: b.canal || {}, efeitos: Array.isArray(b.efeitos) ? b.efeitos.filter(e => typeof e === 'string').slice(0, 20) : [] });
  const r = await gh(cfg, `/contents/pedidos/${id}.json`, { method: 'PUT', body: JSON.stringify({ message: 'Pedido de vídeo ' + id, content: Buffer.from(pedido).toString('base64') }) });
  if (!r.ok) throw erro(502, r.status === 403 || r.status === 404 ? 'O token não pode gravar no repositório (permissão "Contents: Read and write").' : 'O GitHub não aceitou o pedido (' + r.status + ').');
  return { id };
}

// devolve { mp4 } quando pronto, { falha } se a renderização quebrou, ou {} enquanto roda
async function buscar(dir, id) {
  const cfg = ler(dir);
  if (!cfg.token || !/^[a-f0-9]{12}$/.test(id)) throw erro(400, 'Pedido desconhecido.');
  const r = await gh(cfg, '/releases/tags/video-' + id);
  if (r.ok) {
    const a = ((await r.json()).assets || [])[0];
    if (!a) return {};
    const d = await gh(cfg, '/releases/assets/' + a.id, { headers: { Accept: 'application/octet-stream' } });
    if (!d.ok) throw erro(502, 'Não consegui baixar o vídeo.');
    return { mp4: Buffer.from(await d.arrayBuffer()) };
  }
  const f = await gh(cfg, '/releases/tags/erro-' + id);
  return f.ok ? { falha: String((await f.json()).body || '').slice(-600) } : {};
}
module.exports = { configurar, situacao, enviar, buscar };
