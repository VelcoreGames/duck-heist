// Graba los videos y las fotos de la página jugando de verdad, cuadro por cuadro: un robot pelea y la página solo avanza cuando se le pide.
// Uso: node construir.mjs; NODE_PATH=$(npm root -g) node herramientas/pagina.mjs graba <carpeta> <escena>…   |   junta <carpeta>   (necesita Playwright y ffmpeg)
// Cada escena tarda cerca de un minuto: se pueden grabar varias a la vez. CEL=1 saca solo sus fotos, en celular.
import { execFileSync } from 'node:child_process'; import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { CEL, PC, abre, sirve } from '../pruebas/ayuda.mjs';
const FPS = 30, MEDIA = fileURLToPath(new URL('../../../sitio/media/', import.meta.url)), [, , orden, DIR, ...pide] = process.argv;

/** El reloj de la página: corre solo mientras carga; al grabar avanza de a un cuadro, también las animaciones de CSS. */
const reloj = (semilla) => {
  let n = semilla, ahora = 0, id = 1, cola = new Map(), espera = new Map(); const raf = requestAnimationFrame.bind(window), azar = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
  Math.random = azar; crypto.getRandomValues = (l) => { for (let i = 0; i < l.length; i++) l[i] = azar() * 2 ** 32; return l; }; performance.now = () => ahora; window.solo = true;
  window.requestAnimationFrame = (f) => { cola.set(id, f); return id++; }; window.cancelAnimationFrame = (k) => cola.delete(k);
  window.setTimeout = (f, ms = 0, ...a) => { espera.set(id, { en: ahora + ms, f: () => f(...a) }); return id++; }; window.clearTimeout = (k) => espera.delete(k);
  window.tic = (ms) => { ahora += ms; for (const [k, q] of [...espera]) if (q.en <= ahora) { espera.delete(k); q.f(); } const c = cola; cola = new Map(); for (const f of c.values()) f(ahora); };
  window.mueve = (ms) => { for (const a of document.getAnimations()) { if (a.q === undefined) { a.q = 0; a.pause(); } a.q += ms; const fin = a.effect.getComputedTiming().endTime; if (a.q >= fin) a.finish(); else a.currentTime = a.q; } };
  const late = () => { if (window.solo) window.tic(1000 / 60); raf(late); }; raf(late);
};
/** El robot: bloquea a tiempo, usa sus habilidades y se equipa lo que le sale. */
const robot = () => {
  const $ = (q) => document.querySelector(q); let carta = 0, altar = 0;
  window.juega = (s) => {
    const q = window.__juego.pelea, modo = window.__juego.modo;
    if (modo === 'pelea' && q && !q.fin) { if (q.fase === 'aviso' && q.t <= q.s.perfecto * 0.55 && q.guardia < 0) dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); else if (!window.sinHab && Math.floor(s * 30) % 34 === 20) for (const k of '123') dispatchEvent(new KeyboardEvent('keydown', { key: k })); }
    if (modo === 'carta' && $('#carta')) { if (++carta === 38) $('#b-pone').click(); } else carta = 0; if (modo === 'altar') { if (++altar === 42) $('#don-1')?.click(); } else altar = 0;
  };
  /** Arma un viaje: mundo, paso, fuerza del equipo, arma y vida del enemigo. */
  window.pon = ({ mundo, paso, tipo = 'espada', rareza = 2, vida, yo = 1, falta = [], oro = 180 }) => {
    const j = window.__juego, R = j.R, t = R.dado(mundo * 31 + paso), p = Object.assign(R.perfilNuevo(), { visto: true, carta1: true, abierto: 4, viajes: 6, coronas: (1 << mundo) - 1, oro: 2480, record: [16, 16, 16, 16, 9], mejoras: { filo: 9, vigor: 8, hierro: 7, ojo: 4, suerte: 2, codicia: 3 } });
    j.perfil = p; j.elige(mundo); document.getElementById('b-partir').click(); const v = j.viaje;
    for (const r of R.RANURAS) if (!falta.includes(r)) for (let n = 0; n < 400; n++) { const c = R.sacaCarta(t, { mundo, paso: Math.max(paso, 4), suerte: 6, piso: rareza, ranura: r }); if (c.rareza === rareza && (r !== 'arma' || c.tipo === tipo)) { v.equipo[r] = c; break; } }
    v.oro = oro; v.dones = ['filo', 'sangre', 'eco'].filter((d) => R.DONES[d]); const s = R.calcula(v, p); v.vida = Math.round(s.vida * yo); window.vidaDe = vida; j.salta(paso);
  };
  /** El enemigo llega con la vida justa para que la pelea quepa en la toma. */
  window.ajustaVida = () => { const q = window.__juego.pelea; if (q && !q.puesta) { q.puesta = true; if (window.vidaDe) { q.e.max = Math.round(q.s.ataque * window.vidaDe) || q.e.max; q.e.vida = q.e.max; } q.e.dano = Math.min(q.e.dano, q.s.vida * 0.16); } };
};
/** s: segundos. previo: cuánto corre antes de grabar. foto: en qué segundos se guarda una imagen. */
const ESCENAS = {
  hoguera: { s: 3, arma: `(() => { const j = __juego; j.perfil = Object.assign(j.R.perfilNuevo(), { visto: true, abierto: 4, coronas: 7, viajes: 9, oro: 2480, record: [16, 16, 16, 5, 0], mejoras: { filo: 9, vigor: 8, hierro: 7, ojo: 4, suerte: 2, codicia: 3 } }); j.elige(0); })()`, previo: 1, foto: [1] },
  bosque: { s: 8, semilla: 5, arma: `pon({ mundo: 0, paso: 5, rareza: 1, falta: ['yelmo', 'botas', 'anillo'], vida: 12, oro: 64 })`, previo: 0.2, foto: [0.4, 3.2, 4] },
  carta: { s: 3, semilla: 9, arma: `pon({ mundo: 2, paso: 11, rareza: 2, tipo: 'espada', oro: 210 }); __juego.reparte({ mundo: 2, paso: 12, piso: 3, ranura: 'arma' }); 0`, previo: 0.1, foto: [0.9] },
  altar: { s: 3, semilla: 4, arma: `pon({ mundo: 3, paso: 4, rareza: 2, vida: 1, oro: 156 })`, previo: 0.2, desde: "__juego.modo==='altar'", foto: [1.1] },
  cienaga: { s: 8, semilla: 12, arma: `pon({ mundo: 1, paso: 9, tipo: 'dagas', rareza: 2, vida: 14, oro: 131 })`, previo: 0.2, foto: [0.6, 3.5, 5] },
  reina: { s: 6, semilla: 3, arma: `pon({ mundo: 1, paso: 16, tipo: 'espada', rareza: 3, vida: 40, oro: 402 })`, previo: 0.2, desde: "__juego.modo==='pelea'", foto: [1.6, 3] },
  castillo: { s: 8, semilla: 8, arma: `pon({ mundo: 2, paso: 16, tipo: 'baculo', rareza: 3, vida: 44, oro: 530 })`, previo: 0.2, desde: "__juego.modo==='pelea'", foto: [1.5, 3.1, 5] },
  escarcha: { s: 8, semilla: 2, arma: `pon({ mundo: 3, paso: 16, tipo: 'espada', rareza: 3, vida: 44, oro: 611 })`, previo: 0.2, desde: "__juego.modo==='pelea'", foto: [1.5, 3, 5] },
  fosa: { s: 11, semilla: 6, arma: `pon({ mundo: 4, paso: 16, tipo: 'hacha', rareza: 4, vida: 21, oro: 1240 })`, previo: 0.2, foto: [0.8, 4, 6] },
};
async function graba(n, s, nav) {
  const e = ESCENAS[n], cel = process.env.CEL === '1', d = join(DIR, n); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); s.nube.google = false;
  const c = await nav.newContext({ ...(cel ? { ...CEL, viewport: { width: 390, height: 760 }, deviceScaleFactor: 3 } : { ...PC, viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }), serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', (x) => console.log(n, 'ERROR', x.message)); await p.addInitScript(reloj, e.semilla ?? 7); await p.addInitScript(robot);
  await p.goto(s.url); await p.waitForFunction("document.getElementById('carga')?.hidden && window.__juego", null, { timeout: 60000 }); await p.evaluate("document.fonts.ready.then(() => { window.solo = false; })"); await p.evaluate(e.arma);
  const un = (t) => p.evaluate((q) => { for (let i = 0; i < 2; i++) { ajustaVida(); tic(1000 / 60); } juega(q); mueve(1000 / 30); }, t); let t = 0; for (; t < (e.previo ?? 0); t += 1 / FPS) await un(t); if (e.desde) for (let i = 0; i < 600 && !(await p.evaluate(e.desde)); i++, t += 1 / FPS) await un(t);
  for (let k = 0; k < (cel ? Math.max(...e.foto) + 0.05 : e.s) * FPS; k++) { await un(t + k / FPS); if (!cel) await p.screenshot({ path: join(d, `${String(k).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 95 }); const f = e.foto.findIndex((x) => Math.round(x * FPS) === k); if (f >= 0) await p.screenshot({ path: join(DIR, `${cel ? 'cel-' : ''}${n}-${f + 1}.png`) }); }
  await c.close(); if (!cel) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(d, '%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '10', '-preset', 'veryfast', join(DIR, n + '.mp4')]); rmSync(d, { recursive: true, force: true }); console.log(n, 'lista');
}
if (orden === 'graba') {
  const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright'), s = await sirve(), nav = await chromium.launch(); for (const n of pide) await graba(n, s, nav); await nav.close(); s.cierra();
}

// ── De las tomas salen los dos videos, las fotos y las pantallas del celular ──
// Cada pedazo: escena, desde y hasta qué segundo. Si cambian, sube su número aquí, en sitio/juegos.mjs y en sitio/escenas.mjs.
const V = { partida: 'v1', inicio: 'v1', fotos: 'v1', cel: 'v1' };
const PARTIDA = [['hoguera', 0.5, 2.3], ['bosque', 0.1, 6.4], ['carta', 0.1, 2.4], ['cienaga', 0.3, 6.2], ['altar', 0.2, 2.2], ['castillo', 0.3, 5.3], ['escarcha', 2.2, 6.6], ['fosa', 0.4, 10.2]];
const INICIO = [['bosque', 1.9, 4.1], ['carta', 0.5, 1.9], ['cienaga', 3.4, 5.2], ['castillo', 3.6, 5.3], ['fosa', 4.4, 7.4]];
const FOTOS = { fosa: ['fosa', 6], arana: ['bosque', 3.2], camino: ['fosa', 0.8], rey: ['castillo', 4.1], carta: ['carta', 0.9], cienaga: ['cienaga', 5], hielo: ['escarcha', 4.1], altar: ['altar', 1.1], hoguera: ['hoguera', 1] };
const CELES = { 'cel-pelea': 'cel-castillo-2', 'cel-carta': 'cel-carta-1', 'cel-fosa': 'cel-fosa-1' };
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]), webp = (a, b, w, h, q) => execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\na,b,w,h,q=sys.argv[1:]\nImage.open(a).convert("RGB").resize((int(w),int(h)),Image.LANCZOS if int(w)<1280 else Image.NEAREST).save(b,quality=int(q),method=6)', a, b, String(w), String(h), String(q)]);
if (orden === 'junta') {
  for (const d of ['fotos/trono-vacio', 'inicio', 'trono-vacio']) mkdirSync(join(MEDIA, d), { recursive: true });
  const une = (sale, l, crf, portada) => {
    const filtro = l.map(([, a, z], i) => `[${i}:v]trim=${a}:${z},setpts=PTS-STARTPTS[v${i}]`).join(';') + ';' + l.map((_, i) => `[v${i}]`).join('') + `concat=n=${l.length}:v=1[v]`;
    ff(...l.flatMap(([n]) => ['-i', join(DIR, n + '.mp4')]), '-filter_complex', filtro, '-map', '[v]', '-an', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf), '-preset', 'slow', '-movflags', '+faststart', join(MEDIA, sale + '.mp4'));
    ff('-ss', String(portada), '-i', join(MEDIA, sale + '.mp4'), '-frames:v', '1', join(DIR, 'portada.png')); webp(join(DIR, 'portada.png'), join(MEDIA, sale + '.webp'), 1280, 720, 78); console.log(sale, (statSync(join(MEDIA, sale + '.mp4')).size / 1e6).toFixed(2), 'MB');
  };
  une(`inicio/trono-vacio-${V.inicio}`, INICIO, 26, 0); une(`trono-vacio/partida-${V.partida}`, PARTIDA, 27, 4.6);
  for (const [n, [e, t]] of Object.entries(FOTOS)) { const f = join(DIR, `f-${n}.png`), s = join(MEDIA, 'fotos/trono-vacio', `${n}-${V.fotos}`); ff('-ss', String(t), '-i', join(DIR, e + '.mp4'), '-frames:v', '1', f); webp(f, s + '.webp', 1280, 720, 82); webp(f, s + '-chica.webp', 640, 360, 80); }
  for (const [n, e] of Object.entries(CELES)) if (existsSync(join(DIR, e + '.png'))) webp(join(DIR, e + '.png'), join(MEDIA, 'trono-vacio', `${n}-${V.cel}.webp`), 585, 1140, 84);
}
