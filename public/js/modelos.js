/* Baixa os modelos e imagens que o código da cena cita (ex.: 'cemiterio/gravestone', 'emoji/skull')
   e entrega prontos para o Worker, que não tem rede. Fica guardado no aparelho depois da primeira vez. */
'use strict';
(() => {
  const CAIXA = 'animae-modelos-v1', memoria = new Map();
  const endereco = (r, caminho) => 'https://raw.githubusercontent.com/' + r[0] + '/' + r[1] + '/' + caminho.split('/').map(encodeURIComponent).join('/');

  async function baixar(url) {
    let guardado = null, cache = null;
    try { cache = await caches.open(CAIXA); guardado = await cache.match(url); } catch { /* sem cache neste aparelho */ }
    if (guardado) return guardado.arrayBuffer();
    const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error('resposta ' + r.status);
    if (cache) { try { await cache.put(url, r.clone()); } catch { /* sem espaço: usa assim mesmo */ } }
    return r.arrayBuffer();
  }
  const dataUri = (buf, tipo) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(new Blob([buf], { type: tipo })); });

  // um .gltf aponta para arquivos vizinhos: vão todos dentro dele, como data:
  async function modelo(r, caminho) {
    const dados = await baixar(endereco(r, caminho));
    if (caminho.endsWith('.glb')) return dados;
    const j = JSON.parse(new TextDecoder().decode(dados)), pasta = caminho.slice(0, caminho.lastIndexOf('/') + 1);
    for (const parte of [...(j.buffers || []), ...(j.images || [])]) {
      if (!parte.uri || parte.uri.startsWith('data:')) continue;
      const u = decodeURIComponent(parte.uri);
      parte.uri = await dataUri(await baixar(endereco(r, pasta + u)), u.endsWith('.png') ? 'image/png' : 'application/octet-stream');
    }
    return new TextEncoder().encode(JSON.stringify(j)).buffer;
  }

  // nomes do catálogo citados entre aspas no código
  function citados(codigo) {
    const C = window.CATALOGO, nomes = new Set();
    if (C) for (const m of String(codigo || '').matchAll(/['"`]((?:cemiterio|cidade|movel|cozinha|castelo|heroi|emoji)\/[\w.()-]+)['"`]/g)) if (C.modelos[m[1]] || C.imagens[m[1]]) nomes.add(m[1]);
    return [...nomes].slice(0, 60);
  }

  async function preparar(codigo) {
    const C = window.CATALOGO, saida = {};
    for (const nome of citados(codigo)) {
      if (!memoria.has(nome)) {
        try {
          if (C.modelos[nome]) { const [i, caminho] = C.modelos[nome]; memoria.set(nome, { modelo: await modelo(C.repos[i], caminho) }); }
          else { const b = await baixar(endereco(C.repos[C.repos.length - 1], C.imagens[nome])); memoria.set(nome, { imagem: new Blob([b], { type: 'image/png' }) }); }
        } catch (e) { throw new Error('não baixei "' + nome + '" (está sem internet?): ' + e.message); }
      }
      saida[nome] = memoria.get(nome);
    }
    return saida;
  }
  window.MODELOS = { preparar, citados };
})();
