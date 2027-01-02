// Graba una partida de Zafo en tres celulares a la vez, para el escenario del inicio. Usa la base y el servidor de sus pruebas: no toca las salas de verdad.
// Uso (antes: npm install en juegos/zafo/pruebas): node sitio/herramientas/zafo-partida.mjs <carpeta de trabajo>. Deja ahí partida-{ana,beto,lupe}-v2.mp4 y su .webp; van a sitio/media/zafo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { levantarBase } from '../../juegos/zafo/pruebas/base.mjs';
import { levantarServidor } from '../../juegos/zafo/pruebas/servidor.mjs';
import { sePuede } from '../../juegos/zafo/src/naipes.ts';
import { MODOS } from '../../juegos/zafo/src/textos.ts';

const S = process.argv[2], RAIZ = fileURLToPath(new URL('../..', import.meta.url)), { chromium } = createRequire(import.meta.url)('playwright'), DURA = 12;
execFileSync('npx', ['vite', 'build', '--config', 'juegos/zafo/vite.config.ts', '--outDir', `${S}/web/zafo`, '--emptyOutDir', '--logLevel', 'warn'], { cwd: RAIZ, stdio: 'inherit' });
const db = await levantarBase(), web = await levantarServidor(db, `${S}/web`), nav = await chromium.launch();
try {
  const [ana, beto, lupe] = await Promise.all(['Ana', 'Beto', 'Lupe'].map(async quien => {
    const c = await nav.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block' });
    await c.addInitScript(l => { try { localStorage.mdu_guias_v2 = l; } catch { /* página en blanco */ } }, JSON.stringify(MODOS.map(m => m.id)));
    const p = await c.newPage(); p.quien = quien; p.setDefaultTimeout(9000); return p;
  })), gente = [ana, beto, lupe], boton = (p, name) => p.getByRole('button', { name });
  await ana.goto(`${web.origen}/zafo/`); await boton(ana, 'Crear una sala').click();
  await ana.locator('.modo-juego').filter({ has: ana.getByText('Última carta', { exact: true }) }).click(); await boton(ana, /^Amigos/).click(); await ana.getByLabel('¿Cómo te dicen?').fill('Ana'); await boton(ana, 'Crear sala').click();
  await ana.getByText('Pasa el código').first().waitFor(); const codigo = (await ana.locator('.codigo-grande').textContent()).trim();
  for (const p of [beto, lupe]) { await p.goto(`${web.origen}/zafo/?sala=${codigo}`); await p.getByLabel('Tu nombre').fill(p.quien); await boton(p, 'Entrar a la sala').click(); await p.getByText('Pasa el código').first().waitFor(); }
  await boton(ana, 'Empezar').click(); for (const p of gente) await p.locator('.manita button').first().waitFor(); await ana.waitForTimeout(3500);
  const tomas = await Promise.all(gente.map(async p => {
    const d = `${S}/cuadros-${p.quien}`, l = []; rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); const c = await p.context().newCDPSession(p);
    c.on('Page.screencastFrame', e => { const f = `${d}/${String(l.length).padStart(4, '0')}.jpg`; writeFileSync(f, Buffer.from(e.data, 'base64')); l.push([f, e.metadata.timestamp]); c.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
    await c.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 780, maxHeight: 1560 }); return { p, l, c, d };
  }));
  // Juegan solos: quien tiene el turno pone una carta; si no puede, toma una. La pantalla ya no dice cuáles van, así que se ve en la base.
  const t0 = Date.now() / 1000;
  while (Date.now() / 1000 - t0 < DURA + 1) {
    const [u] = await db.sql('select mesa,color from public.mdu_ultimas'), van = Array.from({ length: 104 }, (_, n) => n).filter(n => sePuede(u, n));
    for (const p of gente) await p.evaluate(van => {
      const b = [...document.querySelectorAll('button')].filter(x => !x.disabled && x.offsetParent), dice = r => b.find(x => r.test(x.textContent.trim())), hoja = document.querySelector('dialog[open]');
      if (hoja) { [...hoja.querySelectorAll('button')].find(x => /Corazón|Luna|Hoja|Sol|Ana|Beto|Lupe/.test(x.textContent))?.click(); return; }
      const grita = dice(/^¡Última carta!$/); if (grita) { grita.click(); return; } const l = b.filter(x => x.matches('.manita [data-sirve]') && van.includes(+x.dataset.k));
      if (l.length) { (l.find(x => !/Me debes|Cambia/.test(x.getAttribute('aria-label') ?? x.textContent)) ?? l[0]).click(); return; } (dice(/^Quedármela/) ?? b.find(x => x.matches('.monton')))?.click();
    }, van);
    await ana.waitForTimeout(950);
  }
  for (const { p, l, c, d } of tomas) {
    await c.send('Page.stopScreencast'); const n = `${S}/partida-${p.quien.toLowerCase()}-v2`, va = l.map(([f, t], i) => [f, Math.max(t, t0), l[i + 1]?.[1] ?? t0 + DURA]).filter(([, a, z]) => z > a && a < t0 + DURA);
    writeFileSync(`${d}/l.txt`, va.map(([f, a, z]) => `file '${f}'\nduration ${(z - a).toFixed(4)}`).join('\n') + `\nfile '${va.at(-1)[0]}'`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${d}/l.txt`, '-vf', `fps=24,scale=440:-2,tpad=stop_mode=clone:stop_duration=${DURA}`, '-t', String(DURA), '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-crf', '29', '-preset', 'slow', '-movflags', '+faststart', '-an', `${n}.mp4`]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '10.2', '-i', `${n}.mp4`, '-frames:v', '1', `${n}.png`]); execFileSync('convert', [`${n}.png`, '-quality', '80', `${n}.webp`]);
  }
} finally { await nav.close(); await web.cerrar?.(); await (db.apagar ?? db.cerrar)?.(); }
process.exit(0);
