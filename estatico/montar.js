// Gera a pasta docs/ (site 100% estático) a partir do mesmo código do app. Rode: node estatico/montar.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'docs');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, s) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const copy = (from, to) => { fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true }); fs.cpSync(path.join(root, from), path.join(out, to), { recursive: true }); };
const swap = (s, a, b) => { if (typeof a === 'string' ? !s.includes(a) : !a.test(s)) throw new Error('Não achei para trocar: ' + a); return s.replace(a, () => b); };

fs.rmSync(out, { recursive: true, force: true });
for (const f of ['audio', 'schema', 'theme', 'motor-extra', 'motor-extra2', 'personagens', 'cenarios', 'estudio', 'criar', 'modo3d', 'liso', 'canal', 'historia-guia', 'desenho-guia', 'historia']) copy(`public/js/${f}.js`, `js/${f}.js`);
for (const f of ['app.js', 'app.css', 'videos.js', 'mediabunny.min.js']) copy('public/app/' + f, 'app/' + f);
copy('public/css', 'css'); copy('public/looks', 'looks'); copy('public/bg', 'bg'); copy('public/vendor', 'vendor'); copy('public/favicon.svg', 'favicon.svg'); copy('public/historia-exemplo.json', 'historia-exemplo.json'); copy('public/desenho-exemplo.json', 'desenho-exemplo.json');
for (const [a, b] of [['estatico/comum.js', 'js/comum.js'], ['estatico/local.js', 'js/local.js'], ['estatico/depois.js', 'js/depois.js'], ['estatico/config.js', 'js/config.js'], ['estatico/sw.js', 'sw.js'], ['estatico/estatico.css', 'css/estatico.css']]) copy(a, b);

// o código do servidor que roda no navegador, com um "require" mínimo
const wrap = (name, code) => `__defs.${name} = (module, exports, require, process) => {\n${code}\n};\n`;
write('js/nucleo.js', `// GERADO por estatico/montar.js. Não edite.
const __defs = {}, __cache = {};
const __isIP = h => /^(\\d{1,3}\\.){3}\\d{1,3}$/.test(h) ? 4 : h.includes(':') ? 6 : 0;
function __mod(n) {
  if (n === 'net') return { isIP: __isIP };
  if (n === 'schema-loader') return SCHEMA_MOD;
  if (!__cache[n]) { const m = { exports: {} }; __cache[n] = m; __defs[n](m, m.exports, p => __mod(p.replace(/^\\.\\//, '').replace(/\\.js$/, '')), { env: {} }); }
  return __cache[n].exports;
}
const SCHEMA_MOD = (() => { const module = { exports: {} }, exports = module.exports;\n${read('public/js/schema.js')}\n; return module.exports; })();
${wrap('ai', read('server/ai.js'))}${wrap('providers', read('server/providers.js'))}`);

const nav = here => `<nav class="topnav"><a class="brand" href="./"><i></i>Animaê</a>${[['./', 'Criar'], ['videos.html', 'Meus vídeos'], ['config.html', 'Configurações']].map(([u, t]) => `<a class="nl" href="${u}"${u === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const before = '<script src="js/comum.js"></script>\n<script src="js/nucleo.js"></script>\n<script src="js/local.js"></script>\n';
const after = '<script src="app/mediabunny.min.js"></script><script src="app/app.js"></script><script src="js/depois.js"></script>';

let h = read('public/index.html');
h = h.replace(/<meta (property="og:|name="twitter:)[^>]*>\n/g, '');
h = swap(h, /<nav class="topnav">[\s\S]*?<\/nav>/, nav('./'));
h = swap(h, /<footer>[\s\S]*?<\/footer>/, '');
h = h.replace(/<script src="js\/(auth|guia|cupom|suporte)\.js"><\/script>\n/g, '').replace(/<a href="\/docs#json">Docs<\/a>/, 'Docs do projeto');
h = swap(h, '</head>', '<link rel="stylesheet" href="app/app.css"><link rel="stylesheet" href="css/estatico.css"></head>');
h = swap(h, '<script src="js/audio.js"></script>', before + '<script src="js/audio.js"></script>');
h = swap(h, '</body>', after + '</body>');
write('index.html', h);

let v = read('public/app/videos.html').replace('src="/js/theme.js"', 'src="js/theme.js"').replace('href="/css/ui.css">', 'href="css/ui.css"><link rel="stylesheet" href="app/app.css"><link rel="stylesheet" href="css/estatico.css">');
v = swap(v, '<div class="wrap">', nav('videos.html') + '<div class="wrap">');
v = swap(v, '<script src="/app/videos.js"></script>', before + '<script src="app/videos.js"></script>' + after);
write('videos.html', v);
write('config.html', read('estatico/config.html').replace('__NAV__', nav('config.html')));
write('.nojekyll', '');
console.log('docs/ pronto.');
