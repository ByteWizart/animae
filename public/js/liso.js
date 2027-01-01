/* Geração quadro a quadro (WebCodecs): o MP4 sai liso mesmo em aparelho lento, porque não depende de desenhar em tempo real.
   Usada nos vídeos em 3D; sem WebCodecs, o app continua gravando como antes. */
'use strict';
(() => {
  let libP = null;
  const lib = () => (window.Mp4Muxer ? Promise.resolve() : libP || (libP = new Promise((ok, no) => {
    const e = document.createElement('script'); e.src = 'vendor/mp4-muxer.js'; e.onload = ok; e.onerror = () => { libP = null; no(new Error('não carregou o montador de MP4')); }; document.head.appendChild(e);
  })));
  const quer = st => !!(st && (st.historia || (window.MODO3D && window.MODO3D.on(st))) && window.VideoEncoder && window.AudioEncoder && window.VideoFrame && window.OfflineAudioContext);
  // cede a vez sem usar setTimeout, que o navegador atrasa quando a aba fica em segundo plano
  const pausa = () => new Promise(r => { const ch = new MessageChannel(); ch.port1.onmessage = () => { ch.port1.close(); r(); }; ch.port2.postMessage(0); });
  async function primeiro(Enc, lista) { for (const cfg of lista) { try { const r = await Enc.isConfigSupported(cfg.enc); if (r.supported) return cfg; } catch { /* formato desconhecido */ } } return null; }

  async function mixar({ total, voz, fundo, ganho, fade }) {
    const R = 48000, off = new OfflineAudioContext(1, Math.ceil(total * R), R);
    const toca = (buf, g) => { const s = off.createBufferSource(), v = off.createGain(); s.buffer = buf; v.gain.setValueAtTime(g, 0); v.gain.setValueAtTime(g, Math.max(0, total - fade)); v.gain.linearRampToValueAtTime(0, total); s.connect(v); v.connect(off.destination); s.start(0); };
    toca(voz, 1); toca(fundo, ganho);
    return (await off.startRendering()).getChannelData(0);
  }

  // devolve o MP4 pronto, ou null se este aparelho não souber codificar
  async function gerar({ total, voz, fundo, ganho, fade, fps, preparar, desenhar, progresso }) {
    const W0 = cv.width, H0 = cv.height, br = Math.max(W0, H0) > 1280 ? 12e6 : 7e6;
    const video = await primeiro(VideoEncoder, [
      ...['avc1.6400', 'avc1.4d00', 'avc1.42e0'].map(p => ({ mux: 'avc', enc: { codec: p + (fps > 30 ? '2a' : '28'), width: W0, height: H0, bitrate: br, framerate: fps } })),
      { mux: 'vp9', enc: { codec: 'vp09.00.40.08', width: W0, height: H0, bitrate: br, framerate: fps } },
    ]);
    const audio = await primeiro(AudioEncoder, [
      { mux: 'aac', enc: { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 1, bitrate: 160000 } },
      { mux: 'opus', enc: { codec: 'opus', sampleRate: 48000, numberOfChannels: 1, bitrate: 128000 } },
    ]);
    if (!video || !audio) return null;
    await lib();
    const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: video.mux, width: W0, height: H0, frameRate: fps }, audio: { codec: audio.mux, numberOfChannels: 1, sampleRate: 48000 }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
    let erro = null;
    const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { erro = e; } });
    const aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { erro = e; } });
    try {
      venc.configure(video.enc); aenc.configure(audio.enc);
      const pcm = await mixar({ total, voz, fundo, ganho, fade });
      for (let i = 0; i < pcm.length; i += 4800) {
        const data = pcm.slice(i, i + 4800), a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: data.length, numberOfChannels: 1, timestamp: Math.round(i / 48000 * 1e6), data });
        aenc.encode(a); a.close();
      }
      const n = Math.round(total * fps);
      for (let i = 0; i < n; i++) {
        if (erro) throw erro;
        const t = Math.min(i / fps, total - .001);
        if (preparar) await preparar(t);
        desenhar(t);
        const f = new VideoFrame(cv, { timestamp: Math.round(i / fps * 1e6), duration: Math.round(1e6 / fps) });
        venc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
        while (venc.encodeQueueSize > 4 && !erro) await pausa();
        if (i % 3 === 0) { progresso((i + 1) / n); await pausa(); }
      }
      await venc.flush(); await aenc.flush();
      if (erro) throw erro;
      muxer.finalize();
      return new Blob([muxer.target.buffer], { type: 'video/mp4' });
    } finally {
      if (venc.state !== 'closed') venc.close();
      if (aenc.state !== 'closed') aenc.close();
    }
  }
  window.LISO = { quer, gerar };
})();
