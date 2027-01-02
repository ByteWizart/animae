// Composição do Remotion: abre o próprio gerador do Animaê num iframe e pede um quadro por vez.
// Assim o vídeo da nuvem sai igual ao do celular (cenas, legendas, título e marca), sem duplicar o motor.
import React, { useEffect, useRef, useState } from 'react';
import { registerRoot, Composition, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender, cancelRender } from 'remotion';

const Video = ({ pedido }) => {
  const frame = useCurrentFrame(), { fps, width, height } = useVideoConfig();
  const tela = useRef(null), quadro = useRef(null);
  const [app, setApp] = useState(null);
  const [abertura] = useState(() => delayRender('abrindo o gerador', { timeoutInMilliseconds: 180000 }));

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

  return (<div style={{ width, height, background: '#000' }}>
    <iframe ref={quadro} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, border: 0 }} />
    <canvas ref={tela} width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} />
  </div>);
};

registerRoot(() => (
  <Composition id="animae" component={Video} defaultProps={{ pedido: null }} width={720} height={1280} fps={30} durationInFrames={30}
    calculateMetadata={({ props: { pedido } }) => {
      const h = pedido.res === '1080', deitado = pedido.aspect === '16:9', a = h ? 1080 : 720, b = h ? 1920 : 1280;
      return { width: deitado ? b : a, height: deitado ? a : b, fps: pedido.fps, durationInFrames: Math.max(1, Math.round(pedido.total * pedido.fps)) };
    }} />
));
