/* Nuvem: a configuração fica na aba ADM; o botão "Renderizar na nuvem" junta história, voz e música e manda para o GitHub (Remotion + ffmpeg). */
'use strict';
(() => {
  const gerar = document.getElementById('gen'), painel = document.getElementById('t-painel');
  const pedir = async (url, corpo) => {
    const r = await fetch(url, corpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : undefined);
    const j = await r.json(); if (!r.ok) throw new Error(j.error || 'falhou'); return j;
  };
  const q = id => document.getElementById(id);

  /* aba ADM: repositório e token */
  if (painel) {
    const card = document.createElement('div'); card.id = 'x-nuvem'; card.className = 'card'; card.style.marginBottom = '16px';
    card.innerHTML = '<h3 style="margin-top:0">Renderizar na nuvem</h3><p class="muted">Remotion + ffmpeg no GitHub Actions. O repositório precisa ser privado.</p>'
      + '<label class="fld">Repositório privado<input type="text" id="nvrepo" placeholder="usuario/animae-render" autocapitalize="off" autocorrect="off" spellcheck="false"></label>'
      + '<label class="fld">Token do GitHub<input id="nvtoken" type="password" autocomplete="off"></label>'
      + '<div class="row" style="margin-top:12px"><button type="button" id="nvsalvar">Salvar</button></div><p class="muted" id="nvsit" role="status"></p>';
    painel.insertBefore(card, painel.children[1] || null);
    const situacao = s => { q('nvrepo').value = s.repo || ''; q('nvtoken').placeholder = s.pronto ? 'salvo (deixe vazio para manter)' : ''; q('nvsit').textContent = s.pronto ? 'Conectado. O token fica guardado só neste aparelho.' : 'Ainda não configurado.'; };
    pedir('/api/app/nuvem').then(situacao).catch(() => {});
    q('nvsalvar').onclick = async () => {
      q('nvsalvar').disabled = true; q('nvsit').textContent = 'Conferindo no GitHub…';
      try { situacao(await pedir('/api/app/nuvem', { repo: q('nvrepo').value, token: q('nvtoken').value })); q('nvtoken').value = ''; }
      catch (e) { q('nvsit').textContent = 'Não salvou: ' + e.message; }
      finally { q('nvsalvar').disabled = false; }
    };
  }
  if (!gerar) return;

  /* tela do vídeo: só o botão */
  const caixa = document.createElement('div'); caixa.id = 'nuvem';
  const GRUPOS = [
    ['Movimento', [['zoom', 'Zoom a cada frase'], ['tremor', 'Tremor'], ['flash', 'Flash na troca'], ['barra', 'Barra de progresso'], ['entrada', 'Entrada e saída']]],
    ['Imagem', [['cinema', 'Cor de cinema'], ['granulado', 'Granulado'], ['vinheta', 'Vinheta'], ['nitidez', 'Nitidez'], ['pb', 'Preto e branco']]],
    ['Som', [['eco', 'Eco'], ['grave', 'Reforçar graves']]],
  ];
  const KE = 'animae.nuvem.efeitos';
  let efeitos = []; try { efeitos = JSON.parse(localStorage.getItem(KE)) || []; } catch { /* sem armazenamento */ }
  caixa.innerHTML = '<button type="button" class="sec" id="nvir">Renderizar na nuvem</button>'
    + '<details class="more"><summary>Efeitos da nuvem <span id="nvqt"></span></summary><div class="in"><p class="muted">Não aparecem na prévia.</p>'
    + GRUPOS.map(([nome, itens]) => `<p class="muted nvg">${nome}</p><div class="nvfx">` + itens.map(([id, t]) => `<button type="button" class="sec sm" data-fx="${id}" aria-pressed="${efeitos.includes(id)}">${t}</button>`).join('') + '</div>').join('')
    + '</div></details>';
  // quantos estão ligados aparece mesmo com a lista fechada
  const contar = () => { caixa.querySelector('#nvqt').textContent = efeitos.length ? `(${efeitos.length})` : ''; };
  contar();
  gerar.closest('.row').after(caixa);
  caixa.addEventListener('click', e => {
    const b = e.target.closest('[data-fx]'); if (!b) return;
    const liga = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', liga);
    efeitos = [...caixa.querySelectorAll('[data-fx][aria-pressed=true]')].map(x => x.dataset.fx);
    contar();
    try { localStorage.setItem(KE, JSON.stringify(efeitos)); } catch { /* sem armazenamento */ }
  });

  function wav(pcm, taxa) {
    const b = new DataView(new ArrayBuffer(44 + pcm.length * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); b.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, taxa, true); b.setUint32(28, taxa * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
    return new Blob([b.buffer]);
  }
  const base64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(blob); });

  let esperando = false;
  async function esperar(p) {
    if (esperando) return; esperando = true; q('nvir').disabled = true;
    try {
      for (let i = 0; i < 360; i++) {
        const r = await fetch('/api/app/nuvem/video?id=' + p.id);
        if (r.status === 200) {
          const blob = await r.blob(); storyName = p.nome;
          await entregar(blob, 'mp4', p.total, false, p.total); localStorage.removeItem(K); log('Vídeo da nuvem salvo em Meus vídeos.'); return;
        }
        if (r.status !== 202) { const j = await r.json(); localStorage.removeItem(K); log('A nuvem não conseguiu: ' + j.error); return; }
        log(`Renderizando na nuvem há ${Math.round((Date.now() - p.desde) / 60000)} min. Pode fechar o app e voltar depois.`);
        await new Promise(ok => setTimeout(ok, 20000));
      }
      log('Demorou demais. Veja a aba Actions do repositório no GitHub.');
    } catch (e) { log('Perdi o contato com a nuvem: ' + e.message + '. Abra o app de novo para continuar esperando.'); }
    finally { esperando = false; q('nvir').disabled = false; }
  }

  q('nvir').onclick = async () => {
    if (busy || !readStory()) return;
    if (!story.historia) return log('A nuvem é para os vídeos 3D.');
    if (!voiceBuf) return log('Falta a voz: gere a voz no passo 2.');
    q('nvir').disabled = true;
    try {
      if (!(await pedir('/api/app/nuvem')).pronto) return log('Primeiro configure a nuvem na aba ADM.');
      if (FITV !== voiceBuf) { const m = doFit(); if (m) log(m); if (!readStory()) return; }
      log('Preparando o som e enviando…');
      const total = story.total, bd = synthBed({ ...story, total }), fundo = ac.createBuffer(1, bd.length, SR); fundo.copyToChannel(bd, 0);
      const ganho = Math.min(1, .5 * rms(voiceBuf.getChannelData(0), Math.floor(total * voiceBuf.sampleRate)) / Math.max(1e-6, rms(bd, bd.length)));
      const off = new OfflineAudioContext(1, Math.ceil(total * 48000), 48000);
      for (const [buf, g] of [[voiceBuf, 1], [fundo, ganho]]) { const s = off.createBufferSource(), v = off.createGain(); s.buffer = buf; v.gain.value = g; s.connect(v); v.connect(off.destination); s.start(0); }
      const audio = await base64(wav((await off.startRendering()).getChannelData(0), 48000));
      let canal = {}; try { canal = JSON.parse(localStorage.getItem('canal.fala') || '{}'); } catch { /* sem armazenamento */ }
      const { id } = await pedir('/api/app/nuvem/enviar', { story: $('story').value, audio, total, fps: +$('fps').value || 30, res: $('res').value, aspect: (story.style || {}).aspect || '9:16', canal, efeitos });
      const p = { id, total, nome: storyName || story.historia.titulo || 'Vídeo', desde: Date.now() };
      localStorage.setItem(K, JSON.stringify(p)); esperar(p);
    } catch (e) { log('Nuvem: ' + e.message); }
    finally { if (!esperando) q('nvir').disabled = false; }
  };
  try { const p = JSON.parse(localStorage.getItem(K)); if (p && p.id) esperar(p); } catch { /* sem pedido */ }
})();
