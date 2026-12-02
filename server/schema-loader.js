// Carrega public/js/schema.js lendo o arquivo como texto (em vez de require).
// Motivo: na Vercel, um arquivo carregado com require é embutido no código da função e deixa de existir como arquivo,
// e aí o navegador recebia 404 em /js/schema.js. Lendo com fs, o arquivo continua sendo servido normalmente.
const fs = require('fs'), path = require('path');
const m = { exports: {} };
new Function('module', 'exports', fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'schema.js'), 'utf8'))(m, m.exports);
module.exports = m.exports;
