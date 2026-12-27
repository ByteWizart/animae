/* Só é carregado dentro do app Android: liga o gerador e o painel ao celular (salvar arquivos, copiar, compartilhar). */
(function () {
  var N = window.AnimaeNative || null;

  /* ---------- gerador em três telas: Ideia, Voz, Vídeo ---------- */
  var goStep = function () {};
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
      try {
        var uri = await saveBlob(blob, file);
        var r = await fetch('/api/app/videos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, info, {
          title: (p.titles && p.titles[0]) || info.name, titles: p.titles || [], description: p.description || '', hashtags: p.hashtags || [],
          thumb: p.thumb || '', facts: p.facts || '', uri: uri, file: file, format: ext, bytes: blob.size
        })) });
        if (!r.ok) throw new Error();
        toast(uri || !N ? 'Vídeo salvo em "Meus vídeos".' : 'Dados salvos, mas o arquivo de vídeo falhou.');
      } catch (e) { toast('Não consegui salvar o vídeo.'); }
    }
  };

  /* Trava a troca de aba e mantém a tela ligada enquanto grava. */
  var gen = document.getElementById('gen');
  if (gen && N) new MutationObserver(function () { N.setBusy(gen.disabled); }).observe(gen, { attributes: true, attributeFilter: ['disabled'] });
})();
