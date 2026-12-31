// No guarda nada del juego: siempre se usa lo que está publicado. Evita la pantalla de error cuando se abre sin internet y enseña los avisos.
const PAGINA = `<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zafo</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;background:#241631;color:#fff;font:500 17px/1.4 system-ui,sans-serif}h1{margin:0;font-size:32px}p{margin:0;color:#d9cbe6}button{min-height:54px;border:0;border-radius:16px;background:#ffc42e;color:#1b1320;font:800 17px system-ui,sans-serif}</style>
<h1>Sin internet</h1><p>Tu partida está a salvo. Conéctate y sigue donde ibas.</p><button onclick="location.reload()">Intentar de nuevo</button><script>addEventListener('online',()=>location.reload());setInterval(()=>navigator.onLine&&location.reload(),4000)</script></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => new Response(PAGINA, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});

// ---- avisos
const CASA = '/zafo/', ANTES = '/me-debes-una/'; // la de cuando se llamaba así: sigue abriendo, con este mismo archivo
const AQUI = new URL(self.registration.scope).pathname;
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
