// Siempre se usa lo que está publicado. Lo que ya se bajó se guarda para que todo abra sin internet.
const PAGINA = `<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin internet</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;background:#eef1ec;color:#12302b;font:500 17px/1.4 system-ui,sans-serif}h1{margin:0;font-size:32px}p{margin:0}button{min-height:54px;border:0;border-radius:6px;background:#12302b;color:#fff;font:700 17px system-ui,sans-serif}</style>
<h1>Sin internet</h1><p>Conéctate una vez para que los juegos se guarden aquí. Después abren sin internet.</p><button onclick="location.reload()">Intentar de nuevo</button><script>addEventListener('online',()=>location.reload());setInterval(()=>navigator.onLine&&location.reload(),4000)</script></html>`;

const ENTRADA = new URL(self.registration.scope).pathname, ARCHIVOS = `${ENTRADA}assets/`, LISTA = `${ENTRADA}archivos.json`, CUENTA = '/cuenta.js';
const CAJA = `chiripa-1`, caja = () => caches.open(CAJA);
/** Un archivo completo y de verdad: si falta, el sitio puede contestar con una página en su lugar. */
const sirve = r => r.status === 200 && r.type === 'basic' && !(r.headers.get('Content-Type') || '').includes('text/html');
const buena = (r, tipo) => r.ok && r.type === 'basic' && !r.redirected && (r.headers.get('Content-Type') || '').includes(tipo);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const { request: q } = e, url = new URL(q.url);
  if (q.method !== 'GET' || url.origin !== location.origin) return;
  if (q.mode === 'navigate') { if (url.pathname === ENTRADA) e.respondWith(abre(e, ENTRADA, 'text/html')); } // bajar la app va directo
  else if (url.pathname === CUENTA) e.respondWith(abre(e, CUENTA, 'javascript'));
  // Estos llevan su huella en el nombre: si cambian, se llaman de otro modo. Por eso se puede usar el guardado sin preguntar.
  else if (url.pathname.startsWith(ARCHIVOS)) e.respondWith(archivo(q));
});
/** Primero lo publicado. Si no hay internet, el sitio falla o tarda demasiado, lo guardado. */
async function abre(e, clave, tipo) {
  const guardada = await caja().then(c => c.match(clave)).catch(() => undefined);
  const red = fetch(e.request).then(r => { if (buena(r, tipo)) { const copia = r.clone(); e.waitUntil(caja().then(c => c.put(clave, copia)).catch(() => {})); } return r; });
  if (!guardada) return red.catch(() => (clave === ENTRADA ? new Response(PAGINA, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : Response.error()));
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
/** Baja lo que falte de la versión publicada y tira lo de las anteriores. Lo pide el juego cuando ya abrió y está en calma. Dice si ya está todo. */
async function guardaTodo() {
  const r = await fetch(LISTA, { cache: 'no-store' });
  if (!buena(r, 'json')) return false;
  const lista = (await r.json()).map(f => new URL(ARCHIVOS + f, location.origin).href), c = await caja(), hay = (await c.keys()).map(q => q.url);
  let falta = 0;
  for (const f of lista) if (!hay.includes(f)) { const x = await fetch(f).catch(() => null); if (x && sirve(x)) await c.put(f, x); else falta++; }
  // La página y los archivos van juntos: lo de la versión anterior se tira hasta tener completa la nueva.
  if (falta) return false;
  const pagina = await fetch(ENTRADA, { cache: 'no-store' });
  if (!buena(pagina, 'text/html')) return false;
  await c.put(ENTRADA, pagina);
  // En la primera visita, la cuenta se pide antes de que este archivo esté al mando: se guarda aquí.
  const cuenta = await fetch(CUENTA).catch(() => null);
  if (cuenta && buena(cuenta, 'javascript')) await c.put(CUENTA, cuenta);
  for (const u of hay) if (new URL(u).pathname.startsWith(ARCHIVOS) && !lista.includes(u)) await c.delete(u);
  return true;
}
self.addEventListener('message', e => { if (e.data?.guarda) e.waitUntil(guardaTodo().catch(() => false).then(si => e.source?.postMessage({ guardado: si }))); });
