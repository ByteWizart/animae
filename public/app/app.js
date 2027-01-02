/* Só é carregado dentro do app Android: liga o gerador e o painel ao celular (salvar arquivos, copiar, compartilhar). */
(function () {
  var N = window.AnimaeNative || null;

  /* ---------- gerador em três telas: Ideia, Voz, Vídeo ---------- */
  var goStep = function () {};
  /* "Meus vídeos" já guarda tudo: a biblioteca antiga só aparece para quem tem algo salvo nela. */
  var note = document.getElementById('libnote');
  if (note) note.textContent = 'Histórias salvas antes. Agora, cada vídeo gravado fica em "Meus vídeos", com o botão "Abrir de novo".';
  var libl = document.getElementById('libl'), libp = document.getElementById('libp'), libsave = document.getElementById('lib');
  if (libl && libp) {
    var libVer = function () { libp.style.display = libl.querySelector('.lib-item') ? '' : 'none'; };
    if (libsave) libsave.parentNode.style.display = 'none';
    new MutationObserver(libVer).observe(libl, { childList: true }); libVer();
  }
  var main = document.querySelector('main.app');
  if (main && document.getElementById('s3')) {
    var bar = document.createElement('nav');
    bar.className = 'steps'; bar.setAttribute('role', 'tablist');
    bar.innerHTML = ['Ideia', 'Voz', 'Vídeo'].map(function (t, i) { return '<button type="button" role="tab" data-s="' + (i + 1) + '">' + t + '</button>'; }).join('');
    main.parentNode.insertBefore(bar, main);
    goStep = function (n) {
      var g = document.getElementById('gen');
      if (g && g.disabled && n !== 3) return; // gravando ou na prévia: a tela do vídeo precisa ficar visível
      document.body.dataset.step = n;
      bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.s === String(n)); });
      window.scrollTo(0, 0);
    };
    bar.onclick = function (e) { var b = e.target.closest('button'); if (b) goStep(+b.dataset.s); };
    [['s1', 2, 'Continuar para a voz'], ['s2', 3, 'Continuar para o vídeo']].forEach(function (x) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sec next'; b.textContent = x[2];
      b.onclick = function () { goStep(x[1]); };
      document.getElementById(x[0]).appendChild(b);
    });
    goStep(1);
  }

  /* ---------- menos coisa na tela ---------- */
  var s3 = document.getElementById('s3');
  if (s3) {
    var mais = document.createElement('details');
    mais.className = 'more'; mais.id = 'x-mais';
    mais.innerHTML = '<summary>Editar, ajustar e baixar</summary><div class="in"></div>';
    var dentro = Array.prototype.filter.call(s3.children, function (e) { return e.id === 'editor' || e.id === 'extras' || (e.tagName === 'DETAILS' && e.classList.contains('more')); });
    s3.appendChild(mais);
    dentro.forEach(function (e) { mais.lastChild.appendChild(e); });
    // textos de instrução que já começam na tela saem; as mensagens de andamento continuam aparecendo
    ['log', 'ttsst'].forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = ''; });
  }

  var opc = document.querySelector('#aiopt .in'), exato = document.getElementById('exactl'), gancho = document.getElementById('hookon');
  if (opc && exato && gancho) { opc.insertBefore(exato, opc.firstChild); opc.insertBefore(gancho.closest('label'), exato.nextSibling); }

  /* ---------- painel: exportar e importar logo na primeira tela ---------- */
  var home = document.getElementById('t-painel');
  if (home && document.getElementById('bk-dl')) {
    var card = document.createElement('div');
    card.id = 'x-cfg'; card.className = 'card'; card.style.marginBottom = '16px';
    card.innerHTML = '<h3 style="margin-top:0">Configurações</h3><p class="muted">Salva num arquivo os ajustes do painel e os dados de Meus vídeos (os arquivos de vídeo não vão junto). O arquivo fica em Downloads/Animae.</p>' +
      '<label style="display:flex;gap:10px;align-items:center;margin-bottom:12px"><input type="checkbox" id="x-keys" style="flex:none;width:20px"> Incluir as chaves de API (não compartilhe o arquivo)</label>' +
      '<div class="row"><button type="button" id="x-out">Exportar</button><button type="button" class="sec" id="x-in">Importar</button></div>';
    home.insertBefore(card, home.children[1] || null);
    var el = function (id) { return document.getElementById(id); };
    el('x-out').onclick = function () { el('bk-keys').checked = el('x-keys').checked; el('bk-dl').click(); };
    el('x-in').onclick = function () { el('bk-up').click(); };
  }

  function toast(t) {
    var d = document.createElement('div');
    d.textContent = t;
    d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;background:#15131f;color:#fff;padding:12px 16px;border-radius:12px;font:14px/1.4 sans-serif;text-align:center';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 3500);
  }

  /* Grava o blob no celular, em pedaços (um vídeo inteiro de uma vez estouraria a memória). Devolve o endereço do arquivo. */
  async function saveBlob(blob, name) {
    if (!N) return '';
    var id = N.beginFile(name, blob.type || 'application/octet-stream');
    if (!id) return '';
    for (var at = 0; at < blob.size; at += 393216) {
      var url = await new Promise(function (ok, no) {
        var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no;
        r.readAsDataURL(blob.slice(at, at + 393216));
      });
      if (!N.writeChunk(id, url.slice(url.indexOf(',') + 1))) return N.endFile(id, false);
    }
    return N.endFile(id, true);
  }

  /* O gravador do Android escreve o vídeo em pedaços e marca a duração total como zero: o YouTube lê só o começo.
     Reescreve o arquivo como um MP4/WebM comum (copia o áudio e a imagem, sem recomprimir). */
  async function fixVideo(blob, ext) {
    var M = window.Mediabunny;
    var input = new M.Input({ formats: M.ALL_FORMATS, source: new M.BlobSource(blob) });
    var output = new M.Output({ format: ext === 'mp4' ? new M.Mp4OutputFormat({ fastStart: 'in-memory' }) : new M.WebMOutputFormat(), target: new M.BufferTarget() });
    var job = await M.Conversion.init({ input: input, output: output });
    if (!job.isValid || job.discardedTracks.length) throw new Error('não deu para reorganizar o vídeo');
    await job.execute();
    return new Blob([output.target.buffer], { type: ext === 'mp4' ? 'video/mp4' : 'video/webm' });
  }

  /* O WebView ignora <a download> com blob: intercepta os downloads e salva em Downloads/Animae. */
  function download(a) {
    if (!a.hasAttribute('download') || !/^(blob|data):/.test(a.href)) return false;
    var name = a.getAttribute('download') || 'arquivo';
    fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) { return saveBlob(b, name); })
      .then(function (u) { toast(u ? 'Salvo no celular: ' + name : 'Não consegui salvar ' + name); })
      .catch(function () { toast('Não consegui salvar ' + name); });
    return true;
  }
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (!(N && download(this))) click.call(this); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[download]');
    if (a && N && download(a)) e.preventDefault();
  }, true);

  if (N && navigator.clipboard) navigator.clipboard.writeText = function (t) { N.copy(String(t)); return Promise.resolve(); };

  /* ---------- gerador: guarda título/hashtags da IA e salva o vídeo pronto ---------- */
  var KEY = 'animae.pub';
  function pubs() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }

  window.AnimaeApp = {
    toast: toast,
    saveBlob: saveBlob,
    fixVideo: fixVideo,
    publish: function (title, pub) {
      goStep(2); // o roteiro acabou de ser escrito
      if (!title || !pub) return;
      var all = pubs(); delete all[title]; all[title] = pub;
      Object.keys(all).slice(0, -50).forEach(function (k) { delete all[k]; });
      try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
    },
    video: async function (blob, ext, info) {
      var p = pubs()[info.name] || {};
      var slug = String(info.name || 'video').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video';
      var file = slug + '-' + Date.now() + '.' + ext;
      var fixed = false;
      try { blob = await fixVideo(blob, ext); fixed = true; } catch (e) { console.error(e); }
      try {
        var uri = await saveBlob(blob, file);
        var r = await fetch('/api/app/videos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, info, window.AnimaeExtra ? AnimaeExtra(info) : {}, {
          title: (p.titles && p.titles[0]) || info.name, titles: p.titles || [], description: p.description || '', hashtags: p.hashtags || [],
          thumb: p.thumb || '', facts: p.facts || '', uri: uri, file: file, format: ext, bytes: blob.size, fixed: fixed
        })) });
        if (!r.ok) throw new Error();
        toast(!uri && N ? 'Dados salvos, mas o arquivo de vídeo falhou.' : fixed ? 'Vídeo salvo em "Meus vídeos".' : 'Vídeo salvo, mas não consegui preparar o arquivo para o YouTube.');
      } catch (e) { toast('Não consegui salvar o vídeo.'); }
    }
  };

  /* "Abrir de novo" em Meus vídeos: carrega a história guardada. No celular a aba Criar já está aberta: o app chama reabrir() ao voltar para ela. */
  async function abrirPedido() {
    var id = null; try { id = localStorage.getItem('animae.abrir'); } catch (e) {}
    var campo = document.getElementById('story'), g = document.getElementById('gen');
    if (!id || !campo || (g && g.disabled)) return;
    try { localStorage.removeItem('animae.abrir'); } catch (e) {}
    try {
      var r = await fetch('/api/app/videos/' + id), v = await r.json();
      if (!r.ok || !v.story) return toast('Esse vídeo não guardou a história.');
      campo.value = v.story;
      document.getElementById('jf').dispatchEvent(new CustomEvent('abrir', { detail: v }));
    } catch (e) { toast('Não consegui abrir a história.'); }
  }
  if (document.getElementById('jf')) {
    document.addEventListener('visibilitychange', function () { if (!document.hidden) abrirPedido(); });
    window.addEventListener('focus', abrirPedido);
    window.addEventListener('storage', abrirPedido);
    window.reabrir = abrirPedido;
    setTimeout(abrirPedido, 400);
  }

  /* Trava a troca de aba e mantém a tela ligada enquanto grava. */
  var gen = document.getElementById('gen');
  if (gen && N) new MutationObserver(function () { N.setBusy(gen.disabled); }).observe(gen, { attributes: true, attributeFilter: ['disabled'] });
})();
