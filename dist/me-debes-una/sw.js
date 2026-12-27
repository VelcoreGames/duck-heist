// No guarda nada del juego: siempre se usa lo que está publicado. Solo evita la pantalla de error cuando se abre sin internet.
const PAGINA = `<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Me Debes Una</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;background:#241631;color:#fff;font:500 17px/1.4 system-ui,sans-serif}h1{margin:0;font-size:32px}p{margin:0;color:#d9cbe6}button{min-height:54px;border:0;border-radius:16px;background:#ffc42e;color:#1b1320;font:800 17px system-ui,sans-serif}</style>
<h1>Sin internet</h1><p>Tu partida está a salvo. Conéctate y sigue donde ibas.</p><button onclick="location.reload()">Intentar de nuevo</button><script>addEventListener('online',()=>location.reload());setInterval(()=>navigator.onLine&&location.reload(),4000)</script></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => new Response(PAGINA, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
