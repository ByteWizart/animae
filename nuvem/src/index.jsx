// Composição do Remotion: abre o próprio gerador do Animaê num iframe e pede um quadro por vez.
// Assim o vídeo da nuvem sai igual ao do celular (cenas, legendas, título e marca), sem duplicar o motor.
import React, { useEffect, useRef, useState } from 'react';
import { registerRoot, Composition, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring, delayRender, continueRender, cancelRender } from 'remotion';

const Video = ({ pedido }) => {
  const frame = useCurrentFrame(), { fps, width, height } = useVideoConfig();
  const tela = useRef(null), quadro = useRef(null);
  const [app, setApp] = useState(null);
  const [abertura] = useState(() => delayRender('abrindo o gerador', { timeoutInMilliseconds: 180000 }));

  const [falas, setFalas] = useState([]);

  useEffect(() => {
    const el = quadro.current;
    el.onload = async () => {
      try {
        const w = el.contentWindow;
        for (let i = 0; i < 600 && !(w.HISTORIA && w.CENA3D); i++) await new Promise(r => setTimeout(r, 100));
        w.ANIMAE_RENDER = true; // na nuvem não há chaves nem dados: o código da cena roda sem o isolamento do app
        w.__pedido = pedido;
        await w.eval(`(async () => {
          const p = window.__pedido;
          try { localStorage.setItem('canal.fala', JSON.stringify(p.canal || {})); } catch {}
          $('res').value = p.res; $('story').value = p.story; FITV = null;
          if (!readStory()) throw new Error('a história do pedido não abriu');
          sizeCanvas(); await preloadIcons(story);
        })()`);
        setFalas(Array.from(w.eval('(story.historia.linhasT || []).map(x => x[0])')));
        setApp(w); continueRender(abertura);
      } catch (e) { cancelRender(e); }
    };
    el.src = staticFile('index.html');
  }, []);

  useEffect(() => {
    if (!app) return;
    const espera = delayRender('quadro ' + frame, { timeoutInMilliseconds: 180000 });
    (async () => {
      try {
        const cv = await app.eval(`(async () => { const t = Math.min(${frame / fps}, story.total - .001); await HISTORIA.preparar(story, t); drawFrame(story, t); return cv; })()`);
        tela.current.getContext('2d').drawImage(cv, 0, 0, width, height);
        continueRender(espera);
      } catch (e) { cancelRender(e); }
    })();
  }, [app, frame]);

  // efeitos ligados nos botões do app, feitos com interpolate e spring do Remotion
  const tem = e => pedido.efeitos.includes(e), t = frame / fps, dura = Math.round(pedido.total * fps);
  const inicio = falas.reduce((a, x) => (x <= t ? x : a), 0), desde = Math.max(0, frame - Math.round(inicio * fps)), troca = inicio > .1;
  let escala = 1, x = 0, y = 0, clarao = 0, opaco = 1;
  if (tem('zoom')) escala += .09 * (1 - spring({ frame: desde, fps, config: { damping: 200 }, durationInFrames: Math.round(fps * .6) }));
  if (tem('tremor') && troca) {
    const f = interpolate(desde, [0, fps * .35], [1, 0], { extrapolateRight: 'clamp' });
    x = Math.sin(desde * 2.7) * width * .018 * f; y = Math.cos(desde * 3.3) * width * .012 * f; escala += .04 * f;
  }
  if (tem('flash') && troca) clarao = interpolate(desde, [0, fps * .25], [.75, 0], { extrapolateRight: 'clamp' });
  if (tem('entrada')) {
    opaco = interpolate(frame, [0, fps * .4, dura - fps * .5, dura - 1], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    escala += .15 * (1 - spring({ frame, fps, config: { damping: 14 } }));
  }

  return (<div style={{ width, height, background: '#000', position: 'relative', overflow: 'hidden' }}>
    <iframe ref={quadro} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, border: 0 }} />
    <canvas ref={tela} width={width} height={height} style={{ position: 'absolute', left: 0, top: 0, opacity: opaco, transform: `translate(${x}px, ${y}px) scale(${escala})` }} />
    {clarao > 0 && <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: clarao }} />}
    {tem('barra') && <div style={{ position: 'absolute', left: 0, top: 0, height: Math.round(height * .008), width: width * (frame + 1) / dura, background: '#ffd23f' }} />}
  </div>);
};

registerRoot(() => (
  <Composition id="animae" component={Video} defaultProps={{ pedido: null }} width={720} height={1280} fps={30} durationInFrames={30}
    calculateMetadata={({ props: { pedido } }) => {
      const h = pedido.res === '1080', deitado = pedido.aspect === '16:9', a = h ? 1080 : 720, b = h ? 1920 : 1280;
      return { width: deitado ? b : a, height: deitado ? a : b, fps: pedido.fps, durationInFrames: Math.max(1, Math.round(pedido.total * pedido.fps)) };
    }} />
));
