// Guarda Duck Heist Móvil en el celular para poder jugar sin internet. Con internet siempre se abre lo publicado; la copia es para cuando no hay.
// scripts/build-routes.mjs llena estas dos líneas con los archivos de cada compilación.
const VERSION = 'sin-compilar';
const ARCHIVOS = [];
const CAJA = `duck-heist-${VERSION}`, PAGINA = '/duck-heist-movil/', NUBE = '/velcore-cloud.json', ESPERA = 5000;
const guardado = r => caches.match(r, { ignoreSearch: true, ignoreVary: true });

self.addEventListener('install', e => e.waitUntil((async () => {
  const caja = await caches.open(CAJA), pagina = await fetch(PAGINA, { cache: 'no-store' });
  // Si agarra la publicación a medias (página de una versión y archivos de otra) no guarda nada; lo intenta en la siguiente visita.
  const pide = [...(await pagina.clone().text()).matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1]);
  if (!pagina.ok || !pide.length || pide.some(a => !ARCHIVOS.includes(a))) { await caches.delete(CAJA); throw new Error('La página y sus archivos no son de la misma versión'); }
  await caja.addAll(ARCHIVOS);
  await caja.add(NUBE).catch(() => {});
  await caja.put(PAGINA, pagina);
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const c of await caches.keys()) if (c.startsWith('duck-heist-') && c !== CAJA) await caches.delete(c);
  await self.clients.claim();
})()));

/** Lo publicado; si no contesta a tiempo o falla, la copia. */
async function deLaRed(pedido, ruta) {
  const red = fetch(pedido).then(r => (r.status < 500 ? r : Promise.reject(r)));
  red.catch(() => {});
  try { return await Promise.race([red, new Promise((_, no) => setTimeout(no, ESPERA))]); } catch { return (await guardado(ruta)) ?? red.catch(r => (r instanceof Response ? r : Response.error())); }
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname === PAGINA && e.request.mode === 'navigate') e.respondWith(deLaRed(e.request, PAGINA));
  else if (url.pathname === NUBE) e.respondWith(deLaRed(e.request, NUBE));
  else if (ARCHIVOS.includes(url.pathname)) e.respondWith(guardado(url.pathname).then(r => r ?? fetch(e.request)));
});
