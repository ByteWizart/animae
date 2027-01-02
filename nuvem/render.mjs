// node render.mjs pedido.json video.mp4 — Remotion desenha os quadros e o ffmpeg junta o som.
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const [entrada, saida] = process.argv.slice(2);
const dados = JSON.parse(fs.readFileSync(entrada, 'utf8'));
const pedido = {
  story: String(dados.story), total: Math.min(180, Math.max(1, +dados.total || 1)), fps: dados.fps === 60 ? 60 : 30,
  res: dados.res === '1080' ? '1080' : '720', aspect: dados.aspect === '16:9' ? '16:9' : '9:16', canal: dados.canal || {}, efeitos: Array.isArray(dados.efeitos) ? dados.efeitos.map(String) : [],
};
// só filtros desta lista chegam ao ffmpeg; o pedido escolhe pelo nome
const IMAGEM = { pb: 'hue=s=0', cinema: 'eq=contrast=1.1:saturation=1.2,colorbalance=rs=-0.05:bs=0.07:rh=0.07:bh=-0.06', nitidez: 'unsharp=5:5:0.9', vinheta: 'vignette=PI/4.5', granulado: 'noise=alls=10:allf=t+u' };
const SOM = { grave: 'bass=g=6', eco: 'aecho=0.8:0.7:70:0.25' };
const escolhidos = lista => Object.keys(lista).filter(k => pedido.efeitos.includes(k)).map(k => lista[k]);
const vf = escolhidos(IMAGEM), af = [...escolhidos(SOM), 'loudnorm=I=-14:TP=-1.5:LRA=7'];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'animae-'));
const wav = path.join(tmp, 'som.wav'), mudo = path.join(tmp, 'mudo.mp4');
fs.writeFileSync(wav, Buffer.from(String(dados.audio), 'base64'));

const serveUrl = await bundle({ entryPoint: path.join(aqui, 'src/index.jsx'), publicDir: path.join(aqui, '../public') });
const opcoes = { serveUrl, inputProps: { pedido }, chromiumOptions: { gl: 'swangle' }, browserExecutable: process.env.NAVEGADOR || null, timeoutInMilliseconds: 180000 };
const composition = await selectComposition({ ...opcoes, id: 'animae' });
let visto = -10;
await renderMedia({
  ...opcoes, composition, codec: 'h264', crf: 18, muted: true, concurrency: 1, outputLocation: mudo,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 100); if (p >= visto + 10) { visto = p; console.log(p + '%'); } },
});
// som no volume dos Shorts (-14 LUFS)
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mudo, '-i', wav, '-map', '0:v:0', '-map', '1:a:0', '-af', af.join(','), '-ar', '48000',
  ...(vf.length ? ['-vf', vf.join(','), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p'] : ['-c:v', 'copy']), '-c:a', 'aac', '-b:a', '192k', '-t', String(pedido.total), '-movflags', '+faststart', saida], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
console.log('pronto: ' + saida);
