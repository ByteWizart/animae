// Ponto de entrada do servidor dentro do app Android (nodejs-mobile).
// O Node do nodejs-mobile vem sem ICU (sem "Intl"): fornece só o que os créditos usam.
if (typeof Intl === 'undefined') {
  const two = n => String(n).padStart(2, '0');
  globalThis.Intl = { DateTimeFormat: function (locale) {
    return { format: t => { const d = new Date(t === undefined ? Date.now() : t);
      return locale === 'en-CA' ? d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate())
        : two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()); } };
  } };
}
// Node 18 não tem o "crypto" global que a biblioteca de voz (msedge-tts) usa.
if (!globalThis.crypto) globalThis.crypto = require('crypto').webcrypto;
const fs = require('fs'), path = require('path'), util = require('util');
const log = path.join(process.env.DATA_DIR, 'servidor.log');
try { fs.mkdirSync(process.env.DATA_DIR, { recursive: true }); fs.writeFileSync(log, ''); } catch {}
for (const k of ['log', 'warn', 'error']) console[k] = (...a) => { try { fs.appendFileSync(log, util.format(...a) + '\n'); } catch {} };
process.on('uncaughtException', e => console.error(e));
require('../server.js');
