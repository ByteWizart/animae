/* Temas do app (V2). Carrega no <head> para pintar já na cor certa. Cada aba do Android é um WebView próprio,
   por isso o tema é relido quando a aba volta a aparecer. */
(function () {
  var K = 'animae.tema', root = document.documentElement;
  var TEMAS = {
    editor: { nome: 'Editor', dica: 'Escuro, prévia em destaque', claro: false, cores: ['#0c0c10', '#17171d', '#f5f5f7', '#9a9aa8', '#25d1c5', '#15363a'] },
    claro: { nome: 'Claro', dica: 'Branco, limpo e calmo', claro: true, cores: ['#fafaf8', '#ffffff', '#161616', '#6d6a64', '#111111', '#eceae5'] },
    neon: { nome: 'Neon', dica: 'Roxo e rosa vibrantes', claro: false, cores: ['#0d0720', '#190f35', '#f6f0ff', '#b3a3dd', '#ff4fd8', '#3a2070'] }
  };
  function atual() { try { var t = localStorage.getItem(K); if (TEMAS[t]) return t; } catch (e) { /* sem armazenamento */ } return 'editor'; }
  function aplicar(t) {
    var T = TEMAS[t];
    root.setAttribute('data-tema', t); root.setAttribute('data-theme', T.claro ? 'light' : 'dark');
    try { localStorage.setItem('sa-theme', T.claro ? 'light' : 'dark'); } catch (e) { /* sem armazenamento */ }
    var N = window.AnimaeNative;
    if (N && N.colors) N.colors(T.cores.join(','), T.claro);
    document.querySelectorAll('[data-escolhe-tema]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.escolheTema === t)); });
  }
  aplicar(atual());
  document.addEventListener('visibilitychange', function () { if (!document.hidden) aplicar(atual()); });
  window.addEventListener('focus', function () { aplicar(atual()); });
  window.addEventListener('storage', function (e) { if (e.key === K) aplicar(atual()); });

  document.addEventListener('DOMContentLoaded', function () {
    var topo = document.querySelector('.topnav') || document.querySelector('.wrap') || document.body;
    var botao = document.createElement('button'); botao.type = 'button'; botao.className = 'x-tema'; botao.textContent = 'Tema';
    var folha = document.createElement('div'); folha.className = 'x-folha'; folha.hidden = true;
    folha.innerHTML = '<div role="dialog" aria-label="Escolher tema"><b>Escolha o tema</b>' + Object.keys(TEMAS).map(function (id) {
      var c = TEMAS[id].cores;
      return '<button type="button" data-escolhe-tema="' + id + '"><i style="background:' + c[0] + '"><u style="background:' + c[1] + '"></u><u style="background:' + c[4] + '"></u></i><span>' + TEMAS[id].nome + '<small>' + TEMAS[id].dica + '</small></span></button>';
    }).join('') + '</div>';
    topo.appendChild(botao); document.body.appendChild(folha);
    botao.onclick = function () { folha.hidden = false; aplicar(atual()); };
    folha.onclick = function (e) {
      var b = e.target.closest('[data-escolhe-tema]');
      if (b) { try { localStorage.setItem(K, b.dataset.escolheTema); } catch (x) { /* sem armazenamento */ } aplicar(b.dataset.escolheTema); folha.hidden = true; }
      else if (e.target === folha) folha.hidden = true;
    };
  });
})();
