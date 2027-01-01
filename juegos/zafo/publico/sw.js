// El juego completo se guarda en el celular: abre más rápido, y también sin internet. Si hay internet, siempre manda lo publicado. Aquí también llegan los avisos.
const PAGINA = `<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zafo</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;background:#241631;color:#fff;font:500 17px/1.4 system-ui,sans-serif}h1{margin:0;font-size:32px}p{margin:0;color:#d9cbe6}button{min-height:54px;border:0;border-radius:16px;background:#ffc42e;color:#1b1320;font:800 17px system-ui,sans-serif}</style>
<h1>Sin internet</h1><p>Tu partida está a salvo. Conéctate y sigue donde ibas.</p><button onclick="location.reload()">Intentar de nuevo</button><script>addEventListener('online',()=>location.reload());setInterval(()=>navigator.onLine&&location.reload(),4000)</script></html>`;

const CASA = '/zafo/', ANTES = '/me-debes-una/'; // la de cuando se llamaba así: sigue abriendo, con este mismo archivo
const AQUI = new URL(self.registration.scope).pathname;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// ---- lo guardado
const CAJA = `zafo-1 ${AQUI}`, LISTAS = `${AQUI}listas`, DEMASIADO = 2500;
const caja = () => caches.open(CAJA), busca = async clave => { try { return await (await caja()).match(clave, { ignoreVary: true }); } catch { return undefined; } };
/** El sitio contesta con una página cuando un archivo ya no está: eso no se guarda como si fuera el archivo. */
const esPagina = r => (r.headers.get('Content-Type') || '').includes('text/html'), entero = r => r.status === 200 && r.type === 'basic' && !r.redirected;
const sinInternet = () => new Response(PAGINA, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

self.addEventListener('fetch', e => {
  const { request: q } = e, { origin, pathname: p } = new URL(q.url);
  if (q.method !== 'GET' || origin !== location.origin || p.startsWith(`${CASA}descargas/`)) return;
  if (q.mode === 'navigate') e.respondWith(p === AQUI ? abre(q) : fetch(q).catch(sinInternet));
  // Estos traen su huella o su número en el nombre: si cambian, se llaman de otro modo. Por eso el guardado siempre sirve.
  else if (p.startsWith(`${CASA}assets/`) || /-v\d+(-[\w-]+)?\.(svg|png)$/.test(p)) e.respondWith(archivo(e));
});
/** La página: la publicada. Si no hay internet, el sitio falla o tarda demasiado, la guardada. */
async function abre(q) {
  const guardada = await busca(AQUI), red = fetch(q);
  if (!guardada) return red.catch(sinInternet);
  return Promise.race([red.then(r => (r.status < 500 ? r : guardada), () => guardada), new Promise(r => setTimeout(r, DEMASIADO, guardada))]);
}
async function archivo(e) {
  const q = e.request, ya = q.headers.has('range') ? undefined : await busca(q.url); // por pedazos, directo
  if (ya) return ya;
  const r = await fetch(q);
  if (entero(r) && !esPagina(r)) { const copia = r.clone(); e.waitUntil(caja().then(c => c.put(q.url, copia)).catch(() => {})); }
  return r;
}
/** Baja lo que falte de la versión publicada. La página se cambia hasta que ya están todos sus archivos, así que lo guardado siempre abre. */
async function guarda() {
  const [pagina, version] = await Promise.all([AQUI, `${AQUI}version.json`].map(u => fetch(u, { cache: 'no-store' })));
  if (!entero(pagina) || !esPagina(pagina) || !entero(version)) return false;
  const html = await pagina.clone().text(), { web, archivos } = await version.json();
  if (!web.split(' ').every(f => html.includes(f))) return false; // se está publicando justo ahora: una ya es la nueva y la otra no
  const c = await caja(), lista = archivos.map(f => new URL(CASA + f, location.origin).href), hay = new Set((await c.keys()).map(q => q.url)), faltan = lista.filter(u => !hay.has(u));
  while (faltan.length) await Promise.all(faltan.splice(0, 6).map(async u => { const r = await fetch(u); if (!entero(r) || esPagina(r)) throw new Error(u); await c.put(u, r); }));
  await c.put(AQUI, pagina);
  // Lo viejo se tira, menos lo de la versión anterior: puede haber una pantalla abierta con ella.
  const antes = await busca(LISTAS).then(r => r?.json()) ?? [], listas = String(antes[0]) === String(lista) ? antes : [lista, antes[0] ?? []], sirven = new Set(listas.flat());
  await c.put(LISTAS, new Response(JSON.stringify(listas)));
  for (const u of hay) if (new URL(u).pathname.startsWith(CASA) && u !== new URL(AQUI, location.origin).href && !u.endsWith('/listas') && !sirven.has(u)) await c.delete(u);
  return true;
}
let guardando = null;
self.addEventListener('message', e => {
  if (!e.data?.guardar) return;
  guardando ??= guarda().catch(() => false).finally(() => { guardando = null; });
  e.waitUntil(guardando.then(si => e.ports[0]?.postMessage(si)));
});

// ---- avisos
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
    await self.clients.openWindow(AQUI + (sala && `?sala=${sala}`)).catch(() => {});
  })());
});
