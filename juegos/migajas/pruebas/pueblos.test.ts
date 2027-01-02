// Los pueblos y su gente: que quepan, que se viva seguro ahí, y todo lo que puede pasar entre un panadero y alguien. Uso: node --test juegos/migajas/pruebas/pueblos.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blanco } from '../src/motor/acciones.ts';
import { deQuien, dondeEsta, gentePueblo, lazoDe, noPuede, parejaDe } from '../src/motor/amores.ts';
import { alAzar, clave, completa, RASGOS } from '../src/motor/aspecto.ts';
import { CELOS, DICHOS, habla, VOZ } from '../src/motor/charlas.ts';
import { carta } from '../src/motor/carta.ts';
import { C, DIA, N, VUELTA, type Isla } from '../src/motor/datos.ts';
import { abreMapa, guardaPanadero, Motor } from '../src/motor/motor.ts';
import { camina, forma, ij, lejos, libre, px, py } from '../src/motor/mundo.ts';
import { enPueblo, PUEBLO } from '../src/motor/pueblo.ts';
import { comoVan, corazones, GUSTO, LIGAN, liga, nuevoLazo, PERSONA, QUIENES, type Liga } from '../src/motor/vecinos.ts';
import { revisaPanadero } from '../src/nube/junta.ts';
import { da, nuevo, pasa } from './ayuda.ts';

const bien = (q: string | null) => assert.equal(q, null), no = (q: string | null, r: RegExp) => assert.match(q ?? 'sí se pudo', r), TRES: Isla[] = ['naufragio', 'cobre', 'hierro'];
/** Pone al panadero junto a alguien, ya saludado y con tantos puntos. */
function con(v: Liga, puntos = 0, semilla = 7) { const { m, j } = nuevo(semilla); j.isla = PERSONA[v].isla; m.tierra(j.isla); m.mapa.clima.hasta = 1e9; m.mapa.t = 60; const cerca = () => { const d = dondeEsta(m, v, j.isla)!; j.x = d.x; j.y = d.y + 1; return d; }; cerca(); bien(m.ordena('p1', { q: 'saluda', v })); const l = lazoDe(m, 'p1', v)!; l.p = puntos; return { m, j, l, cerca, di: (o: object) => m.ordena('p1', { v, ...o } as never), amanece: () => { m.mapa.t = Math.floor(m.mapa.t / VUELTA + 1) * VUELTA + 60; m.parados.clear(); pasa(m, .1); cerca(); } }; }
const pasó = (m: Motor, q: string) => m.sucesos.some(s => s.q === 'amor' && s.c!.startsWith(`${q}:`));
/** Una cama bajo techo fuera del pueblo. */
function casa(m: Motor, isla: Isla) { const t = m.tierra(isla); for (let i = N * 4; i < N * (N - 4); i++) if (libre(t, i) && !t.zona[i] && !t.techo[i] && !t.cosa[i]) { t.cosa[i] = C.cama; t.techo[i] = 1; return i; } throw new Error('sin lugar'); }

