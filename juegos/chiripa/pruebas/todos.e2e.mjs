// Abre los 46 juegos en sus tres niveles y pica al azar en cada uno: avisa si algo truena o no cabe en la pantalla.
// Uso: node pruebas/todos.e2e.mjs [segundos por juego] [carpeta para fotos] [juegos separados por coma]   (antes: npm run build del juego)
import { createRequire } from 'node:module';
import { levantar } from './servidor.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright'), [, , seg = '3', fotos = '', solo = ''] = process.argv;
const IDS = ['ajedrez', 'damas', 'chinas', 'domino', 'cuatro', 'reversi', 'naval', 'timbiriche', 'gato', 'cinco', 'molino', 'mancala', 'backgammon', 'ultima', 'conquian', 'rummy', 'poker', 'veintiuna', 'brisca', 'escoba', 'siete', 'dudo', 'burro', 'mentirosa', 'presidente', 'piedad', 'solitario', 'spider', 'blanca', 'trece', 'picos', 'sudoku', 'minas', 'dosmil', 'nono', 'quince', 'hanoi', 'senku', 'secreta', 'sopa', 'adivina', 'bloques', 'mahjong', 'tubos', 'memoria', 'repite'];
const EXTRA = { chinas: { facil: { gente: '6' } }, domino: { dificil: { gente: 'parejas' } }, ultima: { dificil: { gente: '4' } }, dudo: { facil: { gente: '2' }, dificil: { gente: '4' } }, burro: { facil: { gente: '2' }, dificil: { gente: '4' } }, mentirosa: { facil: { gente: '2' }, dificil: { gente: '4' } }, rummy: { dificil: { gente: '3' } }, presidente: { dificil: { gente: '4' } }, piedad: { facil: { gente: '2' }, dificil: { gente: '4' } }, poker: { dificil: { gente: '4' } }, timbiriche: { dificil: { tam: '6' } }, secreta: { facil: { modo: 'libre' }, normal: { modo: 'libre' }, dificil: { modo: 'libre' } } };
const L = IDS.filter(id => !solo || solo.split(',').includes(id)).flatMap(id => ['facil', 'normal', 'dificil'].map(nivel => [id, { nivel, ...EXTRA[id]?.[nivel] }]));
const CEL = { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, userAgent: devices['Pixel 7'].userAgent }, PC = { viewport: { width: 1280, height: 720 } };
const s = await levantar(), b = await chromium.launch(); let malos = 0;

async function prueba(donde, [id, op = {}]) {
  const c = await b.newContext({ ...(donde === 'pc' ? PC : CEL), serviceWorkers: 'block' }), p = await c.newPage(), mal = [];
  p.on('pageerror', e => mal.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) mal.push(m.text().slice(0, 160)); });
  await p.addInitScript(([id, op]) => { localStorage.setItem('vg_ahora_no_chiripa', Date.now()); localStorage.ch_prisa = '1'; if (!localStorage.ch_opciones) localStorage.ch_opciones = JSON.stringify({ [id]: op }); }, [id, op]);
  const foto = n => fotos && p.screenshot({ path: `${fotos}/${donde}-${id}${Object.values(op).join('')}${n}.png` });
  let r = {};
  try {
    await p.goto(`${s.url}?juego=${id}`); await p.locator('.pie .boton').click(); await p.waitForTimeout(1300); await foto('');
    r = await p.evaluate(async ms => {
      const pausa = t => new Promise(si => setTimeout(si, t)), hasta = performance.now() + ms, x = { toques: 0, finales: 0, alto: 0, ancho: 0 };
      while (performance.now() < hasta) {
        const fin = document.querySelector('.solo-fin'); if (fin) { x.finales++; await pausa(150); fin.querySelector('.boton.amarillo').click(); await pausa(250); continue; }
        if (document.querySelector('.solo-falla')) return { ...x, falla: true };
        const l = [...document.querySelectorAll('main.solo button:not(:disabled)')].filter(n => !n.closest('.solo-arriba') && n.offsetParent !== null), h = l.filter(n => n.closest('.hoja')), q = h.length ? h : l, n = q[Math.floor(Math.random() * q.length)];
        const toca = (n, t, x, y) => n.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button: 0 }));
        if (n) { const k = n.getBoundingClientRect(), y = [k.x + k.width / 2, k.y + k.height / 2]; try { toca(n, 'pointerdown', ...y); toca(n, 'pointerup', ...y); } catch { /* no hay dedo que atrapar */ } n.click(); x.toques++; }
        const campo = document.querySelector('.no-campo,.so-letras,.dosmil'); if (campo && Math.random() < .5) { const k = campo.getBoundingClientRect(); for (const t of ['pointerdown', 'pointermove', 'pointerup']) toca(campo, t, k.x + Math.random() * k.width, k.y + Math.random() * k.height); }
        if (Math.random() < .3) dispatchEvent(new KeyboardEvent('keydown', { key: ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'a', 'Enter', '5', 'Backspace'][Math.floor(Math.random() * 8)], bubbles: true }));
        await pausa(Math.random() < .2 ? 260 : 45);
        if (!document.querySelector('.solo-fin,.hoja')) { x.alto = Math.max(x.alto, document.documentElement.scrollHeight); x.ancho = Math.max(x.ancho, document.documentElement.scrollWidth); }
      }
      return x;
    }, Number(seg) * 1000);
    await foto('-fin');
  } catch (e) { mal.push(`no abre: ${e.message.slice(0, 200)}`); }
  const v = (donde === 'pc' ? PC : CEL).viewport, falla = mal.length || r.falla || (!r.toques && id !== 'sopa') || r.alto > v.height || r.ancho > v.width; if (falla) malos++;
  console.log(falla ? 'MAL' : 'ok ', donde, id, Object.values(op).join(' '), `toques ${r.toques} finales ${r.finales} ${r.ancho}x${r.alto}`, [...new Set(mal)].slice(0, 3).join(' | '));
  await c.close();
}
const cola = ['cel', 'pc'].flatMap(d => L.map(x => [d, x]));
await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = cola.shift());) await prueba(...x); }));
await b.close(); await s.cerrar(); console.log(malos ? `${malos} con problemas` : 'Todo bien'); process.exit(malos ? 1 : 0);
