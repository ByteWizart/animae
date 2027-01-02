/* Modo "3D em código": manda o JavaScript para o Worker isolado (vendor/cena3d.js) e recebe um quadro por vez. */
'use strict';
(() => {
  const URL3D = 'vendor/cena3d.js';
  let seguro = null, w = null, chave = '', pronto = null, falha = '', ultimo = null, fx = [], telaCfg = {}, fila = Promise.resolve(), n = 0;

  // só roda se o servidor mandou o CSP que tira a rede do Worker; sem ele (site estático), não executa código nenhum
  const conferir = () => (window.ANIMAE_RENDER ? Promise.resolve() : seguro || (seguro = fetch(URL3D, { method: 'HEAD', cache: 'no-store' }).then(r => {
    if (!r.ok || !/default-src 'none'/.test(r.headers.get('content-security-policy') || '')) throw new Error('este servidor não isola o código; atualize o app');
  }).catch(e => { seguro = null; throw e; })));

  function parar() { if (w) w.terminate(); w = null; pronto = null; if (ultimo) ultimo.bitmap.close(); ultimo = null; }
  function pedir(msg, ms) {
    const alvo = w, id = ++n;
    return new Promise((ok, no) => {
      const fim = (erro, d) => { clearTimeout(t); alvo.onmessage = alvo.onerror = null; erro ? no(new Error(erro)) : ok(d); };
      const t = setTimeout(() => fim('o código demorou demais (laço sem fim?)'), ms);
      alvo.onmessage = ({ data }) => { if (data && data.id === id) fim(data.erro, data); };
      alvo.onerror = e => { e.preventDefault(); fim(e.message || 'o código não rodou'); };
      alvo.postMessage({ ...msg, id });
    });
  }

  const chaveDe = (h, W, H) => JSON.stringify([h.codigo, h.linhasT, h.total, W, H]);
  const atual = (h, t, W, H) => ultimo && chave === chaveDe(h, W, H) && Math.abs(ultimo.t - t) < 1e-3;

  // um pedido de cada vez; o erro do código fica guardado para não repetir a cada quadro
  function preparar(h, t, W, H) {
    const passo = async () => {
      const k = chaveDe(h, W, H);
      if (k !== chave) { parar(); chave = k; falha = ''; }
      if (falha) throw new Error(falha);
      if (atual(h, t, W, H)) return ultimo.bitmap;
      try {
        await conferir();
        if (!w) {
          // o Worker não tem rede: os modelos citados no código são baixados aqui e mandados prontos
          const recursos = window.MODELOS ? await window.MODELOS.preparar(h.codigo) : {};
          w = new Worker(URL3D); pronto = pedir({ recursos, tipo: 'iniciar', codigo: String(h.codigo || ''), W, H, linhas: h.linhas, tempos: h.linhasT, total: h.total, legendas: h.legendas }, 90000);
        }
        { const r0 = await pronto; fx = r0.efeitos || []; telaCfg = r0.tela || {}; }
        const r = await pedir({ tipo: 'quadro', t }, 20000);
        if (ultimo) ultimo.bitmap.close();
        ultimo = { t, bitmap: r.bitmap };
        return r.bitmap;
      } catch (e) { parar(); falha = e.message; throw e; }
    };
    const p = fila.then(passo);
    fila = p.catch(() => {});
    return p;
  }

  let ocupado = false, avisar = null;
  // usado ao desenhar na tela: devolve o que já tem e avisa quando o quadro certo chegar
  function olhar(h, t, W, H, depois) {
    avisar = depois; // quem pediu por último é quem redesenha
    const certo = atual(h, t, W, H), mesmo = chave === chaveDe(h, W, H);
    if (!certo && !ocupado && !(mesmo && falha)) { ocupado = true; const fim = () => { ocupado = false; avisar(); }; preparar(h, t, W, H).then(fim, fim); }
    return { bitmap: mesmo && ultimo ? ultimo.bitmap : null, erro: mesmo ? falha : '' };
  }
  window.CENA3D = { preparar, olhar, efeitos: () => fx, tela: () => telaCfg };
})();
