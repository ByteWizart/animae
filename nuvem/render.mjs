// node render.mjs pedido.json video.mp4 — Remotion desenha os quadros e o ffmpeg junta o som.
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filtros } from './filtros.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const [entrada, saida] = process.argv.slice(2);
const dados = JSON.parse(fs.readFileSync(entrada, 'utf8'));
const pedido = {
  story: String(dados.story), total: Math.min(180, Math.max(1, +dados.total || 1)), fps: dados.fps === 60 ? 60 : 30,
  res: dados.res === '1080' ? '1080' : '720', aspect: dados.aspect === '16:9' ? '16:9' : '9:16', canal: dados.canal || {}, efeitos: Array.isArray(dados.efeitos) ? dados.efeitos.map(String) : [],
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'animae-'));
const wav = path.join(tmp, 'som.wav'), mudo = path.join(tmp, 'mudo.mp4');
fs.writeFileSync(wav, Buffer.from(String(dados.audio), 'base64'));

const serveUrl = await bundle({ entryPoint: path.join(aqui, 'src/index.jsx'), publicDir: path.join(aqui, '../public') });
const opcoes = { serveUrl, inputProps: { pedido }, chromiumOptions: { gl: 'swangle' }, browserExecutable: process.env.NAVEGADOR || null, timeoutInMilliseconds: 180000 };
const composition = await selectComposition({ ...opcoes, id: 'animae' });
let visto = -10, efeitos = pedido.efeitos.map(nome => ({ nome }));
await renderMedia({
  ...opcoes, composition, codec: 'h264', crf: 18, muted: true, concurrency: 1, outputLocation: mudo,
  onBrowserLog: ({ text }) => { if (text.startsWith('ANIMAE_EFEITOS ')) try { efeitos = JSON.parse(text.slice(15)).slice(0, 40); } catch { /* fica só com os botões */ } },
  onProgress: ({ progress }) => { const p = Math.floor(progress * 100); if (p >= visto + 10) { visto = p; console.log(p + '%'); } },
});
const { vf, af } = filtros(efeitos, pedido.total);
// som no volume dos Shorts (-14 LUFS)
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mudo, '-i', wav, '-map', '0:v:0', '-map', '1:a:0', '-af', af.join(','), '-ar', '48000',
  ...(vf.length ? ['-vf', vf.join(','), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p'] : ['-c:v', 'copy']), '-c:a', 'aac', '-b:a', '192k', '-t', String(pedido.total), '-movflags', '+faststart', saida], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
console.log('pronto: ' + saida);
