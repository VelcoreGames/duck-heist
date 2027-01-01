import { useSyncExternalStore } from 'react';
import { OTRA } from './casa';
import { yaInstalada } from './instalar';
import { plataforma } from './lugar';
import { ErrorNube, haySesion, llamar, quienSoy } from './nube';

/**
 * no: este navegador no puede. instalar: iPhone, primero hay que ponerlo en la pantalla de inicio.
 * viejo: iPhone sin iOS 16.4. bloqueados: la persona dijo que no y solo se cambia en los ajustes.
 */
export type EstadoAvisos = 'no' | 'instalar' | 'viejo' | 'bloqueados' | 'apagados' | 'prendidos';

const QUIERO = 'mdu_avisos', PREGUNTADO = 'mdu_avisos_pregunta';
const leer = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };

function calcular(): EstadoAvisos {
  const puede = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (plataforma === 'iphone' && !yaInstalada()) return 'instalar';
  if (!puede) return plataforma === 'iphone' ? 'viejo' : 'no';
  if (Notification.permission === 'denied') return 'bloqueados';
  return Notification.permission === 'granted' && leer(QUIERO) === 'si' ? 'prendidos' : 'apagados';
}
let estado = calcular();
const oyentes = new Set<() => void>();
const revisar = () => { const e = calcular(); if (e !== estado) { estado = e; oyentes.forEach(f => f()); } };
// El permiso se puede cambiar en los ajustes del celular mientras el juego está abierto.
document.addEventListener('visibilitychange', revisar);
export const useEstadoAvisos = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => estado);

let llave: Promise<string> | null = null;
/** Se pide antes del toque: Safari solo deja suscribirse justo después de que la persona toca. */
export function prepararAvisos(): Promise<string> {
  llave ??= llamar<{ llave: string | null }>('avisos_llave', {}, { crear: false }).then(r => { if (!r.llave) throw new ErrorNube('avisos_no_listos'); return r.llave; });
  llave.catch(() => { llave = null; });
  return llave;
}
const aBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const aTexto = (b: ArrayBuffer | null | undefined) => (b ? btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');

const registro = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new ErrorNube('avisos_fallo')), 10000))]);

async function suscribir() {
  const [r, l] = await Promise.all([registro(), prepararAvisos()]);
  let s = await r.pushManager.getSubscription();
  if (s && aTexto(s.options.applicationServerKey) !== l) { await s.unsubscribe(); s = null; }
  try { s ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(l) }); }
  catch { throw new ErrorNube('avisos_fallo'); }
  await llamar('avisos_prender', { p_direccion: s.endpoint, p_p256dh: aTexto(s.getKey('p256dh')), p_auth: aTexto(s.getKey('auth')), p_zona: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null }, { crear: false });
  renovadoPara = quienSoy();
  await apagarLosDeLaOtra().catch(() => { /* llegarían dobles hasta la próxima vez que se abra */ });
}

/** El juego abre en dos direcciones (casa.ts) y cada una tiene sus avisos: se quedan solo los de la última que se abrió. */
async function apagarLosDeLaOtra() {
  const r = await navigator.serviceWorker.getRegistration(OTRA);
  if (r?.scope.endsWith(OTRA)) await apagarEn(r);
}
async function apagarEn(r: ServiceWorkerRegistration) {
  const s = await r.pushManager.getSubscription();
  if (s) { await llamar('avisos_apagar', { p_direccion: s.endpoint }, { crear: false }); await s.unsubscribe(); }
}

/** Pide permiso y prende los avisos. Si la persona dice que no, solo cambia el estado. */
export async function prenderAvisos() {
  const permiso = await Notification.requestPermission();
  if (permiso === 'granted') { await suscribir(); guardar(QUIERO, 'si'); }
  revisar();
}
export async function apagarAvisos() {
  await apagarEn(await registro());
  await apagarLosDeLaOtra();
  renovadoPara = '';
  guardar(QUIERO, 'no');
  revisar();
}

/** En la computadora ya no se juega: si ahí quedaron avisos prendidos, se apagan. */
export const apagarSiPrendidos = async () => { if (estado === 'prendidos') await apagarAvisos().catch(() => { /* se intenta la próxima vez que se abra */ }); };

/** Al salir de la cuenta: este celular deja de recibir sus avisos. Si alguien entra después y abre una sala, se renuevan solos. */
export async function soltarAvisos() {
  if (estado !== 'prendidos') return;
  try {
    const s = await (await registro()).pushManager.getSubscription();
    if (s) await llamar('avisos_apagar', { p_direccion: s.endpoint }, { crear: false });
    await apagarLosDeLaOtra();
    renovadoPara = '';
  } catch { /* sin internet tampoco se puede salir, y ahí se avisa */ }
}

let renovadoPara = '';
/** Al abrir una sala: si están prendidos, confirma que este celular sigue apuntado, con la sesión de ahora. */
export async function renovarAvisos() {
  if (estado !== 'prendidos' || !haySesion() || renovadoPara === quienSoy()) return;
  try { await suscribir(); } catch { /* se intenta la próxima vez que se abra */ }
}

/** Ya estoy viendo esta sala: quita sus avisos de la barra. */
export async function quitarVistos(sala: string) {
  if (document.hidden || !('serviceWorker' in navigator)) return;
  try {
    for (const r of await navigator.serviceWorker.getRegistrations())
      for (const n of await r.getNotifications()) if ((n.data as { sala?: string } | null)?.sala === sala) n.close();
  } catch { /* sin avisos */ }
}

/**
 * La pregunta sale sola una vez; después queda en el marcador. Se repite si los quería y el celular ya no da permiso,
 * como al pasar del navegador a la app.
 */
export const convienePreguntar = () => (estado === 'apagados' || estado === 'instalar') && (leer(QUIERO) === 'si' || (leer(QUIERO) === null && leer(PREGUNTADO) === null));
export const yaPregunte = () => { guardar(PREGUNTADO, 'si'); if (estado !== 'prendidos' && leer(QUIERO) === 'si') guardar(QUIERO, 'no'); };
