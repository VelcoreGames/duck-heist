import cinta from './sonidos/sonidos.mp3';
import mapa from './sonidos/mapa.json';

export type Sonido = keyof typeof mapa.sonidos;
export interface Suena { s: Sonido; db?: number; cuando?: number; }

/** Todos los sonidos vienen en un solo archivo; `mapa` dice en qué segundo empieza cada uno. Se arman con la receta de juegos/zafo/herramientas/sonidos. */
const CLIPS = mapa.sonidos as unknown as Record<Sonido, [number, number][]>;
export const SONIDOS = Object.keys(CLIPS) as Sonido[];

const CLAVE = 'ch_sonidos';
let prendidos = (() => { try { return localStorage.getItem(CLAVE) !== 'no'; } catch { return true; } })();
export const sonidosPrendidos = () => prendidos;

let ctx: AudioContext | null = null, salida: AudioNode, audio: AudioBuffer | null = null, corrido = 0, bajando: Promise<void> | null = null;
let gesto = -1e4;
const anterior: Partial<Record<Sonido, number>> = {}, ultima: Partial<Record<Sonido, number>> = {};

/** Baja y abre el archivo una sola vez. No necesita que hayan tocado la pantalla. */
function bajar(): Promise<void> {
  return bajando ??= (async () => {
    const datos = await (await fetch(cinta)).arrayBuffer();
    const b = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(datos);
    // Cada celular le suma un silencio distinto al principio de un MP3: el chasquido dice de cuánto fue.
    const x = b.getChannelData(0), hasta = Math.floor(0.2 * b.sampleRate);
    let pico = 0;
    for (let i = 1; i < hasta; i++) if (Math.abs(x[i]) > Math.abs(x[pico])) pico = i;
    corrido = pico / b.sampleRate - mapa.clic;
    audio = b;
  })().catch(() => { bajando = null; });
}

/** Los celulares solo dejan sonar después de que tocan la pantalla. */
function despertar() {
  if (!prendidos) return;
  gesto = performance.now();
  void bajar();
  if (!ctx) {
    // En iPhone: que se junte con la música de la persona en vez de callarla, y que respete el botón de silencio.
    const sesion = (navigator as { audioSession?: { type: string } }).audioSession;
    if (sesion) try { sesion.type = 'ambient'; } catch { /* navegador viejo */ }
    try { ctx = new AudioContext(); } catch { return; }
    // Freno: si se juntan varios sonidos, no truena. El compresor sube 1.7 dB por su cuenta y aquí se le quitan.
    const freno = new DynamicsCompressorNode(ctx, { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.12 });
    const baja = new GainNode(ctx, { gain: 0.82 });
    freno.connect(baja).connect(ctx.destination);
    salida = freno;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

let espera: Sonido | null = null;

/** Hace sonar algo. `db` lo sube o baja, `cuando` lo deja para dentro de unos segundos. */
export function suena(s: Sonido, { db = 0, cuando = 0 }: Omit<Suena, 's'> = {}) {
  espera = null;
  const ya = performance.now();
  if (!prendidos || !ctx || document.hidden) return;
  const reciente = ya - gesto < 700;
  if (!audio) { if (reciente) void bajar().then(() => { if (audio && performance.now() - ya < 700) suena(s, { db, cuando }); }); return; }
  // Sin permiso para sonar no se guarda nada: si no, saldría todo junto con el siguiente toque.
  if (ctx.state !== 'running' && !reciente) return;
  if (!cuando) { if (ya - (ultima[s] ?? -1e4) < 45) return; ultima[s] = ya; }
  const clips = CLIPS[s];
  let i = Math.floor(Math.random() * clips.length);
  if (i === anterior[s]) i = (i + 1) % clips.length;
  anterior[s] = i;
  const [desde, dura] = clips[i];
  const fuente = new AudioBufferSourceNode(ctx, { buffer: audio });
  // Los que traen varias versiones son golpes de papel: se mueven tantito para que nunca suenen iguales.
  if (clips.length > 1) fuente.playbackRate.value = 0.97 + Math.random() * 0.06;
  fuente.connect(new GainNode(ctx, { gain: 10 ** (db / 20) })).connect(salida);
  fuente.start(ctx.currentTime + cuando, desde + corrido, dura + 0.02);
}

/** Una nota de marimba, hecha aquí mismo: `f` en hertz y cuánto dura en segundos. */
export function nota(f: number, dura = 0.4) {
  if (!prendidos || !ctx || document.hidden || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  for (const [veces, fuerza, cae] of [[1, 0.34, dura], [3.9, 0.07, dura * 0.3]]) {
    const o = new OscillatorNode(ctx, { frequency: f * veces, type: 'sine' }), g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fuerza, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + cae + 0.12);
    o.connect(g).connect(salida); o.start(t); o.stop(t + cae + 0.15);
  }
}

/** Suena solo si este mismo toque no hizo sonar otra cosa. Así un botón que abre una hoja no suena dos veces. */
export function siNadaMas(s: Sonido) {
  if (!espera) setTimeout(() => { if (espera) suena(espera); });
  espera = s;
}

export function ponerSonidos(si: boolean) {
  prendidos = si;
  try { localStorage.setItem(CLAVE, si ? 'si' : 'no'); } catch { /* opcional */ }
  if (si) { despertar(); suena('prende'); } else { espera = null; void ctx?.close(); ctx = null; }
}

/** Le pone sonido a todo lo que se toca. Un botón con `data-suena` escoge el suyo; vacío, se calla. */
export function escucharToques() {
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) document.addEventListener(e, despertar, { capture: true, passive: true });
  document.addEventListener('click', e => {
    const b = (e.target as Element).closest?.<HTMLElement>('button, a[href]');
    if (!b) return;
    const s = b.dataset.suena ?? (b.matches('.boton, .modo, .modo-juego') ? 'boton' : 'toque');
    if (s) siNadaMas(s as Sonido);
  }, { capture: true });
  document.addEventListener('change', e => {
    const i = e.target as HTMLInputElement;
    if (i.type === 'checkbox') siNadaMas(i.checked ? 'prende' : 'apaga');
  }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) void ctx?.suspend(); else ctx?.resume().catch(() => {}); });
  // Se baja cuando la página ya cargó, para que el primer toque suene. Quien cuida sus datos lo baja hasta que toca.
  const ahorra = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (prendidos && !ahorra) (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500)))(() => void bajar());
}
