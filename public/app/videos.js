(function () {
  var $ = function (id) { return document.getElementById(id); };
  var all = [], openId = null;
  var N = function () { return window.AnimaeNative || null; };
  var toast = function (t) { if (window.AnimaeApp) AnimaeApp.toast(t); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  async function api(method, path, body) {
    var r = await fetch('/api/app/videos' + path, { method: method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    var j = await r.json();
    if (!r.ok) throw new Error(j.error || 'Erro ' + r.status);
    return j;
  }
  function fail(e) { toast(e.message); }
  var caption = function (v) { return [v.title, v.description, (v.hashtags || []).join(' ')].filter(Boolean).join('\n\n'); };

  /* Vídeos gravados por versões antigas saíram com a duração zerada: conserta antes de abrir ou compartilhar. */
  async function repair(v) {
    if (v.fixed || !v.uri || !N() || !N().readChunk) return v;
    toast('Preparando o vídeo…');
    var parts = [];
    for (var at = 0; ; at += 393216) {
      var b64 = N().readChunk(v.uri, at, 393216);
      if (b64 === null) throw new Error('Não encontrei o arquivo. Gere o vídeo de novo.');
      if (!b64) break;
      parts.push(Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }));
    }
    var ext = v.format || 'mp4';
    var blob = await AnimaeApp.fixVideo(new Blob(parts, { type: 'video/' + ext }), ext);
    var uri = await AnimaeApp.saveBlob(blob, 'corrigido-' + (v.file || v.id + '.' + ext));
    if (!uri) throw new Error('Não consegui salvar o vídeo corrigido.');
    var saved = await api('PUT', '/' + v.id, { uri: uri, bytes: blob.size, fixed: true });
    N().deleteFile(v.uri);
    all = all.map(function (x) { return x.id === saved.id ? saved : x; });
    return saved;
  }

  function card(v) {
    var p = v.posted || {};
    var chk = function (k, l) { return '<label class="chk"><input type="checkbox" data-p="' + k + '"' + (p[k] ? ' checked' : '') + '>' + l + '</label>'; };
    var done = ['tiktok', 'youtube', 'instagram'].filter(function (k) { return p[k]; });
    var info = [new Date(v.at).toLocaleDateString('pt-BR'), v.duration ? Math.round(v.duration) + ' s' : '', done.length ? 'postado: ' + done.join(', ') : 'não postado'].filter(Boolean).join(' · ');
    return '<details class="vd" data-id="' + v.id + '"' + (v.id === openId ? ' open' : '') + '><summary><span class="thumb" aria-hidden="true"></span><span><b>' + esc(v.title || v.name || 'Sem título') + '</b><small>' + esc(info) + '</small><small class="tg">' + esc((v.hashtags || []).join(' ')) + '</small></span></summary><div class="in">' +
      '<label>Título<input type="text" data-f="title" maxlength="200" value="' + esc(v.title) + '"></label>' +
      (v.titles && v.titles.length > 1 ? '<div class="row">' + v.titles.map(function (t) { return '<button type="button" class="sec sm" data-t="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' : '') +
      '<label>Descrição<textarea data-f="description">' + esc(v.description) + '</textarea></label>' +
      '<label>Hashtags<textarea data-f="hashtags">' + esc((v.hashtags || []).join(' ')) + '</textarea></label>' +
      '<label>Texto da miniatura<input type="text" data-f="thumb" value="' + esc(v.thumb) + '"></label>' +
      '<label>Anotações<textarea data-f="notes">' + esc(v.notes) + '</textarea></label>' +
      (v.facts ? '<div class="muted">Confira antes de postar: ' + esc(v.facts) + '</div>' : '') +
      (v.hook ? '<div class="muted">Gancho: ' + esc(v.hook) + '</div>' : '') +
      (v.credits ? '<label>Créditos das imagens<textarea readonly>' + esc(v.credits) + '</textarea></label>' : '') +
      '<details><summary class="muted">Desempenho</summary><div class="stats">' + [['views', 'Visualizações'], ['retention', 'Retenção (%)'], ['shares', 'Compartilhamentos'], ['likes', 'Curtidas'], ['comments', 'Comentários']].map(function (m) { return '<label>' + m[1] + '<input type="text" inputmode="decimal" data-s="' + m[0] + '" value="' + ((v.stats || {})[m[0]] || '') + '"></label>'; }).join('') + '</div></details>' +
      '<div class="row">' + chk('tiktok', 'TikTok') + chk('youtube', 'YouTube') + chk('instagram', 'Instagram') + '</div>' +
      '<div class="row"><button type="button" data-a="save">Salvar</button>' + (v.script || v.file ? '<button type="button" class="sec" data-a="open">Abrir de novo</button>' : '') + '<button type="button" class="sec" data-a="copy">Copiar legenda</button>' +
      (v.uri ? '<button type="button" class="sec" data-a="share">Compartilhar</button><button type="button" class="sec" data-a="play">Ver vídeo</button>' : '') +
      '<button type="button" class="sec" data-a="del">Apagar</button></div>' +
      (v.script ? '<details><summary class="muted">Roteiro</summary><div>' + esc(v.script) + '</div></details>' : '') +
      '</div></details>';
  }

  /* Painel: os vídeos com números anotados, do que mais foi compartilhado (por visualização) para o que menos. */
  function board() {
    var rows = all.filter(function (v) { return v.stats && v.stats.views > 0; }).map(function (v) {
      return { v: v, rate: 100 * (v.stats.shares || 0) / v.stats.views, ret: v.stats.retention || 0 };
    }).sort(function (a, b) { return b.rate - a.rate || b.ret - a.ret; });
    var box = $('board');
    if (!rows.length) { box.innerHTML = '<p class="muted">Anote visualizações, retenção e compartilhamentos em "Desempenho" de cada vídeo. Os ganchos dos melhores passam a inspirar os próximos.</p>'; return; }
    var avg = function (k) { return rows.reduce(function (n, r) { return n + r[k]; }, 0) / rows.length; };
    box.innerHTML = '<p>' + rows.length + ' vídeo(s) medidos. Média: ' + avg('ret').toFixed(0) + '% de retenção e ' + avg('rate').toFixed(2) + ' compartilhamentos a cada 100 visualizações.</p><ol>' +
      rows.slice(0, 5).map(function (r) { return '<li><b>' + esc(r.v.title || r.v.name) + '</b><br><span class="muted">' + r.rate.toFixed(2) + ' por 100 · retenção ' + r.ret.toFixed(0) + '%' + (r.v.hook ? ' · ' + esc(r.v.hook) : '') + '</span></li>'; }).join('') + '</ol>';
  }

  function render() {
    board();
    var q = $('q').value.trim().toLowerCase();
    var shown = all.filter(function (v) { return !q || [v.title, v.name, v.description, (v.hashtags || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0; });
    $('list').innerHTML = shown.length ? shown.map(card).join('') : '<p class="muted">' + (all.length ? 'Nada encontrado.' : 'Nenhum vídeo ainda. Gere um na aba Criar.') + '</p>';
  }
  async function load() { all = await api('GET', ''); render(); }

  function formData(el) {
    var d = {};
    el.querySelectorAll('[data-f]').forEach(function (i) { d[i.dataset.f] = i.value; });
    d.posted = {};
    el.querySelectorAll('[data-p]').forEach(function (i) { d.posted[i.dataset.p] = i.checked; });
    d.stats = {};
    el.querySelectorAll('[data-s]').forEach(function (i) { d.stats[i.dataset.s] = parseFloat(String(i.value).replace(',', '.')) || 0; });
    return d;
  }
  /* Salva sem redesenhar a lista, para não perder o que está sendo digitado em outro cartão. */
  async function save(el) {
    var v = await api('PUT', '/' + el.dataset.id, formData(el));
    all = all.map(function (x) { return x.id === v.id ? v : x; });
    el.querySelector('summary b').textContent = v.title || v.name || 'Sem título';
    return v;
  }

  $('list').addEventListener('change', function (e) {
    var el = e.target.closest('.vd'); if (el) save(el).then(board).catch(fail);
  });
  $('list').addEventListener('click', async function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var el = b.closest('.vd'); openId = el.dataset.id;
    try {
      if (b.dataset.t !== undefined) { el.querySelector('[data-f=title]').value = b.dataset.t; await save(el); return; }
      var v = await save(el), a = b.dataset.a;
      board();
      if (a === 'save') toast('Salvo.');
      if (a === 'open') {
        // o gerador (aba Criar) lê este pedido e carrega a história guardada
        localStorage.setItem('animae.abrir', v.id);
        if (N() && N().openCreate) N().openCreate();
        else location.href = /videos\.html$/.test(location.pathname) ? 'index.html' : '/gerar';
      }
      if (a === 'share' || a === 'play') v = await repair(v);
      if (a === 'copy') { await navigator.clipboard.writeText(caption(v)); toast('Legenda copiada.'); }
      if (a === 'share' && N()) { N().copy(caption(v)); if (!N().share(v.uri, caption(v))) toast('Não consegui abrir o compartilhamento.'); }
      if (a === 'play' && N() && !N().open(v.uri)) toast('Não encontrei o arquivo. Ele foi apagado?');
      if (a === 'del' && confirm('Apagar este registro?')) {
        if (v.uri && N() && confirm('Apagar também o arquivo de vídeo do celular?')) N().deleteFile(v.uri);
        await api('DELETE', '/' + v.id); openId = null; await load();
      }
    } catch (x) { fail(x); }
  });
  $('q').addEventListener('input', render);
  $('add').onclick = async function () {
    try { var v = await api('POST', '', { name: 'Novo registro', title: 'Novo registro' }); openId = v.id; $('q').value = ''; await load(); } catch (e) { fail(e); }
  };
  window.reloadVideos = function () { load().catch(fail); };
  window.reloadVideos();
})();