test('cada isla tiene su pueblo, y se llega a pie a todos sus lugares, con 40 semillas', () => {
  for (let s = 0; s < 40; s++) for (const isla of TRES) { const q = s * 9173 + 11, t = forma(carta(q, s % 4 ? 2 : 1).de[isla]!, q); assert.ok(t.pueblo, `${isla} ${s}`); const d = camina(t, t.llegada, i => libre(t, i)); for (const [k, i] of Object.entries(t.pueblo!.sitio)) assert.ok(d[i] >= 0, `${isla} ${s}: lugar ${k}`); assert.ok(t.zona[t.pueblo!.sitio['6']] === 1); }
  assert.equal(forma(carta(5).de.puerto!, 5).pueblo, null); assert.equal(new Set(TRES.map(k => PUEBLO(k)!.nombre)).size, 3);
});
test('una partida de la 1.0 abre, gana sus pueblos y conserva todo lo construido', () => {
  const { mapa, panadero } = JSON.parse(readFileSync(new URL('./partida-1.0.json', import.meta.url), 'utf8')), m = new Motor(abreMapa(mapa)), j = m.entra(revisaPanadero({ ...panadero, id: 'lola-1' })!);
  for (const k of TRES) { const t = m.tierra(k); assert.ok(t.pueblo, `${k} sin pueblo`); for (const [i] of mapa.islas[k].co) assert.ok(t.cofres.has(i), 'cofre'); const d = camina(t, t.llegada, i => libre(t, i)); assert.ok(d[t.gente] >= 0); assert.ok(d[t.cosa.indexOf(C.botella)] >= 0 || t.cosa.indexOf(C.botella) < 0); }
  const pone = (t: { cosa: Uint8Array }) => [C.horno, C.cama, C.banco, C.cofre, C.fogata, C.barco].map(c => t.cosa.filter(q => q === c).length).join(); const v1 = abreMapa({ ...mapa, islas: Object.fromEntries(Object.entries(mapa.islas).map(([k, t]) => [k, { ...(t as object), pu: [4, 4] }])) }); for (const k of TRES) assert.equal(pone(m.tierra(k)), pone(v1.islas[k]!), `${k}: lo construido`);
  assert.equal(m.pistasLeidas(), 3); assert.equal(j.nombre, 'Lola'); assert.deepEqual(j.niv, panadero.niv); assert.equal(completa(j.aspecto).mandil, 1); assert.deepEqual(m.mapa.lazos, {}); pasa(m, 3); const g = JSON.parse(JSON.stringify(m.guarda(5))), o = new Motor(abreMapa(g)); assert.deepEqual(o.tierra('cobre').pueblo, m.tierra('cobre').pueblo); assert.deepEqual(o.tierra('cobre').cosa, m.tierra('cobre').cosa);
});
test('en el pueblo no se construye ni se tala, y de noche no entran jabalíes', () => {
  const { m, j } = nuevo(), t = m.tierra('naufragio'), p = t.pueblo!.sitio['6']; j.x = px(p); j.y = py(p); da(j.bolsa, { madera: 60, piedra: 30 }); j.niv.pico = 3; j.niv.hacha = 3; no(m.ordena('p1', { q: 'construye', p: 'pared', i: p + 1 }), /pueblo/);
  m.mapa.clima.hasta = 1e9; m.mapa.t = DIA + 1; let dentro = 0; pasa(m, 70, () => { j.hambre = 90; for (const a of m.animales) if (a.tipo === 'jabali' && enPueblo(t, a.x, a.y)) dentro++; }); assert.equal(dentro, 0); assert.equal(j.vida, 100);
});
test('la gente anda por el pueblo: nadie queda atorado ni encimado con un muro, a ninguna hora', () => {
  const { m, j } = nuevo(21); for (const isla of TRES) { j.isla = isla; const t = m.tierra(isla); for (let h = 0; h < VUELTA; h += 3) { m.mapa.t = h; const l = gentePueblo(m, isla); assert.equal(l.length, QUIENES.filter(v => PERSONA[v].isla === isla).length); for (const d of l) assert.ok(d.duerme || libre(t, ij(d.x, d.y)), `${d.v} a las ${h} en ${d.x},${d.y}`); } }
  m.mapa.t = DIA + 60; for (const isla of TRES) assert.ok(gentePueblo(m, isla).some(d => d.duerme), `${isla}: nadie duerme`);
});
test('todos son adultos, y cada quien tiene qué decir', () => {
  for (const v of QUIENES) assert.ok(PERSONA[v].edad >= 25, v); const yo = [{ nombre: 'Lola', mujer: true }, { nombre: 'Beto', mujer: false }], limpio = (q: string) => { for (const y of yo) { const r = habla(q, y, 'Inés'); assert.ok(r.length > 1 && !/[{}|]|undefined/.test(r), r); } };
  for (const v of LIGAN) { const V = VOZ[v]; assert.ok(V.charlas.length >= 5, v); assert.equal(V.hola.length, 4); for (const q of [V.primera, ...V.hola.flat(), ...Object.values(V.regalo), V.ramoSi, V.ramoNo, V.anilloSi, V.anilloNo, V.votos, V.ayuda, ...V.beso, V.celos, V.perdona, V.noPerdona, V.adios, V.ya, ...V.liga.flat(2), ...V.charlas.flatMap(c => [c.dice, ...c.r.flatMap(r => [r[0], r[2]])])]) limpio(q); for (const c of V.charlas) { assert.equal(c.r.length, 3); assert.ok(c.r.some(r => r[1] > 0)); } const g = GUSTO[v]; assert.equal(new Set([...g.ama, ...g.gusta, ...g.odia]).size, g.ama.length + g.gusta.length + g.odia.length, v); }
  for (const l of Object.values(DICHOS)) { assert.ok(l.length >= 4); l.forEach(limpio); } assert.equal(CELOS.length, 3);
});
test('se platica, se regala y se coquetea una vez al día, y sube según lo que le gusta', () => {
  for (const v of LIGAN) {
    const { m, j, l, di, amanece } = con(v), V = VOZ[v], k = V.charlas[0].r.findIndex(r => r[1] > 0); bien(di({ q: 'platica', r: k })); assert.equal(l.p, 7); no(di({ q: 'platica', r: k }), /hoy/); no(di({ q: 'coquetea', e: 0 }), /confianza/); j.bolsa = { [GUSTO[v].ama[0]]: 1 }; bien(di({ q: 'regala', c: GUSTO[v].ama[0] })); assert.deepEqual(j.bolsa, {}); assert.ok(l.p > 12); no(di({ q: 'regala', c: 'pan' }), /hoy/);
    amanece(); const a = l.p; j.bolsa = { [GUSTO[v].odia[0]]: 1 }; bien(di({ q: 'regala', c: GUSTO[v].odia[0] })); assert.ok(l.p < a); l.p = 30; bien(di({ q: 'coquetea', e: GUSTO[v].si })); assert.ok(l.p > 30); amanece(); const b = l.p; bien(di({ q: 'coquetea', e: GUSTO[v].no })); assert.ok(l.p < b); assert.equal(m.mapa.lazos!.p1[v], l);
  }
});
test('de conocerse a casarse, jugando limpio, en menos de 25 días', () => {
  for (const v of LIGAN) { const { m, j, l, di, amanece } = con(v); let dias = 1; for (; l.e < 3 && dias < 60; dias++) { if (!l.dia || l.dia !== m.dia) bien(di({ q: 'platica', r: VOZ[v].charlas[l.n % VOZ[v].charlas.length].r.findIndex(r => r[1] > 0) })); j.bolsa = { [GUSTO[v].gusta[0]]: 1, ramo: 1, anillo: 1 }; bien(di({ q: 'regala', c: GUSTO[v].gusta[0] })); if (!noPuede(m, j, 'coquetea', v)) bien(di({ q: 'coquetea', e: GUSTO[v].si })); if (l.e === 0 && l.p >= 50) bien(di({ q: 'declara' })); if (l.e === 1 && l.p >= 80) bien(di({ q: 'propone' })); if (l.e === 2) { if (dias % 2) casa(m, j.isla); if (!noPuede(m, j, 'boda', v)) bien(di({ q: 'boda' })); } amanece(); } assert.equal(l.e, 3, `${v} ${l.p}`); assert.ok(dias >= 5 && dias < 25, `${v}: ${dias} días`); }
});
test('antes de tiempo dice que no, y el ramo y el anillo no se pierden', () => {
  const { m, j, l, di } = con('ines', 30); no(di({ q: 'declara' }), /ramo/); j.bolsa = { ramo: 1, anillo: 1 }; bien(di({ q: 'declara' })); assert.ok(pasó(m, 'ramo_no')); assert.equal(l.e, 0); assert.equal(j.bolsa.ramo, 1); no(di({ q: 'propone' }), /andar juntos/); no(di({ q: 'besa' }), /no andan/); l.p = 55; bien(di({ q: 'declara' })); assert.ok(pasó(m, 'pareja')); assert.equal(j.bolsa.ramo, undefined); assert.equal(parejaDe(m, 'p1'), 'ines'); bien(di({ q: 'propone' })); assert.ok(pasó(m, 'anillo_no')); assert.equal(j.bolsa.anillo, 1); bien(di({ q: 'besa' })); assert.ok(j.efectos.enamorado! > 0); no(di({ q: 'regala', c: 'anillo' }), /otra manera/);
});
test('la boda es de día y con casa; después vive contigo, te ayuda cada mañana y si duermes en otro lado se muda', () => {
  const { m, j, l, di, cerca } = con('tomas', 90); l.e = 2; no(di({ q: 'boda' }), /cama bajo techo/); const i = casa(m, 'naufragio'); m.mapa.t = DIA + 5; cerca(); no(di({ q: 'boda' }), /de día/); m.mapa.t = 60; cerca(); bien(di({ q: 'boda' })); assert.equal(l.e, 3); assert.deepEqual(l.casa, { isla: 'naufragio', i }); assert.ok(pasó(m, 'boda')); assert.equal(comoVan(l), 'Casados'); assert.equal(comoVan(l, true), 'Casadas'); assert.equal(corazones(l), 10);
  m.mapa.t = VUELTA + 60; m.parados.clear(); const d = dondeEsta(m, 'tomas', 'naufragio')!; assert.ok(lejos(d.x, d.y, px(i), py(i)) < 9, 'vive en la casa'); j.x = d.x; j.y = d.y + .8; j.bolsa = {}; bien(di({ q: 'saluda' })); const [c, n] = Object.entries(GUSTO.tomas.ayuda)[0]; assert.equal(j.bolsa[c as 'pan'], n); bien(di({ q: 'saluda' })); assert.equal(j.bolsa[c as 'pan'], n, 'solo una vez al día'); const o = casa(m, 'naufragio'); const t = m.tierra('naufragio'); j.x = px(o); j.y = py(o) + 1; m.mapa.t = VUELTA + DIA + 5; bien(m.ordena('p1', { q: 'duerme', i: o })); pasa(m, 3); assert.equal(l.casa!.i, o); void t;
});
test('coquetear con alguien más trae celos: se perdona o se truena', () => {
  for (const r of [0, 1, 2]) { const { m, l, di } = con('ines', 60); l.e = 1; (m.mapa.lazos!.p1).tomas = { ...nuevoLazo(), p: 40 }; const j = m.gente.get('p1')!, d = dondeEsta(m, 'tomas', 'naufragio')!; j.x = d.x; j.y = d.y + 1; bien(m.ordena('p1', { q: 'coquetea', v: 'tomas', e: GUSTO.tomas.si })); assert.equal(l.celos, 'tomas'); const q = dondeEsta(m, 'ines', 'naufragio')!; j.x = q.x; j.y = q.y + 1; no(di({ q: 'besa' }), /explicación/); bien(di({ q: 'celos', r })); assert.equal(l.celos, undefined); assert.equal(l.e, CELOS[r][1] > 0 ? 1 : 4); }
  const { m, j, l, di } = con('alma', 90); l.e = 1; no(m.ordena('p1', { q: 'declara', v: 'bruno' }), /Acércate|saluda/); bien(di({ q: 'termina' })); assert.equal(l.e, 4); assert.equal(parejaDe(m, 'p1'), null); j.bolsa = { ramo: 1 }; l.p = 60; bien(di({ q: 'declara' })); assert.equal(l.e, 1, 'se puede volver');
});
test('dos panaderos en un mapa no andan con la misma persona', () => {
  const { m, j, l, di, cerca } = con('lucia', 60); j.bolsa = { ramo: 1 }; const b = m.entra({ ...guardaPanadero(j), id: 'p2', nombre: 'Beto', bolsa: { ramo: 1 } }); b.isla = 'cobre'; b.x = j.x; b.y = j.y; bien(di({ q: 'declara' })); cerca(); bien(m.ordena('p2', { q: 'saluda', v: 'lucia' })); lazoDe(m, 'p2', 'lucia')!.p = 90; no(m.ordena('p2', { q: 'declara', v: 'lucia' }), /ya anda/); no(m.ordena('p2', { q: 'coquetea', v: 'lucia', e: 0 }), /ya anda/); assert.equal(deQuien(m, 'lucia'), 'p1'); assert.equal(l.e, 1); const g = new Motor(abreMapa(JSON.parse(JSON.stringify(m.guarda(3))))); assert.equal(parejaDe(g, 'p1'), 'lucia');
});
test('con quien no anda buscando pareja solo se platica, y a los dormidos se les deja dormir', () => {
  const { m, j } = nuevo(); m.mapa.t = 60; const d = dondeEsta(m, 'chucho', 'naufragio')!; j.x = d.x; j.y = d.y + 1; bien(m.ordena('p1', { q: 'saluda', v: 'chucho' })); assert.equal(liga('chucho'), false); no(m.ordena('p1', { q: 'coquetea', v: 'chucho', e: 0 }), /no anda buscando/); no(m.ordena('p1', { q: 'saluda', v: 'bruno' }), /Acércate/); no(m.ordena('p1', { q: 'saluda', v: 'nadie' as never }), /nadie/);
  m.parados.clear(); m.mapa.t = DIA + 60; const z = QUIENES.map(v => dondeEsta(m, v, 'naufragio')).find(q => q?.duerme)!; j.x = z.x; j.y = z.y + 1; no(m.ordena('p1', { q: 'saluda', v: z.v }), /durmiendo/); const e = blanco(m, j, [z.x, z.y]); assert.ok(!e?.quien || e.no || e.verbo, 'el botón no truena');
});
test('el ramo lleva flores y el anillo se forja con una perla junto a la fragua', () => {
  const { m, j } = nuevo(); no(m.ordena('p1', { q: 'detalle', d: 'ramo' }), /falta/i); j.bolsa = { flor: 5, fibra: 3 }; bien(m.ordena('p1', { q: 'detalle', d: 'ramo' })); assert.equal(j.bolsa.ramo, 1); j.bolsa = { perla: 1, cobre: 9, hierro: 9, carbon: 9, madera: 9 } as never; no(m.ordena('p1', { q: 'detalle', d: 'anillo' }), /fragua/); const t = m.tierra('naufragio'), i = ij(j.x, j.y) + 1; t.cosa[i] = C.fragua; bien(m.ordena('p1', { q: 'detalle', d: 'anillo' })); assert.equal(j.bolsa.anillo, 1); assert.equal(j.bolsa.perla, undefined);
});
test('el aspecto: los panaderos de antes se ven igual, y cambiar de ropa se guarda', () => {
  const viejo = completa({ piel: 2, pelo: 3, ropa: 1 }); assert.deepEqual([viejo.sexo, viejo.gorro, viejo.mandil], [0, 1, 1]); assert.deepEqual(completa({ piel: 99, pelo: -4, ropa: 'x', peinado: 1e9, sexo: NaN } as never), completa(completa({ piel: 99, pelo: -4, ropa: 'x', peinado: 1e9, sexo: NaN } as never))); let s = .1; const n = () => (s = (s * 7.13 + .37) % 1), vistos = new Set<string>(); for (let k = 0; k < 200; k++) { const a = alAzar(n); assert.deepEqual(completa(a), a); assert.ok(!(a.sexo === 1 && a.barba), 'mujer con barba'); vistos.add(clave(a)); } assert.ok(vistos.size > 150); assert.ok(Object.keys(RASGOS).length >= 10);
  const { m, j } = nuevo(), a = { ...completa(j.aspecto), sexo: 1, peinado: 7, estilo: 4, gorro: 0 }; bien(m.ordena('p1', { q: 'aspecto', a })); assert.deepEqual(completa(revisaPanadero({ ...JSON.parse(JSON.stringify(guardaPanadero(j))), id: 'lola-1' })!.aspecto), a); assert.ok(m.sucesos.some(q => q.q === 'aspecto'));
});
