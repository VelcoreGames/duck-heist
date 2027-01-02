// El mar, las islas que salen de la semilla y lo que cambia con cada clima. Uso: node --test juegos/migajas/pruebas/archipielago.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { blanco } from '../src/motor/acciones.ts';
import { BIOMA, BIOMAS, type Bioma } from '../src/motor/biomas.ts';
import { aIsla, aMar, BRUMA, carta, CENTRO, MURO, restos, rumboDe, viento } from '../src/motor/carta.ts';
import { C, DIA, ISLAS, N, RECETAS, S, VUELTA, type Isla } from '../src/motor/datos.ts';
import { meta } from '../src/motor/meta.ts';
import { abreMapa, guardaPanadero, Motor, nuevoMapa, nuevoPanadero } from '../src/motor/motor.ts';
import { camina, forma, ij, lejos, libre, px, py, VECINOS } from '../src/motor/mundo.ts';
import { choca, costaCerca, timon } from '../src/motor/navega.ts';
import { alMar, arrima, da, junto, nuevo, pasa, sereno, viajaA } from './ayuda.ts';

const bien = (q: string | null) => assert.equal(q, null), no = (q: string | null, r: RegExp) => assert.match(q ?? 'sí se pudo', r), semilla = (k: number) => (k * 2654435761) >>> 0;
/** Un panadero parado en una isla con ese clima, de cualquier semilla. */
function en(b: Bioma) { for (let k = 1; k < 300; k++) { const s = carta(semilla(k)).l.find(q => q.bioma === b && q.isla !== 'naufragio'); if (!s) continue; const { m, j } = nuevo(semilla(k)), t = m.tierra(s.isla); j.isla = s.isla; j.x = px(t.llegada); j.y = py(t.llegada); sereno(m); return { m, j, t, s }; } throw new Error(b); }
const zarpa = (m: Motor) => { const t = m.tierra('naufragio'); t.cosa[t.orilla] = C.barco; m.mapa.barco = true; sereno(m); bien(alMar(m)); };

