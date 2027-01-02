// Un robot juega en la página real. uso: node pruebas/robot.mjs <camino|rey|trono>
//  camino: pasos 1 al 7 con dedo, recarga a medio viaje y retoma.  rey: pasos 14 al 16, vence, compra una mejora, deja el viaje 2 y cobra.  trono: último rey, Legado y borrar avance.
import { CEL, abre, sirve } from './ayuda.mjs';
const que = process.argv[2], s = await sirve(); s.nube.google = false; const { b, p, J, listo } = await abre(s.url, CEL), exige = (x, t) => { if (!x) throw new Error(`${que}: ${t}`); };
const mundo = que === 'trono' ? 4 : 0;
await J(`{const j=__juego,q=Object.assign(j.R.perfilNuevo(),{visto:true});if(${mundo}===4)Object.assign(q,{abierto:4,coronas:15,record:[16,16,16,16,3]});j.perfil=q;j.elige(${mundo})}`); await p.click('#b-partir');
if (que === 'rey') await J('__juego.salta(14)'); if (que === 'trono') await J('__juego.salta(16)');
const t0 = Date.now(), vistos = new Set(); let cartas = 0, recargado = false;
const juega = async (sigue) => {
  while (Date.now() - t0 < 60000) {
    const q = await J("!document.getElementById('panel').hidden?'panel':__juego.modo"); vistos.add(q); if (q === 'panel' || !(await sigue())) return q;
    if (q === 'pelea') await J("{const q=__juego.pelea;if(q&&!q.fin){const v=Math.min(60,q.e.max*.1);if(q.e.vida>v)q.e.vida=v;if(q.fase==='aviso'&&q.t<.2)document.getElementById('lienzo').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));}}");
    if (q === 'carta' && !(await J("document.getElementById('carta')?.classList.contains('suelta')??true"))) { await p.waitForTimeout(350); const k = await p.locator('#carta').boundingBox({ timeout: 1000 }).catch(() => null); if (k) { const d = cartas++ % 3 ? 150 : -150, x = k.x + k.width / 2, y = k.y + 60; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + d / 2, y, { steps: 2 }); await p.mouse.move(x + d, y, { steps: 2 }); await p.mouse.up(); } }
    if (q === 'altar') await p.click('#don-0', { timeout: 1500 }).catch(() => {});
    await p.waitForTimeout(40);
  } throw new Error(`${que}: se acabó el tiempo en el paso ${await J('__juego.viaje?.paso')}`);
};
const paso = () => J('__juego.viaje?.paso');
if (que === 'camino') {
  await juega(async () => (await paso()) < 5); const antes = await J('JSON.stringify({e:Object.keys(__juego.viaje.equipo),d:__juego.viaje.dones,o:__juego.viaje.oro})'); await p.reload(); await listo(); recargado = true; exige((await p.textContent('#b-partir')).includes('paso 5'), 'no retomó'); exige(antes === await J('JSON.stringify({e:Object.keys(__juego.viaje.equipo),d:__juego.viaje.dones,o:__juego.viaje.oro})'), 'retomó distinto'); await p.click('#b-partir'); await juega(async () => (await paso()) < 7);
} else {
  exige(await juega(async () => true) === 'panel', 'no llegó al final'); const t = await p.textContent('#panel h2');
  if (que === 'rey') {
    exige(t === 'El rey ha caído', t); exige(await J('__juego.perfil.abierto') === 1, 'no abrió el mundo 2'); await p.click('#b-vuelve'); const o = await J('__juego.perfil.oro'); await p.click('#m-filo'); exige(await J('__juego.perfil.mejoras.filo') === 1 && await J('__juego.perfil.oro') < o, 'no compró'); exige((await p.textContent('#d-nombre')).includes('Ciénaga'), 'no pasó al mundo 2');
    await p.click('#b-partir'); await p.click('#b-pausa'); await J('__juego.viaje.oro=40'); const a = await J('__juego.perfil.oro'); await p.click('#b-deja'); exige(await J('__juego.perfil.oro') === a + 40 && await J('__juego.viaje') === null && await J('__juego.modo') === 'campamento', 'no cobró al salir'); await p.waitForTimeout(2500); exige(await J('__juego.modo') === 'campamento', 'el viaje siguió solo');
  } else {
    exige(t === 'El trono está vacío', t); await p.click('#b-trono'); const q = await J('__juego.perfil'); exige(q.legado === 1 && q.abierto === 0 && q.coronas === 0, 'Legado mal'); exige((await p.textContent('#c-fama')).includes('Legado 1'), 'no se ve el Legado'); exige(await J('__juego.R.calcula(__juego.R.viajeNuevo(__juego.perfil,0),__juego.perfil).vida') > await J('{const R=__juego.R,p=R.perfilNuevo();R.calcula(R.viajeNuevo(p,0),p).vida}'), 'el Legado no da fuerza');
    await p.click('#b-ajustes'); await p.click('#b-borra'); exige(await J('__juego.perfil.legado') === 1, 'borró a la primera'); await p.click('#b-borra'); exige(await J('__juego.perfil.legado') === 0, 'no borró');
  }
}
console.log(que, 'bien', JSON.stringify({ seg: (Date.now() - t0) / 1000, cartas, recargado, vistos: [...vistos], errores: p.errores })); await b.close(); s.cierra(); process.exitCode = p.errores.length ? 1 : 0;
