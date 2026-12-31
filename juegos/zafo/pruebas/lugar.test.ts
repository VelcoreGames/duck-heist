// Cada versión enseña solo lo suyo: la PC, cosas de PC; la app de Android, cosas de la app; el navegador del celular, cosas de celular.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { lugarDe } from '../src/lugar.ts';

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15';
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1';

test('reconoce en dónde se está jugando', () => {
  const de = (ua: string, o: Partial<Parameters<typeof lugarDe>[0]> = {}) => lugarDe({ ua, dedos: 0, conDedo: false, app: false, ...o });
  for (const ua of [WINDOWS, MAC, LINUX]) assert.deepEqual(de(ua), { lugar: 'pc', plataforma: 'otra' }, ua);
  assert.equal(de(WINDOWS, { dedos: 10, conDedo: true }).lugar, 'pc', 'una laptop con pantalla táctil sigue siendo PC');
  assert.deepEqual(de(ANDROID, { dedos: 5, conDedo: true }), { lugar: 'cel', plataforma: 'android' });
  assert.deepEqual(de(ANDROID, { dedos: 5, conDedo: true, app: true }), { lugar: 'app', plataforma: 'android' });
  assert.deepEqual(de(LINUX, { dedos: 5, conDedo: true, app: true }), { lugar: 'app', plataforma: 'android' }, 'en una tablet la app se presenta como computadora');
  assert.equal(de(LINUX, { dedos: 5, conDedo: true }).lugar, 'cel', 'el celular que pide el sitio de escritorio');
  assert.deepEqual(de(IPHONE, { dedos: 5, conDedo: true }), { lugar: 'cel', plataforma: 'iphone' });
  assert.deepEqual(de(MAC, { dedos: 5, conDedo: true }), { lugar: 'cel', plataforma: 'iphone' }, 'el iPad se presenta como Mac');
});

/** Todos los textos del juego tal como quedan en un lugar, con su nombre. Cada lugar se lee en su propio programa: se deciden al cargar. */
function textosEn(ua: string, app: boolean): [string, string][] {
  const src = new URL('../src/', import.meta.url).href;
  return JSON.parse(execFileSync(process.execPath, ['--no-warnings', '--input-type=module', '-e', `
    const pc = ${ua === WINDOWS};
    Object.defineProperty(globalThis, 'navigator', { value: { userAgent: ${JSON.stringify(ua)}, maxTouchPoints: pc ? 0 : 5 }, configurable: true });
    globalThis.location = new URL('https://velcoregames.com/zafo/${app ? '?app=6' : ''}'); globalThis.matchMedia = q => ({ matches: /coarse/.test(q) && !pc });
    const t = await import('${src}textos.ts'), b = await import('${src}textosBaraja.ts'), n = await import('${src}textosNuevos.ts'), j = await import('${src}textosMesas.ts'), sale = [];
    const junta = (n, x, hondo = 0) => {
      if (typeof x === 'string') sale.push([n, x]);
      else if (typeof x === 'function') { for (const a of [['Ana', 2, 3], [2, 3, 4], [null]]) try { junta(n, x(...a), hondo + 1); } catch { /* pide otra cosa */ } }
      else if (x && typeof x === 'object' && hondo < 6) for (const [k, v] of Object.entries(x)) junta(n + '.' + k, v, hondo + 1);
    };
    for (const k of ['ERRORES', 'MODOS', 'GRUPOS', 'T', 'R', 'U']) junta(k, t[k]);
    for (const m of t.MODOS) junta('comoVa.' + m.id, t.comoVa({ tipo: m.id, duracion: 'semana', modo: 'amigos' }));
    for (const k of ['B', 'REGLAS_BARAJA', 'RETOS']) junta(k, b[k]);
    for (const k of ['N', 'M', 'COMO_NUEVOS', 'REGLAS_NUEVAS', 'PAPELES']) junta(k, n[k]);
    for (const k of ['J', 'COMO_MESAS', 'REGLAS_MESAS', 'CARAS_PIRINOLA']) junta(k, j[k]);
    process.stdout.write(JSON.stringify(sale));`], { encoding: 'utf8', maxBuffer: 1 << 26 }));
}
const malos = (l: [string, string][], palabras: RegExp, soloAllá: RegExp) => l.filter(([n, t]) => palabras.test(t) && !soloAllá.test(n)).map(([n, t]) => `${n}: ${t}`);

/** Lo que en ese lugar nunca se abre: la hoja de instalar, los pasos del iPhone y la actualización de la app. */
const INSTALAR = /^T\.(instalar|descargarApk|apkSub|pasosIphone|pasoPase|pase|copiarPase|tengoPase|escribePase|usarPase|avisosIphone|avisosViejo|avisosBloqueados\.iphone)/;

test('la PC no habla de celular, de vibrar, de tocar ni de la app', () => {
  const l = textosEn(WINDOWS, false); assert.ok(l.length > 400, `solo se leyeron ${l.length} textos`);
  // El QR sí es para el celular de quien va a entrar.
  const allá = new RegExp(`${INSTALAR.source}|^T\\.(qrSub|appNueva|actualizaApp|sonidosSub|avisosBloqueados\\.(app|web))`);
  assert.deepEqual(malos(l, /celular|\bcel\b|vibr|iPhone|Android|\bAPK\b|\bapp\b|(^|[^eE] )[Tt]oca (para|otra|una|uno|tu|su|la|el|")|[Tt]ócala/, allá), []);
  assert.ok(l.some(([, t]) => /en esta computadora/.test(t)) && l.some(([, t]) => /[Hh]az clic/.test(t)));
});
test('la app de Android no habla de computadora, de clics, del navegador ni de instalarse', () => {
  const l = textosEn(ANDROID, true), allá = new RegExp(`${INSTALAR.source}|^T\\.(googleOtroNavegador|avisosBloqueados\\.(web|pc))`);
  assert.deepEqual(malos(l, /computadora|\b[Cc]lic\b|navegador|Safari|Chrome|iPhone|pestaña|[Ii]nstalar/, allá), []);
  assert.ok(l.some(([, t]) => /la app cerrada/.test(t)));
});
test('el navegador del celular no habla de computadora ni de clics', () => {
  assert.deepEqual(malos(textosEn(ANDROID, false), /computadora|\b[Cc]lic\b/, /^T\.avisosBloqueados\.pc/), []);
});