test('cada semilla da su archipiélago: de 8 a 10 islas, separadas, adentro de la bruma y con los climas pedidos', () => {
  const primeros = new Set<string>(), donde = new Set<string>(); for (let k = 0; k < 400; k++) {
    const c = carta(semilla(k)), b = c.l.map(q => q.bioma), casa = c.de.naufragio!; assert.ok(c.l.length >= 8 && c.l.length <= 10, `${k}: ${c.l.length}`); for (const q of ['bosque', 'desierto', 'sakura', 'pantano', 'nevado'] as const) assert.ok(b.includes(q), `${k} sin ${q}`);
    assert.equal(new Set(b).size, b.length, `${k}: clima repetido`); assert.equal(new Set(c.l.map(q => q.nombre)).size, c.l.length, `${k}: nombre repetido`); assert.ok(['bosque', 'tropical', 'sakura', 'otono', 'sabana'].includes(casa.bioma)); primeros.add(casa.bioma); donde.add(rumboDe(casa, c.de.cobre!));
    for (const q of c.l) { assert.ok(lejos(q.x, q.y, CENTRO, CENTRO) < BRUMA - 10, `${k} ${q.isla} en la bruma`); for (const r of c.l) if (r !== q) assert.ok(lejos(q.x, q.y, r.x, r.y) > 24, `${k}: ${q.isla} encima de ${r.isla}`); }
    assert.ok(Math.min(...c.l.slice(1).map(q => lejos(q.x, q.y, casa.x, casa.y))) < 90, `${k}: sin vecina`); assert.ok(lejos(casa.x, casa.y, c.de.puerto!.x, c.de.puerto!.y) > 60); assert.ok(c.arrecifes.length > 15);
  } assert.equal(primeros.size, 5); assert.equal(donde.size, 8); assert.deepEqual(carta(77), JSON.parse(JSON.stringify(carta(77)))); const a = JSON.stringify(carta(77)); carta(78); assert.equal(JSON.stringify(carta(77)), a);
});
test('las islas de más traen su planta, un baúl al que se llega y por dónde bajar', () => {
  const vistos = new Set<Bioma>(); for (let k = 0; k < 30; k++) { const c = carta(semilla(k)); for (const q of c.l) { if (ISLAS.indexOf(q.isla) < 4) continue; vistos.add(q.bioma); const t = forma(q, c.semilla), d = camina(t, t.llegada, i => libre(t, i)), n = `${k} ${q.isla} ${q.bioma} ${q.molde}`; assert.equal(t.bioma, q.bioma); assert.ok(t.suelo[t.orilla] === S.agua, n); const b = t.cosa.indexOf(C.baul); assert.ok(VECINOS.some(([x, y]) => d[b + x + y * N] > 30), `${n}: baúl`); assert.equal(t.pueblo, null); assert.ok(!t.cosa.includes(C.botella)); if (BIOMA[q.bioma].fruto) assert.ok(t.cosa.filter((p, i) => p === C.fruto && VECINOS.some(([x, y]) => d[i + x + y * N] >= 0)).length >= 6, `${n}: planta`); for (let i = 0; i < N * N; i++) if (t.suelo[i] === S.lava) assert.ok(!libre(t, i)); } }
  assert.ok(vistos.size >= 9, [...vistos].join());
});
test('los mapas de antes conservan sus cuatro islas y ganan las nuevas', () => {
  const v = { ...nuevoMapa('v', 'Viejo', 1234) }; delete v.gen; const m = new Motor(v); m.entra(nuevoPanadero('p1', 'Lola', { piel: 1, pelo: 0, ropa: 0 })); assert.deepEqual(['naufragio', 'cobre', 'hierro', 'puerto'].map(q => m.sitio(q as Isla).nombre), ['Isla del Naufragio', 'Isla del Cobre', 'Isla de Hierro', 'Puerto del Traidor']); assert.equal(m.tierra('naufragio').bioma, 'bosque'); assert.equal(m.tierra('hierro').bioma, 'sierra'); for (const b of ['desierto', 'sakura', 'pantano', 'nevado'] as const) assert.ok(m.carta.l.some(q => q.bioma === b)); const g = JSON.parse(JSON.stringify(m.guarda(1))); assert.equal(new Motor(abreMapa(g)).sitio('cobre').nombre, 'Isla del Cobre');
});
test('se navega de una isla a cualquier otra sin atorarse, y bajar deja el barco amarrado de ese lado', () => {
  let peor = 0; for (let k = 1; k <= 8; k++) {
    const { m, j } = nuevo(semilla(k)); zarpa(m); m.mapa.pistas = 7; for (const q of [...m.carta.l.filter(q => q.isla !== 'naufragio'), m.sitio('naufragio')]) {
      const de = j.isla === 'mar' ? 'mar' : j.isla; if (de !== 'mar') bien(alMar(m)); let n = 0, x = 0, y = 0; for (; n < 60 * 120 && costaCerca(m, j.x, j.y)?.isla !== q.isla; n++) { if (n % 6 === 0) [x, y] = timon(m, j, q.isla); m.camina(j, x, y); m.mapa.t += 1 / 60; assert.ok(!choca(m, j.x, j.y), `${k}: dentro de tierra rumbo a ${q.isla}`); } assert.ok(n < 60 * 120, `${k}: de ${de} a ${q.isla} no llegó, quedó en ${j.x.toFixed(1)},${j.y.toFixed(1)}`); peor = Math.max(peor, n / 60);
      bien(m.ordena('p1', { q: 'desembarca', a: q.isla })); const t = m.tierra(q.isla); assert.ok(libre(t, ij(j.x, j.y))); assert.equal(t.cosa[t.orilla], C.barco); assert.equal(t.cosa.filter(c => c === C.barco).length, 1); assert.ok(camina(t, t.llegada, i => libre(t, i))[ij(j.x, j.y)] >= 0, `${k} ${q.isla}: bajó en un lugar encerrado`); assert.ok(lejos(j.x, j.y, px(t.orilla), py(t.orilla)) < 2.5);
    }
  } assert.ok(peor < 75, `el viaje más largo tarda ${peor.toFixed(0)} s`);
});
test('la bruma no deja salir: por más que se empuje hacia afuera, el barco da la vuelta', () => {
  const { m, j } = nuevo(5); zarpa(m); for (let g = 0; g < 12; g++) { const a = g * .5236; j.x = CENTRO + Math.cos(a) * (BRUMA - 4); j.y = CENTRO + Math.sin(a) * (BRUMA - 4); j.vx = j.vy = 0; let lejano = 0; for (let k = 0; k < 60 * 30; k++) { m.camina(j, Math.cos(a), Math.sin(a)); m.mapa.t += 1 / 60; lejano = Math.max(lejano, lejos(j.x, j.y, CENTRO, CENTRO)); } assert.ok(lejano < MURO - 1, `llegó a ${lejano.toFixed(1)}`); assert.ok(lejano > BRUMA + 1); for (let k = 0; k < 60 * 20; k++) { m.camina(j, 0, 0); m.mapa.t += 1 / 60; } assert.ok(lejos(j.x, j.y, CENTRO, CENTRO) < BRUMA + 6, 'al soltar el timón regresa'); }
});
test('el viento ayuda a favor y estorba en contra, y es el mismo para todos', () => {
  const w = viento(9, 100); assert.deepEqual(w, viento(9, 100)); assert.ok(w.f >= .35 && w.f <= 1); const { m, j } = nuevo(semilla(3)), corre = (s: number) => { let x = 0, y = 0; for (let k = 0; k < 400; k++) { x = CENTRO + k % 20 * 9 - 90; y = CENTRO + Math.floor(k / 20) * 9 - 90; let libre_ = true; for (let r = -9; r <= 9 && libre_; r++) for (let q = -9; q <= 9; q += 3) if (choca(m, x + r, y + q)) { libre_ = false; break; } if (libre_) break; } j.x = x; j.y = y; j.vx = j.vy = 0; const t = m.mapa.t, a = viento(m.mapa.semilla, t).a; for (let k = 0; k < 80; k++) m.camina(j, Math.cos(a) * s, Math.sin(a) * s); return lejos(x, y, j.x, j.y); }; zarpa(m); assert.ok(corre(1) > corre(-1) * 1.15);
});
test('al navegar se descubren islas, se recoge lo que flota y se pesca', () => {
  const { m, j } = nuevo(semilla(2)); zarpa(m); assert.ok(m.pisada('naufragio') && !m.vista('cobre')); arrima(m, 'cobre'); pasa(m, .5); assert.ok(m.vista('cobre')); assert.ok(!m.pisada('cobre')); assert.ok(m.sucesos.some(s => s.q === 'avista' && s.c === 'cobre')); assert.ok(m.niebla.filter(n => n).length > 30);
  const q = m.flotan[0]; j.x = q.x; j.y = q.y; j.vx = j.vy = 0; const n = Object.keys(j.bolsa).length; pasa(m, .5); assert.ok(Object.keys(j.bolsa).length > n); assert.ok(!m.flotan.some(k => k.id === q.id)); assert.ok(restos(m.carta, m.dia).some(k => k.id === q.id)); j.bolsa = {}; pasa(m, 1); assert.deepEqual(j.bolsa, {}, 'solo una vez');
  no(m.ordena('p1', { q: 'pesca', i: 0 }), /caña/); j.niv.cana = 2; bien(m.ordena('p1', { q: 'pesca', i: 0 })); pasa(m, 7); assert.ok(j.bolsa.pescado! >= 1); no(m.ordena('p1', { q: 'construye', p: 'fogata', i: 0 }), /tierra/);
});
test('en el mar se guarda y se vuelve al mismo lugar; quien se hunde despierta junto a su cofre', () => {
  const { m, j } = nuevo(semilla(4)); const t = m.tierra('naufragio'), c = junto(m, i => t.cosa[i] === 0 && libre(t, i)); t.cosa[c] = C.cofre; t.cofres.set(c, {}); m.mapa.cofre = { isla: 'naufragio', i: c }; zarpa(m); for (let k = 0; k < 240; k++) { m.camina(j, Math.cos(j.dir), Math.sin(j.dir)); m.paso(); } const g = JSON.parse(JSON.stringify(m.guarda(1))), o = new Motor(abreMapa(g)), k = o.entra(JSON.parse(JSON.stringify(guardaPanadero(j)))); assert.equal(k.isla, 'mar'); assert.ok(lejos(k.x, k.y, j.x, j.y) < .1); assert.equal(k.desde, 'naufragio'); assert.deepEqual([...o.niebla], [...m.niebla]); assert.ok(!('mar' in g.islas));
  m.hiere(j, 500, j.x + 1, j.y, 'mar'); assert.equal(m.fin, null); pasa(m, 5); assert.equal(j.isla, 'naufragio'); assert.ok(libre(t, ij(j.x, j.y))); assert.ok(lejos(j.x, j.y, px(c), py(c)) < 3);
});
test('el botón a bordo ofrece bajar si hay costa, y la meta dice hacia dónde queda lo que falta', () => {
  const { m, j } = nuevo(semilla(6)); zarpa(m); m.mapa.pistas = 1; const a = meta(m, j)!; assert.equal(a.a, 'cobre'); assert.match(a.dice, /al (norte|sur|este|oeste|noreste|noroeste|sureste|suroeste)/); arrima(m, 'cobre'); pasa(m, .3); const b = blanco(m, j, null)!; assert.equal(b.verbo, 'Desembarcar'); assert.equal(b.que, m.sitio('cobre').nombre); bien(m.ordena('p1', b.orden!)); assert.equal(j.isla, 'cobre'); assert.ok(m.pisada('cobre'));
  bien(viajaA(m, 'naufragio')); const s = m.sitio('naufragio'); assert.deepEqual(aIsla(s, ...aMar(s, 30, 40)).map(Math.round), [30, 40]);
});
test('en el desierto el calor da hambre de día; techo o pan de tuna lo quitan', () => {
  const { m, j } = en('desierto'); m.mapa.t = 60; assert.equal(m.siente(j), 'calor'); j.hambre = 100; pasa(m, 20); const calor = 100 - j.hambre; j.bolsa = { pan_tuna: 1 }; bien(m.ordena('p1', { q: 'come', c: 'pan_tuna' })); assert.equal(m.siente(j), null); j.hambre = 100; pasa(m, 20); assert.ok(calor > (100 - j.hambre) * 2.5); delete j.efectos.fresco; m.mapa.t = DIA + 5; assert.equal(m.siente(j), null);
});
test('en la nieve el frío de la noche quita vida, y fuego, empanada o pan de chile lo quitan', () => {
  const { m, j, t } = en('nevado'); m.mapa.t = 60; assert.equal(m.siente(j), null); m.mapa.t = DIA + 5; assert.equal(m.siente(j), 'frio'); j.vida = 90; pasa(m, 10); assert.ok(j.vida < 86); j.efectos.abrigado = 20; assert.equal(m.siente(j), null); j.efectos = { enchilado: 20 }; assert.equal(m.siente(j), null); j.efectos = {}; const i = ij(j.x, j.y) + 1; t.cosa[i] = C.fogata; pasa(m, 1.1); assert.equal(m.siente(j), null);
});
test('en el lodo se camina más lento y la lava no se cruza', () => {
  const { m, j, t } = en('pantano'); assert.ok(t.suelo.includes(S.lodo)); const i = 48 * N + 48; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { t.cosa[i + y * N + x] = 0; t.suelo[i + y * N + x] = y > 0 ? S.lodo : S.pasto; } const anda = (y: number) => { j.x = px(i) - 4; j.y = py(i) + y; for (let k = 0; k < 60; k++) m.camina(j, 1, 0); return j.x - px(i) + 4; }; assert.ok(anda(3) < anda(-3) * .7);
  const v = en('volcan'); assert.ok(v.t.suelo.includes(S.lava)); v.j.bolsa = { madera: 9, piedra: 9 }; const l = v.t.suelo.indexOf(S.lava); v.j.x = px(l) + 1.5; v.j.y = py(l); no(v.m.noCabe(v.j, 'fogata', l), /lava/);
});
test('cada planta da lo suyo, vuelve a dar y su pan deja el efecto que dice', () => {
  for (const [b, pan, e] of [['sakura', 'pan_cerezo', 'encanto'], ['otono', 'pan_calabaza', null], ['desierto', 'pan_tuna', 'fresco'], ['pantano', 'pan_hongos', 'sigiloso'], ['nevado', 'pan_pinon', 'recio'], ['volcan', 'pan_chile', 'enchilado']] as const) {
    const { m, j, t } = en(b), i = junto(m, k => t.cosa[k] === C.fruto), f = BIOMA[b].fruto!; j.dir = Math.atan2(py(i) - j.y, px(i) - j.x); assert.equal(blanco(m, j, [px(i), py(i)])!.verbo, f.verbo); bien(m.ordena('p1', { q: 'pica', i })); assert.ok(j.bolsa[f.cosa]! >= f.da[0], b); assert.equal(t.cosa[i], C.fruto_solo); assert.equal(RECETAS[pan].lleva, f.cosa); j.cansa = 0; j.bolsa = { [pan]: 1 }; j.vida = 40; bien(m.ordena('p1', { q: 'come', c: pan })); assert.ok(j.vida > 50); if (e) assert.ok(j.efectos[e]! >= 60, pan); j.x = px(t.llegada); j.y = py(t.llegada); pasa(m, 245, () => { j.hambre = 100; j.vida = 100; j.caido = false; }); assert.equal(t.cosa[i], C.fruto);
  }
});
test('sigiloso no lo ven, recio le duele la mitad', () => { const { m, j } = nuevo(); sereno(m); m.hiere(j, 20, j.x + 1, j.y, 'x'); const a = 100 - j.vida; j.vida = 100; j.herido = 0; j.efectos.recio = 50; m.hiere(j, 20, j.x + 1, j.y, 'x'); assert.equal(100 - j.vida, a / 2); j.vida = 100; j.efectos = { sigiloso: 200 }; m.mapa.t = DIA; pasa(m, 60, () => { j.hambre = 100; }); assert.equal(j.vida, 100); assert.ok(m.mapa.t < VUELTA); });
test('el baúl se abre una sola vez y trae algo que sirve', () => { const { m, j, t } = en('desierto'); if (!t.cosa.includes(C.baul)) return; const i = junto(m, k => t.cosa[k] === C.baul); const b = blanco(m, j, [px(i), py(i)])!; assert.equal(b.que, 'Baúl del náufrago'); bien(m.ordena('p1', b.orden!)); assert.ok(j.bolsa.cobre! >= 3); no(m.ordena('p1', { q: 'baul', i }), /baúl/); da(j.bolsa, {}); });
test('hay un clima para cada isla y todos tienen nombres de sobra', () => { for (const b of BIOMAS) { if (b === 'mar' || b === 'ceniza') continue; assert.ok(BIOMA[b].nombres.length >= 5, b); assert.ok(BIOMA[b].dice.length > 10); } });
