// Guarda Trono Vacío en el aparato para jugar sin internet. Con internet siempre se abre lo publicado; la copia es para cuando no hay.
// construir.mjs llena la versión y los archivos.
const VERSION = '{{VERSION}}', ARCHIVOS = ['{{ARCHIVOS}}'], CAJA = `trono-vacio-${VERSION}`, PAGINA = '/trono-vacio/', ESPERA = 5000;

self.addEventListener('install', e => e.waitUntil((async () => {
  const caja = await caches.open(CAJA), pagina = await fetch(PAGINA, { cache: 'no-store' });
  // Si agarra la publicación a medias no guarda nada; lo intenta en la siguiente visita.
  if (!pagina.ok || !(await pagina.clone().text()).includes(VERSION)) { await caches.delete(CAJA); throw new Error('La página es de otra versión'); }
  await caja.addAll(ARCHIVOS);
  await caja.put(PAGINA, pagina);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const c of await caches.keys()) if (c.startsWith('trono-vacio-') && c !== CAJA) await caches.delete(c);
  await self.clients.claim();
})()));

/** La página publicada; si no contesta a tiempo o falla, la copia. */
async function pagina(pedido) {
  const red = fetch(pedido).then(r => (r.status < 500 ? r : Promise.reject(r)));
  red.catch(() => {});
  try { return await Promise.race([red, new Promise((_, no) => setTimeout(no, ESPERA))]); } catch { return (await caches.match(PAGINA)) ?? red.catch(r => (r instanceof Response ? r : Response.error())); }
}
self.addEventListener('fetch', e => {
  const ruta = new URL(e.request.url);
  if (e.request.method !== 'GET' || ruta.origin !== location.origin) return;
  if (e.request.mode === 'navigate' && [PAGINA, PAGINA + 'index.html'].includes(ruta.pathname)) e.respondWith(pagina(e.request));
  else if (ARCHIVOS.includes(ruta.pathname)) e.respondWith(caches.match(ruta.pathname).then(r => r ?? fetch(e.request)));
});
