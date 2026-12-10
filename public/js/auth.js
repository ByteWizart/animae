/* Login com Supabase (e-mail e senha, Google opcional, recuperação de senha). Carregue no fim do <body> das páginas do gerador.
   - Lê a configuração em /api/config (a chave "anon" é pública por definição do Supabase).
   - Guarda a sessão no navegador, renova o token sozinho e envia "Authorization: Bearer" em todas as chamadas a /api/*
     (menos /api/admin, que tem senha própria). Se o servidor responder 401 com {login:true}, abre a janela de login.
   - Expõe window.Auth: { ready, user, required, open(), logout(), onChange(fn), rest(método, caminho, corpo, cabeçalhos) }. */
(function () {
  var KEY = 'animae.session', CFG = { enabled: false, required: false }, S = null, subs = [], origFetch = window.fetch.bind(window), refreshing = null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function load() { try { var j = JSON.parse(localStorage.getItem(KEY)); return j && j.access_token ? j : null; } catch (e) { return null; } }
  function store(s) { S = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) {} }
  function userOf(s) { var u = s && s.user; return u ? { id: u.id, email: u.email || '', name: (u.user_metadata && (u.user_metadata.name || u.user_metadata.full_name)) || '' } : null; }
  function notify() { var u = userOf(S); render(); subs.forEach(function (f) { try { f(u); } catch (e) { console.error(e); } }); }

  var MSG = [
    [/invalid login credentials|invalid_credentials/i, 'E-mail ou senha incorretos.'],
    [/email not confirmed/i, 'Confirme seu e-mail antes de entrar (veja a caixa de entrada e o spam).'],
    [/already registered|already been registered|user_already_exists/i, 'Esse e-mail já tem conta. Use "Entrar".'],
    [/password.*(short|least|weak)|weak_password/i, 'Senha fraca: use pelo menos 6 caracteres.'],
    [/rate limit|too many|over_email_send_rate_limit|429/i, 'Muitas tentativas. Espere um pouco e tente de novo.'],
    [/signups? not allowed|signup_disabled|disabled/i, 'Novos cadastros estão desativados neste site.'],
    [/invalid email|unable to validate email/i, 'E-mail inválido.'],
    [/failed to fetch|networkerror|load failed/i, 'Não consegui falar com o servidor de login. Confira a internet e tente de novo.'],
    [/same.*password|different from the old/i, 'A nova senha precisa ser diferente da atual.'],
    [/otp_expired|invalid or has expired|expired or is invalid|token has expired|flow_state_not_found|flow state/i, 'Esse link expirou ou já foi usado (alguns antivírus e apps de e-mail "abrem" o link antes de você). Peça um novo.'],
    [/access_denied|user denied|cancel/i, 'Login cancelado.'],
    [/provider is not enabled|unsupported provider/i, 'O login com o Google não está ativado neste site.'],
    [/session.*(missing|expired)|jwt expired|invalid jwt|bad_jwt|refresh_token_not_found|invalid refresh token/i, 'Sua sessão expirou. Peça um novo link de recuperação.'],
    [/error sending|sending (recovery|confirmation)|smtp|unexpected_failure/i, 'Não consegui enviar o e-mail agora. Espere alguns minutos e tente de novo.'],
    [/user_banned|banned/i, 'Esta conta está bloqueada.'],
  ];
  function nice(j, st) { var raw = (j && (j.error_description || j.msg || j.message || j.error || j.error_code)) || ('Erro ' + st); for (var i = 0; i < MSG.length; i++) if (MSG[i][0].test(raw + ' ' + (j && j.error_code || ''))) return MSG[i][1]; return String(raw); }
  function api(method, path, body, token) {
    return origFetch(CFG.url + path, { method: method, headers: Object.assign({ apikey: CFG.anonKey, 'Content-Type': 'application/json' }, (token || /^eyJ/.test(CFG.anonKey)) ? { Authorization: 'Bearer ' + (token || CFG.anonKey) } : {}), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) { var e = new Error(nice(j, r.status)); e.status = r.status; throw e; } return j || {}; }); });
  }
  function fromToken(j) { return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at ? j.expires_at * 1000 : Date.now() + (j.expires_in || 3600) * 1000, user: j.user }; }

  /* ---------- PKCE: o retorno do Google / e-mail só vale no navegador que iniciou o pedido ---------- */
  // Sem isso, um link forjado com o token do atacante no #hash poderia logar a vítima na conta dele (login CSRF).
  var PK = 'animae.pkce';
  function b64u(buf) { var s = ''; new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function pkceStart(type, next) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('Este navegador não permite login seguro nesta página (use HTTPS).'));
    var v = b64u(crypto.getRandomValues(new Uint8Array(48)).buffer);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)).then(function (h) {
      try { localStorage.setItem(PK, JSON.stringify({ v: v, type: type || '', next: next || '', t: Date.now() })); } catch (e) {}
      return b64u(h);
    });
  }
  // Endereço para onde o Supabase devolve a pessoa (Google e e-mails). Sempre a raiz do site: assim só "Site URL" e
  // "https://SEU-SITE/**" em Redirect URLs precisam estar certos, qualquer que seja a página em que a pessoa estava.
  function back() { return location.origin + '/'; }
  function pkceTake() { try { var j = JSON.parse(localStorage.getItem(PK)); localStorage.removeItem(PK); return j && j.v && Date.now() - j.t < 3600e3 ? j : null; } catch (e) { return null; } }

  function ensureFresh() {
    if (!S) return Promise.resolve();
    if (S.expires_at - Date.now() > 60e3) return Promise.resolve();
    if (!refreshing) refreshing = api('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: S.refresh_token })
      .then(function (j) { store(fromToken(j)); }).catch(function (e) { if (e.status >= 400 && e.status < 500) { store(null); notify(); } }).then(function () { refreshing = null; });
    return refreshing;
  }

  /* ---------- fetch com o token ---------- */
  var mine = function (u) { return typeof u === 'string' && u.indexOf('/api/') === 0 && u.indexOf('/api/admin') !== 0 && u.indexOf('/api/login') !== 0 && u.indexOf('/api/config') !== 0; };
  window.fetch = function (u, o) {
    var url = typeof u === 'string' ? u : (u && u.url) || '';
    if (!CFG.enabled || !mine(url)) return origFetch(u, o);
    return ensureFresh().then(function () {
      o = o || {}; if (S) { var h = {}; var src = o.headers || {}; if (src.forEach && typeof src.forEach === 'function' && !Array.isArray(src)) src.forEach(function (v, k) { h[k] = v; }); else for (var k in src) h[k] = src[k]; h.Authorization = 'Bearer ' + S.access_token; o = Object.assign({}, o, { headers: h }); }
      return origFetch(u, o);
    }).then(function (r) {
      if (r.status === 401) r.clone().json().then(function (j) { if (j && j.login) { if (S) { store(null); notify(); } open('login', 'Sua sessão terminou. Entre de novo para continuar.'); } }).catch(function () {});
      return r;
    });
  };

  /* ---------- interface ---------- */
  var modal, menuOpen = false;
  function render() {
    var nav = $('.topnav'); if (!nav || !CFG.enabled) return;
    var box = $('.acct', nav); if (!box) { box = document.createElement('div'); box.className = 'acct'; var tb = $('.themebtn', nav); nav.insertBefore(box, tb || null); }
    var u = userOf(S);
    if (!u) { box.innerHTML = '<button type="button" class="btn sm" data-a="login">Entrar</button>'; }
    else { var ini = esc((u.name || u.email || '?').trim().charAt(0).toUpperCase()); box.innerHTML = '<button type="button" class="avatar" data-a="menu" aria-haspopup="true" aria-expanded="' + menuOpen + '" title="' + esc(u.email) + '">' + ini + '</button>' + (menuOpen ? '<div class="amenu" role="menu"><div class="who"><b>' + esc(u.name || 'Minha conta') + '</b><span>' + esc(u.email) + '</span></div><button type="button" role="menuitem" data-a="logout">Sair da conta</button></div>' : ''); }
    var gate = $('#gate'); if (gate) gate.remove();
    if (CFG.required && !u) { var col = $('.col'); if (col) { var g = document.createElement('section'); g.id = 'gate'; g.className = 'gate'; g.innerHTML = '<div><b>Entre para gerar vídeos</b><span>Crie uma conta grátis para usar a IA, a voz e baixar seus vídeos. Suas histórias ficam salvas na sua conta.</span></div><button type="button" class="btn" data-a="signup">Criar conta grátis</button><button type="button" class="btn sec" data-a="login">Já tenho conta</button>'; col.insertBefore(g, $('.hero', col) ? $('.hero', col).nextSibling : col.firstChild); } }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-a]');
    if (!b) { if (menuOpen && !e.target.closest('.acct')) { menuOpen = false; render(); } return; }
    var a = b.getAttribute('data-a');
    if (a === 'login' || a === 'signup') open(a); else if (a === 'menu') { menuOpen = !menuOpen; render(); } else if (a === 'logout') logout();
  });

  var carryEmail = '';
  var GSVG = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
  // O Google não deixa o login rodar dentro de navegadores embutidos (Instagram, Facebook, WhatsApp, TikTok...): dá "disallowed_useragent".
  var INAPP = /FBAN|FBAV|FB_IAB|Instagram|MicroMessenger|TikTok|musical_ly|Snapchat|Line\/|WhatsApp|; wv\)/i;

  // Botão "Continuar com o Google": confere se o Google está ligado no Supabase ANTES de sair da página
  // (senão a pessoa cai numa tela de JSON crua do Supabase) e guarda o PKCE.
  function google(say, btn) {
    if (INAPP.test(navigator.userAgent || '')) return say('O Google não permite entrar de dentro de aplicativos como Instagram, Facebook ou WhatsApp. Abra este endereço no Chrome ou no Safari e tente de novo.');
    say(''); btn.disabled = true;
    api('GET', '/auth/v1/settings').catch(function () { return null; }).then(function (s) {
      if (s && s.external && !s.external.google) throw new Error('O login com o Google ainda não foi ativado neste site (no Supabase: Authentication > Sign In / Providers > Google).');
      return pkceStart('oauth', location.pathname);
    }).then(function (ch) {
      location.href = CFG.url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back()) + '&code_challenge=' + ch + '&code_challenge_method=s256';
    }).catch(function (er) { say(er.message); btn.disabled = false; });
  }

  function open(mode, note) {
    if (!CFG.enabled) return; if (S && mode !== 'newpass' && !note) return;
    close(); modal = document.createElement('div'); modal.className = 'amodal'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'Entrar no Animaê');
    var m = mode || 'login', pre = carryEmail; carryEmail = '';
    var title = { login: 'Entrar', signup: 'Criar conta', reset: 'Recuperar senha', newpass: 'Nova senha' }[m];
    var sub = m === 'newpass' && S && S.user && S.user.email ? 'Escolha uma nova senha para <b>' + esc(S.user.email) + '</b>.' : esc({ login: 'Entre para usar a IA, a voz e gerar seus vídeos.', signup: 'É grátis. Leva menos de um minuto.', reset: 'Enviamos um link para criar uma nova senha.', newpass: 'Escolha uma nova senha para a sua conta.' }[m]);
    modal.innerHTML = '<div class="abox">' + (m === 'newpass' ? '' : '<button type="button" class="x" aria-label="Fechar">×</button>') + '<div class="logo"></div><h2>' + title + '</h2>' +
      (note ? '<p class="muted">' + esc(note) + '</p>' : '<p class="muted">' + sub + '</p>') +
      '<div class="amsg" role="alert" hidden></div><form novalidate>' +
      (m === 'signup' ? '<label class="f">Nome (opcional)<input name="name" autocomplete="name" maxlength="60"></label>' : '') +
      (m !== 'newpass' ? '<label class="f">E-mail<input name="email" type="email" autocomplete="email" value="' + esc(pre) + '" required></label>' : '') +
      (m !== 'reset' ? '<label class="f">' + (m === 'newpass' ? 'Nova senha' : 'Senha') + '<input name="password" type="password" autocomplete="' + (m === 'login' ? 'current-password' : 'new-password') + '" minlength="6" required></label>' : '') +
      (m === 'newpass' ? '<label class="f">Repita a nova senha<input name="password2" type="password" autocomplete="new-password" minlength="6" required></label>' : '') +
      '<button type="submit" class="btn" style="width:100%">' + ({ login: 'Entrar', signup: 'Criar conta', reset: 'Enviar link', newpass: 'Salvar senha' }[m]) + '</button></form>' +
      (m === 'login' || m === 'signup' ? (CFG.google ? '<div class="or"><span>ou</span></div><button type="button" class="btn sec" data-g style="width:100%">' + GSVG + 'Continuar com o Google</button>' : '') : '') +
      '<div class="alinks">' + (m === 'login' ? '<a href="#" data-m="reset">Esqueci a senha</a><a href="#" data-m="signup">Criar conta</a>' : m === 'signup' ? '<a href="#" data-m="login">Já tenho conta</a>' : m === 'reset' ? '<a href="#" data-m="login">Voltar</a>' : '<a href="#" data-m="cancelpass">Cancelar e sair</a>') + '</div></div>';
    document.body.appendChild(modal); document.body.style.overflow = 'hidden';
    var form = $('form', modal), msg = $('.amsg', modal), cool = 0;
    function say(t, ok) { msg.hidden = !t; msg.textContent = t || ''; msg.className = 'amsg' + (ok ? ' ok' : ''); }
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.classList.contains('x')) { if (m !== 'newpass') close(); }
      var l = e.target.closest('[data-m]');
      if (l) {
        e.preventDefault(); var go = l.getAttribute('data-m');
        if (go === 'cancelpass') { logout(); close(); return; } // desistiu da senha nova: descarta a sessão do link de recuperação
        var ei = $('input[name=email]', modal); carryEmail = ei ? ei.value.trim() : ''; open(go);
      }
      var g = e.target.closest('[data-g]'); if (g) { e.preventDefault(); google(say, g); }
    });
    modal.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m !== 'newpass') close(); });
    var first = $('input', modal); if (first) first.focus();
    form.addEventListener('submit', function (e) {
      e.preventDefault(); say('');
      var f = new FormData(form), email = String(f.get('email') || '').trim(), pw = String(f.get('password') || ''), pw2 = String(f.get('password2') || ''), name = String(f.get('name') || '').trim();
      if (m !== 'newpass' && !/^\S+@\S+\.\S+$/.test(email)) return say('Digite um e-mail válido.');
      if (m !== 'reset' && pw.length < 6) return say('A senha precisa ter pelo menos 6 caracteres.');
      if (m === 'newpass' && pw !== pw2) return say('As duas senhas não são iguais.');
      var btn = $('button[type=submit]', form); btn.disabled = true;
      var p;
      if (m === 'login') p = api('POST', '/auth/v1/token?grant_type=password', { email: email, password: pw }).then(function (j) { store(fromToken(j)); done(); });
      else if (m === 'signup') p = pkceStart('signup').then(function (ch) { return api('POST', '/auth/v1/signup?redirect_to=' + encodeURIComponent(back()), { email: email, password: pw, data: name ? { name: name } : {}, code_challenge: ch, code_challenge_method: 's256' }); }).then(function (j) { if (j.access_token) { store(fromToken(j)); done(); } else say('Conta criada! Enviamos um e-mail de confirmação: clique no link e depois entre.', true); });
      // Recuperar senha SEM PKCE de propósito: quem pede o link num navegador e abre o e-mail em outro (app de e-mail do celular, por exemplo)
      // precisa conseguir redefinir. A segurança fica em outra camada: o link só vale com type=recovery e a janela "Nova senha" mostra de qual conta é.
      else if (m === 'reset') p = api('POST', '/auth/v1/recover?redirect_to=' + encodeURIComponent(back()), { email: email }).then(function () {
        say('Se esse e-mail tiver conta, o link já está a caminho. Veja também o spam.', true);
        cool = 45; btn.textContent = 'Reenviar em ' + cool + 's';
        var t = setInterval(function () { cool--; if (!btn.isConnected || cool <= 0) { clearInterval(t); cool = 0; btn.disabled = false; btn.textContent = 'Enviar link'; } else btn.textContent = 'Reenviar em ' + cool + 's'; }, 1000);
      });
      else p = api('PUT', '/auth/v1/user', { password: pw }, S && S.access_token).then(function () { say('Senha alterada!', true); notify(); setTimeout(close, 1100); });
      p.catch(function (er) { say(er.message); }).then(function () { if (!cool) btn.disabled = false; });
    });
    function done() { close(); notify(); }
  }
  function close() { if (modal) { modal.remove(); modal = null; document.body.style.overflow = ''; } }
  function logout() {
    var t = S && S.access_token; menuOpen = false; store(null); notify();
    if (t) api('POST', '/auth/v1/logout', null, t).catch(function () {});
  }

  /* ---------- retorno do Google / link de e-mail ----------
     ?code=…                     PKCE (Google e confirmação de cadastro)
     ?token_hash=…&type=recovery link do e-mail de recuperação com o modelo personalizado (veja README: funciona em qualquer navegador e resiste a antivírus de e-mail)
     #access_token=…&type=recovery link padrão de recuperação do Supabase (também funciona em qualquer navegador)
     Qualquer outro token no #hash é recusado (seria login CSRF). */
  function fromUrl() {
    var q = new URLSearchParams(location.search), hq = new URLSearchParams(location.hash.replace(/^#/, ''));
    var g = function (k) { return q.get(k) || hq.get(k); };
    var raw = g('error_description') || (g('error') ? (g('error_code') || g('error')) : ''), out = null;
    if (raw) out = { error: nice({ error_description: raw, error_code: g('error_code') || '' }, 0) };
    else if (q.get('code')) out = { code: q.get('code') };
    else if (q.get('token_hash') && q.get('type') === 'recovery') out = { tokenHash: q.get('token_hash') };
    else if (hq.get('access_token')) out = hq.get('type') === 'recovery' && hq.get('refresh_token') ? { recovery: { access_token: hq.get('access_token'), refresh_token: hq.get('refresh_token'), expires_in: +hq.get('expires_in') || 3600 } } : { error: 'Esse tipo de link de acesso não é mais aceito. Entre com o seu e-mail e senha.' };
    else return null;
    ['code', 'error', 'error_code', 'error_description', 'token_hash', 'type'].forEach(function (k) { q.delete(k); });
    try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '')); } catch (e) {} // tira código e tokens do endereço
    return out;
  }

  window.Auth = {
    ready: null,
    get user() { return userOf(S); }, get required() { return !!(CFG.enabled && CFG.required); }, get enabled() { return !!CFG.enabled; },
    open: open, logout: logout, onChange: function (f) { subs.push(f); },
    // Chamada ao banco do Supabase (PostgREST) com o token da pessoa logada; as regras RLS garantem que só vê o que é dela.
    rest: function (method, path, body, extra) {
      return ensureFresh().then(function () {
        if (!CFG.enabled || !S) throw new Error('Entre na sua conta.');
        return origFetch(CFG.url + '/rest/v1' + path, { method: method, headers: Object.assign({ apikey: CFG.anonKey, Authorization: 'Bearer ' + S.access_token, 'Content-Type': 'application/json' }, extra || {}), body: body === undefined ? undefined : JSON.stringify(body) });
      }).then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) throw new Error((j && (j.message || j.hint)) || 'Erro ' + r.status); return j; }); });
    },
  };

  window.Auth.ready = origFetch('/api/config').then(function (r) { return r.json(); }).then(function (c) {
    CFG = Object.assign({ enabled: false, required: false }, c.auth || {});
    if (!CFG.enabled) return;
    var h = fromUrl(); S = load();
    // Botão do Google automático: se o Supabase diz que o provedor está ligado, mostra o botão (só some se GOOGLE_LOGIN=0 no servidor).
    var autoG = CFG.google || CFG.googleOff ? Promise.resolve() : api('GET', '/auth/v1/settings').then(function (s) { if (s && s.external && s.external.google) CFG.google = true; }).catch(function () {});
    var chain = Promise.resolve(), after = null;
    var askNew = function () { after = function () { open('newpass'); }; };
    var fail = function (msg) { after = function () { open('login', msg); }; };
    var LOST = 'Não consegui concluir o acesso neste navegador: o link foi aberto em outro navegador ou aplicativo. Se você estava confirmando o cadastro, o e-mail já está confirmado e é só entrar com e-mail e senha. Se estava entrando com o Google, tente de novo por aqui.';
    if (h && h.error) fail(h.error);
    else if (h && h.recovery) { // link padrão de recuperação (#access_token): confere o token e mostra de qual conta é antes de pedir a senha
      chain = api('GET', '/auth/v1/user', null, h.recovery.access_token).then(function (u) { store(fromToken(Object.assign({ user: u }, h.recovery))); askNew(); }).catch(function (er) { fail(er.status === 401 || er.status === 403 ? 'Esse link expirou ou já foi usado. Peça um novo.' : er.message); });
    } else if (h && h.tokenHash) {
      chain = api('POST', '/auth/v1/verify', { type: 'recovery', token_hash: h.tokenHash }).then(function (j) { store(fromToken(j)); askNew(); }).catch(function (er) { fail(er.message); });
    } else if (h && h.code) {
      var pk = pkceTake();
      if (pk) chain = api('POST', '/auth/v1/token?grant_type=pkce', { auth_code: h.code, code_verifier: pk.v }).then(function (j) {
        store(fromToken(j));
        // voltou do Google: leva a pessoa de volta à página onde ela estava (o Supabase sempre devolve na raiz)
        if (pk.next && pk.next !== location.pathname && /^\/(?!\/)[\w\/.-]*$/.test(pk.next)) { location.replace(pk.next); return new Promise(function () {}); }
      }).catch(function (er) { fail(er.message || 'Link inválido ou expirado. Tente de novo.'); });
      else if (!S) fail(LOST);
    }
    return autoG.then(function () { return chain; }).then(function () { return ensureFresh(); }).then(function () { notify(); if (after) after(); });
  }).catch(function () {});
  document.addEventListener('DOMContentLoaded', function () { render(); });
})();
