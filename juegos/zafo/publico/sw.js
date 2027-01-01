// Siempre se usa lo que está publicado. Lo que ya se bajó se guarda para que Jugar solo abra sin internet. También enseña los avisos.
const PAGINA = `<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zafo</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;background:#241631;color:#fff;font:500 17px/1.4 system-ui,sans-serif}h1{margin:0;font-size:32px}p{margin:0;color:#d9cbe6}button{min-height:54px;border:0;border-radius:16px;background:#ffc42e;color:#1b1320;font:800 17px system-ui,sans-serif}</style>
<h1>Sin internet</h1><p>Tu partida está a salvo. Conéctate y sigue donde ibas.</p><button onclick="location.reload()">Intentar de nuevo</button><script>addEventListener('online',()=>location.reload());setInterval(()=>navigator.onLine&&location.reload(),4000)</script></html>`;

const CAJA = 'zafo-1', ARCHIVOS = '/zafo/assets/', LISTA = '/zafo/archivos.json';
/** La página con la que se abre el juego en esta dirección (esta y la de antes tienen cada una la suya). */
const ENTRADA = new URL(self.registration.scope).pathname;
const caja = () => caches.open(CAJA);
/** Un archivo completo y de verdad: si falta, el sitio puede contestar con una página en su lugar. */
const sirve = r => r.status === 200 && r.type === 'basic' && !(r.headers.get('Content-Type') || '').includes('text/html');
const buena = (r, tipo) => r.ok && r.type === 'basic' && !r.redirected && (r.headers.get('Content-Type') || '').includes(tipo);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const { request: q } = e, url = new URL(q.url);
  if (q.method !== 'GET' || url.origin !== location.origin) return;
  if (q.mode === 'navigate') { if (url.pathname === ENTRADA) e.respondWith(abre(e)); } // bajar la app va directo
  // Estos llevan su huella en el nombre: si cambian, se llaman de otro modo. Por eso se puede usar el guardado sin preguntar.
  else if (url.pathname.startsWith(ARCHIVOS)) e.respondWith(archivo(q));
});
/** Primero lo publicado. Si no hay internet, el sitio falla o tarda demasiado, lo guardado. */
async function abre(e) {
  const guardada = await caja().then(c => c.match(ENTRADA)).catch(() => undefined);
  const red = fetch(e.request).then(r => { if (buena(r, 'text/html')) { const copia = r.clone(); e.waitUntil(caja().then(c => c.put(ENTRADA, copia)).catch(() => {})); } return r; });
  if (!guardada) return red.catch(() => new Response(PAGINA, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  return Promise.race([red.then(r => (r.status >= 500 ? guardada.clone() : r), () => guardada.clone()), new Promise(r => setTimeout(() => r(guardada.clone()), 6000))]);
}
async function archivo(q) {
  const c = await caja().catch(() => null), ya = await c?.match(q.url).catch(() => undefined);
  // El sonido se pide por pedazos en algunos celulares: eso va directo.
  if (ya && !q.headers.has('range')) return ya;
  const r = await fetch(q);
  if (c && sirve(r)) await c.put(q.url, r.clone()).catch(() => {});
  return r;
}
/** Baja lo que falte de la versión publicada y tira lo de las anteriores. Lo pide el juego cuando ya abrió y está en calma. */
async function guardaTodo() {
  const r = await fetch(LISTA, { cache: 'no-store' });
  if (!buena(r, 'json')) return;
  const lista = (await r.json()).map(f => new URL(ARCHIVOS + f, location.origin).href), c = await caja(), hay = (await c.keys()).map(q => q.url);
  let falta = 0;
  for (const f of lista) if (!hay.includes(f)) { const x = await fetch(f).catch(() => null); if (x && sirve(x)) await c.put(f, x); else falta++; }
  // La página y los archivos van juntos: lo de la versión anterior se tira hasta tener completa la nueva.
  if (falta) return;
  const pagina = await fetch(ENTRADA, { cache: 'no-store' });
  if (!buena(pagina, 'text/html')) return;
  await c.put(ENTRADA, pagina);
  for (const u of hay) if (new URL(u).pathname.startsWith(ARCHIVOS) && !lista.includes(u)) await c.delete(u);
}
self.addEventListener('message', e => { if (e.data?.guarda) e.waitUntil(guardaTodo().catch(() => {})); });

// ---- avisos
const CASA = '/zafo/', ANTES = '/me-debes-una/'; // la de cuando se llamaba así: sigue abriendo, con este mismo archivo
const ventanas = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => [CASA, ANTES].some(d => new URL(c.url).pathname.startsWith(d)));
/** Le pregunta a una pantalla abierta qué sala está viendo. Su dirección no sirve: aquí llega la de cuando se abrió. */
const salaDe = c => new Promise(r => { const { port1, port2 } = new MessageChannel(); port1.onmessage = e => r(e.data); setTimeout(r, 600); c.postMessage({ queSala: true }, [port2]); });

self.addEventListener('push', e => e.waitUntil((async () => {
  let a = {};
  try { a = e.data.json(); } catch { /* sin datos: se avisa que hay algo */ }
  // Quien ya está viendo esa sala se entera en la pantalla.
  const vistas = await Promise.all((await ventanas()).filter(c => c.visibilityState === 'visible').map(salaDe));
  if (a.sala && vistas.includes(a.sala)) return;
  await self.registration.showNotification(a.titulo || 'Zafo', {
    body: a.cuerpo || 'Entra a ver qué pasó.', lang: 'es-MX', icon: `${CASA}icono-v3-192.png`, badge: `${CASA}aviso-v2.png`,
    tag: a.etiqueta || 'mdu', renotify: true, data: { sala: a.sala || '' },
  });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const sala = e.notification.data?.sala ?? '';
  e.waitUntil((async () => {
    const abiertas = await ventanas(), c = abiertas.find(x => x.visibilityState === 'visible') ?? abiertas[0];
    if (c) {
      c.postMessage({ abrir: sala });
      try { await c.focus(); return; } catch { /* esa ventana ya no se puede traer: se abre otra */ }
    }
    await self.clients.openWindow(ENTRADA + (sala && `?sala=${sala}`)).catch(() => {});
  })());
});
