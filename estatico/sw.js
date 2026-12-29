/* Service worker: responde os endereços de imagem que, no app, vinham do servidor Node. */
importScripts('js/comum.js');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const ICON = 'https://api.iconify.design';
const no = () => new Response('não encontrado', { status: 404 });
async function cached(url) {
  const c = await caches.open('animae-imagens');
  let r = await c.match(url);
  if (!r) { r = await fetch(url, { mode: 'cors' }); if (r.ok) await c.put(url, r.clone()); }
  return r;
}
async function icon(q) {
  let id = q.get('id');
  if (!id) {
    const s = await (await cached(ICON + '/search?limit=12&prefixes=noto,fluent-emoji-flat,twemoji,openmoji,flat-color-icons&query=' + encodeURIComponent(q.get('q') || ''))).json();
    id = (s.icons || [])[0];
  }
  if (!/^[a-z0-9-]+:[a-z0-9-]+$/.test(id || '')) return no();
  return cached(ICON + '/' + id.replace(':', '/') + '.svg?height=256');
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;
  if (u.pathname === '/api/icon') e.respondWith(icon(u.searchParams).catch(no));
  else if (u.pathname.startsWith('/api/media/file/')) e.respondWith(DB.get('media:' + u.pathname.slice(16)).then(m => m ? new Response(m.blob, { headers: { 'Content-Type': m.blob.type } }) : no()));
  else if (u.pathname === '/api/media/preview') e.respondWith(DB.get('tok:' + u.searchParams.get('t')).then(m => m ? fetch(m.preview) : no()).catch(no));
});
