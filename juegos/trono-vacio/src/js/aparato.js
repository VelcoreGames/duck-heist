// Dónde se juega y lo que es del aparato: instalar, sin internet, versión nueva y el botón Atrás de Android.
const D = document.documentElement.dataset, UA = navigator.userAgent;
export const NUMERO = D.numero, HUELLA = D.huella; // los llena construir.mjs
export const ANDROID = /Android/i.test(UA), IPHONE = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const sesion = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };

/** Quita un dato de la dirección y lo entrega. */
function toma(k) { const u = new URL(location.href), v = u.searchParams.get(k); if (v !== null) { u.searchParams.delete(k); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } return v; }

// La app de Android abre el juego con ?app=N, su número; dura mientras siga abierta.
const APP_N = (() => { const n = toma('app'); if (/^\d{1,6}$/.test(n ?? '')) sesion('trono-vacio:app', n); return +(sesion('trono-vacio:app') ?? n) || 0; })();
/** pc: computadora. cel: navegador del celular. app: la app de Android. Cada lugar enseña solo lo suyo. */
export const LUGAR = APP_N ? 'app' : ANDROID || IPHONE ? 'cel' : 'pc';

const publicada = async () => (await fetch('version.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) })).json();
export const baja = (a) => { const e = document.createElement('a'); e.href = `descargas/${a.archivo}`; e.download = a.archivo; e.click(); };

// ── Instalar ──
let evento = null, puesta = LUGAR === 'app' || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); evento = e; }); addEventListener('appinstalled', () => { evento = null; puesta = true; });
export const instala = {
  pedido: toma('instalar') !== null,
  get puede() { return LUGAR === 'cel' && !puesta; },
  get navegador() { return !!evento; },
  async app() { try { return (await publicada()).app; } catch { return null; } },
  async delNavegador() { const e = evento; evento = null; try { await e?.prompt(); } catch { /* dijo que no */ } },
};

// ── Versión nueva: la del juego abierto en el navegador y la de la app instalada ──
let visto = 0;
export const nueva = {
  web: '', app: null,
  async mira() {
    if (Date.now() - visto < 6e4) return; visto = Date.now();
    try { const p = await publicada(); this.app = APP_N && p.app && APP_N < p.app.codigo ? p.app : null; this.web = p.web && p.web !== HUELLA && p.web !== sesion('trono-vacio:web') ? p.version : ''; if (this.web) this.huella = p.web; } catch { /* sin internet: se revisa después */ }
  },
  abre() { sesion('trono-vacio:web', this.huella); location.reload(); },
};

// ── Atrás de Android: cierra lo que esté abierto o pone pausa; en la hoguera, sale ──
// Se gasta un paso extra del historial, que se repone al siguiente toque.
export function atras(enRaiz, alVolver) {
  if (!ANDROID) return () => {}; let callado = false; const puesto = () => history.state?.tv === 1;
  const mira = () => { if (callado) return; if (enRaiz()) { if (puesto()) { callado = true; history.back(); } } else if (!puesto()) history.pushState({ tv: 1 }, ''); };
  addEventListener('popstate', () => { if (callado) { callado = false; return; } alVolver(); });
  addEventListener('pointerup', () => setTimeout(mira, 60), true); return mira;
}

export const sinInternet = () => navigator.serviceWorker?.register('sw.js').catch(() => { /* sin copia para jugar sin internet */ });
