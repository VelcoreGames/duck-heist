// ¡Basta!, Paranoia, Telepatía, Piensen igual, Di 3, Teléfono dibujado, El lobo, Más a fondo, Preguntas calientes y Antojos;
// los niveles de las calientes y el modo tragos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantarBase, partida } from './base.mjs';

const leer = f => JSON.parse(readFileSync(new URL(`../src/${f}.json`, import.meta.url), 'utf8'));
const MAZO = Object.fromEntries(leer('mazos').map(c => [c.num, c])), CARTA = Object.fromEntries(leer('cartas').map(c => [c.num, c]));
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const DOS = ['Lupe', 'Ana'], TRES = [...DOS, 'Beto'], CUATRO = [...TRES, 'Caro'], CINCO = [...CUATRO, 'Dany'], OCHO = [...CINCO, 'Eli', 'Fer', 'Gabo'];
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const sabe = (v, texto) => JSON.stringify(v).includes(texto);

async function jugar(tipo, { nombres = TRES, modo = 'amigos', nivel, ...o } = {}) {
  const j = nivel ? await caliente(tipo, nivel) : await partida(db, { tipo, nombres, modo, ...o });
  j.r = async () => (await db.sql('select r.*,private.mdu_clave(r) as clave from public.mdu_rondas r where sala_id=$1 order by num desc limit 1', [j.sala]))[0];
  j.ve = async p => (await p.estado()).ronda;
  j.hacer = async (p, accion, valor = null, visto) => { const r = visto ?? await j.r(); return p.llamar('ronda', { p_sala: j.sala, p_ronda: r.num, p_fase: r.clave, p_accion: accion, p_valor: valor }); };
  j.ok = async (...a) => assert.deepEqual(await j.hacer(...a), { ok: true });
  j.todos = async (...v) => { for (const [i, x] of v.entries()) if (x !== undefined) await j.ok(j.gente[i], 'responder', x); };
  j.siguiente = () => j.ok(j.gente[0], 'siguiente');
  j.pasa = cuanto => db.sql('update public.mdu_rondas set desde=desde-$2::interval where sala_id=$1', [j.sala, cuanto]);
  j.pon = async campos => { for (const [k, v] of Object.entries(campos)) await db.sql(`update public.mdu_rondas set ${k}=$2 where id=$1`, [(await j.r()).id, v && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v]); };
  j.de = id => j.gente.find(p => p.jugador === id);
  j.quien = async () => j.de((await j.r()).quien);
  return j;
}
/** Una sala de pareja donde los dos aceptaron hasta el nivel que se diga (uno solo, o uno para cada quien). */
async function caliente(tipo, nivel, { duracion = 'noche' } = {}) {
  const [a, b] = [await db.persona(), await db.persona()], r = await a.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'pareja', p_duracion: duracion, p_tipo: tipo });
  assert.equal(r.ok, true, r.code); await b.llamar('unirse', { p_codigo: r.codigo, p_nombre: 'Ana' });
  const j = { sala: r.sala, codigo: r.codigo, gente: [a, b] };
  for (const [i, p] of j.gente.entries()) { p.estado = () => p.llamar('estado', { p_sala: r.sala, p_rev: null }); assert.equal((await p.llamar('nivel', { p_sala: r.sala, p_nivel: [nivel].flat()[i] ?? nivel })).ok, true); }
  const e = await a.llamar('empezar', { p_sala: r.sala }); assert.equal(e.ok, true, e.code);
  for (const p of j.gente) p.jugador = (await p.estado()).yo.id;
  j.puntos = async () => Object.fromEntries((await db.sql('select nombre,puntos from public.mdu_jugadores where sala_id=$1 order by unido_en', [r.sala])).map(x => [x.nombre, x.puntos]));
  return j;
}

test('cuántos caben y cuántos hacen falta en cada juego', async () => {
  const MIN = { basta: 2, paranoia: 3, telepatia: 2, piensen: 3, dibujado: 3, tres: 2, lobo: 5, fondo: 2, piramide: 3, autobus: 2, pirinola: 2, presidente: 3, dudo: 2, conquian: 2, memorama: 2, papelitos: 4, rummy: 2 };
  for (const [tipo, minimo] of Object.entries(MIN)) {
    const a = await db.persona(), crear = modo => a.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: modo, p_duracion: 'noche', p_tipo: tipo });
    if (minimo > 2) await codigo(crear('pareja'), 'solo_amigos');
    const r = await crear('amigos'); assert.equal(r.ok, true, tipo);
    for (let i = 1; i < minimo; i++) { await codigo(a.llamar('empezar', { p_sala: r.sala }), 'faltan_jugadores'); await (await db.persona()).llamar('unirse', { p_codigo: r.codigo, p_nombre: `Otro ${i}` }); }
    assert.equal((await a.llamar('empezar', { p_sala: r.sala })).ok, true, tipo);
    const e = await a.llamar('estado', { p_sala: r.sala, p_rev: null }); assert.equal((e.ronda ?? e.mesa).juego, tipo);
  }
  // Con gente de más no empieza, y a media partida ya no cabe nadie más.
  const j = await partida(db, { tipo: 'nunca', nombres: TRES, modo: 'amigos' }), [a] = j.gente, cambiar = t => a.llamar('cambiar', { p_sala: j.sala, p_tipo: t, p_estado: 'jugando' });
  await codigo(cambiar('telepatia'), 'sobran'); await codigo(cambiar('papelitos'), 'faltan_cuatro'); await codigo(cambiar('lobo'), 'faltan_cinco'); assert.equal((await cambiar('conquian')).ok, true);
  await codigo((await db.persona()).llamar('unirse', { p_codigo: j.codigo, p_nombre: 'Caro' }), 'sala_llena');
  const b = await db.persona(), s = await b.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'amigos', p_duracion: 'noche', p_tipo: 'telepatia' });
  for (const n of ['Ana', 'Beto']) await (await db.persona()).llamar('unirse', { p_codigo: s.codigo, p_nombre: n });
  await codigo(b.llamar('empezar', { p_sala: s.sala }), 'sobran');
});

test('¡Basta!: se escribe, alguien grita, los demás entregan y se califica', async () => {
  const j = await jugar('basta'), [a, b, c] = j.gente; await j.pon({ dato: 0 });
  let v = await j.ve(a); assert.equal(v.fase, 'responder'); assert.equal(v.mas.letra, 'A'); assert.equal(MAZO[v.carta].opciones.length, 5); assert.deepEqual(v.faltan, []);
  await codigo(j.hacer(a, 'basta', JSON.stringify(['Ana', '', 'Asia', 'Atún', 'Aro'])), 'falta_llenar');
  await codigo(j.hacer(a, 'basta', 'no es una hoja'), 'datos_invalidos'); await codigo(j.hacer(a, 'basta', '["Ana"]'), 'datos_invalidos');
  const visto = await j.r();
  await j.ok(a, 'basta', JSON.stringify(['Ana', 'Ardilla', 'Asia', 'Atún', '  Áro  '])); await j.ok(b, 'basta', '[]', visto);
  v = await j.ve(b); assert.equal(v.fase, 'entregar'); assert.equal(v.empieza, a.jugador); assert.deepEqual(v.mas.hojas, []); assert.ok(!sabe(v, 'Ardilla'));
  await j.ok(b, 'responder', JSON.stringify(['ana', 'Águila', 'Bolivia', '', 'Alfiler'])); await j.ok(c, 'responder', JSON.stringify(['Alma', 'Araña', 'Argentina', 'Arroz', 'Asdf']));
  v = await j.ve(b); assert.equal(v.fase, 'revisar'); const vale = (x, p) => x.mas.hojas.find(h => h.jugador === p.jugador).palabras.map(y => y.vale);
  assert.deepEqual(vale(v, a), [5, 10, 10, 10, 10]); assert.deepEqual(vale(v, b), [5, 10, 0, 0, 10]);
  // La mayoría de los demás tacha una inventada. Nadie tacha lo suyo.
  const mala = `${c.jugador}:5`; await codigo(j.hacer(c, 'tachar', mala), 'datos_invalidos');
  await j.ok(a, 'tachar', mala); assert.deepEqual(vale(await j.ve(b), c), [10, 10, 10, 10, 10]); await j.ok(b, 'tachar', mala); v = await j.ve(b); assert.deepEqual(vale(v, c), [10, 10, 10, 10, 0]); assert.equal(v.mas.tachas[mala], 2); assert.deepEqual(v.mas.mias, [mala]);
  await j.todos('ya', 'ya', 'ya'); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, { [a.jugador]: 3, [c.jugador]: 1 });
  await j.siguiente(); const r = await j.r(); assert.equal(r.va, 2); assert.notEqual(r.dato, 0);
  // Nadie grita: a los tres minutos se puede cerrar como esté.
  await codigo(j.hacer(a, 'seguir'), 'aun_no'); await j.pasa('3 minutes'); await j.ok(a, 'seguir'); assert.equal((await j.r()).fase, 'entregar'); await j.pasa('7 seconds'); await j.ok(a, 'seguir'); assert.equal((await j.r()).va, 2, 'sin hojas sale otra letra');
  assert.equal((await db.sql(`select private.mdu_norma('  Las Ñoñerías ') a, private.mdu_norma('Refrigeradores') b, private.mdu_norma('¿¡!?') c`)).map(x => [x.a, x.b, x.c].join())[0], 'ñoñeria,refrigeradore,');
});

test('paranoia: la pregunta solo la sabe quien la recibe, hasta que la moneda diga', async () => {
  const j = await jugar('paranoia', { nombres: CUATRO }); let salio = 0, no = 0;
  for (let i = 0; i < 8; i++) {
    const q = await j.quien(), n = j.gente[(j.gente.indexOf(q) + 1) % 4], otro = j.gente.find(p => p !== q && p !== n); let r = await j.r();
    assert.equal(r.fase, 'preparar'); assert.equal((await j.ve(q)).carta, r.carta); assert.equal((await j.ve(n)).carta, null);
    if (!i) { await codigo(j.hacer(q, 'responder', q.jugador), 'datos_invalidos'); await codigo(j.hacer(n, 'responder', q.jugador), 'datos_invalidos'); await j.ok(q, 'otra'); assert.notEqual((await j.r()).carta, r.carta); }
    await j.ok(q, 'responder', n.jugador); let v = await j.ve(n); assert.equal(v.fase, 'adivinar'); assert.equal(v.carta, null); assert.equal(v.mas.nombro, n.jugador); assert.deepEqual(v.faltan, [n.jugador]); assert.equal(v.mas.moneda, null);
    await codigo(j.hacer(otro, 'responder', 'sol'), 'datos_invalidos'); await j.ok(n, 'responder', 'sol');
    r = await j.r(); v = await j.ve(otro); assert.equal(v.fase, 'resultado'); assert.ok(['sol', 'aguila'].includes(v.mas.moneda)); assert.equal(v.mas.salio, v.mas.moneda === 'sol');
    if (v.mas.salio) { salio++; assert.equal(v.carta, r.carta); assert.deepEqual(v.puntos, { [n.jugador]: 1 }); } else { no++; assert.equal(v.carta, null, 'si no le atinó, nadie se entera'); assert.equal((await j.ve(n)).carta, null); assert.deepEqual(v.puntos, { [q.jugador]: 1 }); }
    await j.siguiente();
  }
  assert.equal(salio + no, 8); assert.equal((await j.gente[0].estado()).sala.estado, 'terminada');
});

test('telepatía: igual es punto, y los dos pueden decir que es lo mismo', async () => {
  const j = await jugar('telepatia', { nombres: DOS, modo: 'pareja' }), [a, b] = j.gente;
  await j.ok(a, 'responder', '¡Los Tacos!'); assert.ok(!sabe(await j.ve(b), 'Tacos')); await codigo(j.hacer(b, 'responder', ' ¿? '), 'datos_invalidos'); await j.ok(b, 'responder', 'taco');
  let v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.equal(v.mas.iguales, true); assert.deepEqual(v.puntos, { [a.jugador]: 1, [b.jugador]: 1 }); await j.siguiente();
  await j.todos('Refri', 'Refrigerador'); v = await j.ve(a); assert.equal(v.fase, 'revisar'); assert.equal(v.mas.grupos.length, 2);
  await j.ok(a, 'juntar', `${a.jugador}:${b.jugador}`); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.equal(v.mas.iguales, true, 'juntas cuentan como la misma'); assert.deepEqual(await j.puntos(), { Lupe: 2, Ana: 2 }); await j.siguiente();
  await j.todos('Perro', 'Gato'); await j.ok(b, 'contar'); v = await j.ve(a); assert.equal(v.mas.iguales, false); assert.deepEqual(v.puntos, {});
});

test('piensen igual: gana la mayoría y pierde quien pensó raro', async () => {
  const j = await jugar('piensen', { nombres: CUATRO }), [a, b, c, d] = j.gente;
  await j.todos('Agua', 'agua', 'Refresco', 'jugo'); let v = await j.ve(a); assert.equal(v.fase, 'revisar'); assert.deepEqual(v.mas.grupos.map(g => g.de.length), [2, 1, 1]); await j.ok(c, 'contar'); assert.deepEqual((await j.ve(a)).puntos, { [a.jugador]: 1, [b.jugador]: 1 }); await j.siguiente();
  await j.todos('Pan', 'pan', 'pan', 'Queso'); await j.ok(c, 'contar'); assert.deepEqual((await j.ve(a)).puntos, { [a.jugador]: 1, [b.jugador]: 1, [c.jugador]: 1 }, 'sin puntos no hay nada que perder'); await j.siguiente();
  await j.todos('Mar', 'mar', 'Sierra', 'mar'); await j.ok(c, 'contar'); assert.deepEqual((await j.ve(a)).puntos, { [a.jugador]: 1, [b.jugador]: 1, [c.jugador]: -1, [d.jugador]: 1 }); assert.deepEqual(await j.puntos(), { Lupe: 3, Ana: 3, Beto: 0, Caro: 1 }); await j.siguiente();
  await j.todos('uno', 'uno', 'dos', 'dos'); await j.ok(c, 'contar'); assert.deepEqual((await j.ve(a)).puntos, {}, 'dos grupos iguales: nadie'); await j.siguiente();
  // Quien no contesta no detiene a los demás.
  await j.todos('sol', 'sol', 'sol'); await codigo(j.hacer(a, 'seguir'), 'aun_no'); await j.pasa('45 seconds'); await j.ok(a, 'seguir'); assert.equal((await j.ve(a)).fase, 'resultado');
});

test('di 3: el reto se ve al empezar y los demás dicen si valió', async () => {
  const j = await jugar('tres'); const q = await j.quien(), [x, y] = j.gente.filter(p => p !== q);
  assert.equal((await j.ve(q)).carta, null); await codigo(j.hacer(q, 'otra'), 'datos_invalidos'); await codigo(j.hacer(x, 'responder', 'ya'), 'datos_invalidos');
  await j.ok(q, 'responder', 'ya'); assert.equal((await j.ve(x)).fase, 'jugar'); assert.ok((await j.ve(x)).carta); await j.ok(q, 'responder', 'ya');
  let v = await j.ve(x); assert.equal(v.fase, 'votar'); assert.deepEqual(new Set(v.faltan), new Set([x.jugador, y.jugador])); await codigo(j.hacer(q, 'responder', 'si'), 'datos_invalidos');
  await j.ok(x, 'responder', 'si'); assert.deepEqual((await j.ve(y)).respuestas, []); await j.ok(y, 'responder', 'no'); assert.deepEqual((await j.ve(x)).puntos, { [q.jugador]: 1 }, 'el empate cuenta como que sí'); await j.siguiente();
  assert.notEqual((await j.quien()), q); await j.ok(await j.quien(), 'responder', 'ya'); await j.pasa('12 seconds'); await j.ok(q, 'seguir'); assert.equal((await j.r()).va, 2, 'si se fue sin decir nada, sale otra');
});

test('teléfono dibujado: cada cuaderno da la vuelta y luego se ve completo', async () => {
  const j = await jugar('dibujado', { nombres: CUATRO }), [a, b, c, d] = j.gente, P = [a, b, c, d];
  let v = await j.ve(a); assert.equal(v.fase, 'escribir'); assert.equal(v.clave, 'escribir0'); assert.equal(v.mas.pasos, 3); assert.equal(MAZO[v.mas.idea].mazo, 'dibujado'); assert.notEqual(v.mas.idea, (await j.ve(b)).mas.idea); assert.equal(v.cartas, null);
  await codigo(j.hacer(a, 'responder', 'x'), 'datos_invalidos'); await j.todos('Un perro azul', 'Una casa', 'Un sol', 'Un pez');
  v = await j.ve(b); assert.equal(v.fase, 'dibujar'); assert.equal(v.mas.llego, 'Un perro azul'); assert.equal((await j.ve(a)).mas.llego, 'Un pez'); assert.ok(!sabe(v, 'Una casa'));
  await codigo(j.hacer(b, 'responder', 'no soy un dibujo'), 'datos_invalidos'); await codigo(j.hacer(b, 'responder', '1,2'), 'datos_invalidos');
  const D = n => `${n},10,20,30,40;5,5,6,6`; await j.todos(D(1), D(2), D(3), D(4));
  v = await j.ve(c); assert.equal(v.fase, 'describir'); assert.equal(v.mas.llego, D(2)); await j.todos('A ve', 'B ve', 'C ve', 'D ve');
  v = await j.ve(a); assert.equal(v.fase, 'album'); assert.deepEqual(v.mas.hojas.map(h => [h.de, h.valor]), [[a.jugador, 'Un perro azul'], [b.jugador, D(2)], [c.jugador, 'C ve']]);
  await codigo(j.hacer(b, 'estrella', '1'), 'datos_invalidos'); await j.ok(a, 'estrella', '1'); await j.ok(d, 'estrella', '1'); await j.ok(b, 'estrella', '2'); v = await j.ve(a); assert.deepEqual(v.mas.hojas.map(h => h.n), [0, 2, 1]); assert.equal(v.mia, '1');
  const visto = await j.r(); await j.ok(a, 'pagina', null, visto); await j.ok(b, 'pagina', null, visto); assert.equal((await j.r()).dato, 1, 'dos toques a la vez pasan una sola hoja');
  v = await j.ve(a); assert.deepEqual(v.mas.hojas.map(h => h.de), [b, c, d].map(p => p.jugador)); assert.equal(v.mia, null);
  for (let i = 0; i < 3; i++) await j.ok(a, 'pagina'); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, { [b.jugador]: 2, [c.jugador]: 1 }); assert.ok(!sabe(v.respuestas, '10,20'));
  // Segunda partida: quien no entrega deja la hoja en blanco, y si no escribió va con la idea que le tocó.
  await j.siguiente(); assert.equal((await j.r()).va, 2); await j.ok(a, 'responder', 'Una nube'); await j.pasa('75 seconds'); await j.ok(a, 'seguir'); v = await j.ve(c); assert.equal(v.fase, 'dibujar'); assert.equal(v.mas.llego, MAZO[(await j.r()).cartas[1]].nombre);
  await j.ok(b, 'responder', D(7)); await d.llamar('salir', { p_sala: j.sala }); await j.pasa('2 minutes'); await j.ok(a, 'seguir'); v = await j.ve(a); assert.equal(v.fase, 'describir'); assert.equal(v.mas.llego, ''); assert.ok(P.length);
  assert.deepEqual((await db.sql('select private.mdu_pasos(n) p from generate_series(3,10) n')).map(x => x.p), [3, 3, 5, 5, 7, 7, 7, 7]);
});

/** El lobo con los papeles puestos: a cada quien el suyo, en orden. */
async function pueblo(papeles) {
  const j = await jugar('lobo', { nombres: OCHO.slice(0, papeles.length) });
  const r = await j.r(); await j.pon({ secreto: { ...r.secreto, papeles: Object.fromEntries(j.gente.map((p, i) => [p.jugador, papeles[i]])) } });
  j.noche = async (...v) => { for (const [i, x] of v.entries()) if (x !== undefined) await j.ok(j.gente[i], 'responder', x === 'ya' ? 'ya' : j.gente[x].jugador); };
  return j;
}

test('el lobo: cada quien ve solo su papel, y la manada se conoce', async () => {
  const j = await pueblo(['lobo', 'lobo', 'vidente', 'bruja', 'pueblo', 'pueblo', 'pueblo', 'pueblo']), [l1, l2, vid, bru, p1, p2] = j.gente;
  let v = await j.ve(p1); assert.equal(v.fase, 'papel'); assert.equal(v.mas.papel, 'pueblo'); assert.equal(v.mas.cuantos, 2); assert.equal(v.mas.bruja, true);
  for (const p of [p1, vid, bru]) { v = await j.ve(p); assert.equal(v.mas.manada, null); assert.equal(v.mas.papeles, null); assert.ok(!sabe(v, '"lobo"') || v.juego === 'lobo'); assert.ok(!JSON.stringify(v.mas).includes('lobo')); }
  assert.deepEqual((await j.ve(l1)).mas.manada, [l2.jugador]); for (let i = 0; i < 8; i++) await j.ok(j.gente[i], 'responder', 'ya');
  // Primera noche: los lobos eligen, la vidente mira y los demás también tocan para no delatarse.
  assert.equal((await j.r()).clave, 'noche1'); await codigo(j.hacer(l1, 'responder', l2.jugador), 'datos_invalidos'); await codigo(j.hacer(p1, 'responder', p1.jugador), 'datos_invalidos');
  await j.noche(4, 4, 0, 5); assert.deepEqual((await j.ve(l1)).mas.eligen, { [l1.jugador]: p1.jugador, [l2.jugador]: p1.jugador }); assert.equal((await j.ve(p1)).mas.eligen, null); assert.deepEqual((await j.ve(vid)).mas.vistos, { [l1.jugador]: true });
  await codigo(j.hacer(vid, 'responder', p2.jugador), 'datos_invalidos'); assert.deepEqual((await j.ve(vid)).mas.vistos, { [l1.jugador]: true }, 'la vidente solo mira a una persona por noche');
  await j.noche(undefined, undefined, undefined, undefined, 0, 0, 0, 0);
  v = await j.ve(bru); assert.equal(v.fase, 'bruja'); assert.equal(v.mas.victima, p1.jugador); assert.equal((await j.ve(p2)).mas.victima, null); assert.deepEqual((await j.ve(p2)).faltan, [], 'no se dice quién es la bruja');
  await codigo(j.hacer(p2, 'responder', 'nada'), 'datos_invalidos'); await j.ok(bru, 'responder', 'salvar'); v = await j.ve(p2); assert.equal(v.fase, 'dia'); assert.deepEqual(v.mas.murio, []); assert.equal((await j.ve(bru)).mas.cura, false);
  // De día empatan: no sale nadie.
  const votan = async m => { for (const p of j.gente) if (m.has(p)) await j.ok(p, 'responder', m.get(p) === 'nadie' ? 'nadie' : m.get(p).jugador); };
  await votan(new Map([[l1, p2], [l2, p2], [vid, l1], [bru, l1], [p1, 'nadie'], [p2, 'nadie'], [j.gente[6], 'nadie'], [j.gente[7], l1]])); v = await j.ve(p1); assert.equal(v.fase, 'atardecer'); assert.deepEqual(v.mas.murio, []); assert.equal(v.mas.votos[l1.jugador], p2.jugador);
  await j.ok(p1, 'siguiente'); assert.equal((await j.r()).clave, 'noche2');
  // Segunda noche: la bruja envenena a un lobo, y muere también la víctima.
  await j.noche(6, 6, 1, 0, 0, 0, 0, 0); v = await j.ve(bru); assert.equal(v.mas.victima, null, 'ya gastó la cura'); await codigo(j.hacer(bru, 'responder', 'salvar'), 'datos_invalidos'); await j.ok(bru, 'responder', l1.jugador);
  v = await j.ve(p1); assert.deepEqual(new Set(v.mas.murio), new Set([l1.jugador, j.gente[6].jugador])); assert.equal(v.mas.muertos.find(m => m.id === l1.jugador).papel, 'lobo'); assert.ok(!v.mas.vivos.includes(l1.jugador)); await codigo(j.hacer(l1, 'responder', p1.jugador), 'datos_invalidos');
  await votan(new Map([[l2, p1], [vid, l2], [bru, l2], [p1, l2], [p2, l2], [j.gente[7], l2]])); v = await j.ve(p1); assert.equal(v.fase, 'resultado'); assert.equal(v.mas.gana, 'pueblo'); assert.equal(v.mas.papeles[vid.jugador], 'vidente');
  assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 0, Beto: 3, Caro: 3, Dany: 3, Eli: 3, Fer: 3, Gabo: 3 }); await j.siguiente(); assert.equal((await p1.estado()).sala.estado, 'terminada');
});

test('el lobo: gana la manada cuando ya son iguales, y se puede ir cualquiera', async () => {
  let j = await pueblo(['lobo', 'vidente', 'pueblo', 'pueblo', 'pueblo']), g = j.gente; for (const p of g) await j.ok(p, 'responder', 'ya');
  await j.noche(1, 0, 0, 0, 0); let v = await j.ve(g[2]); assert.equal(v.fase, 'dia', 'sin bruja amanece luego luego'); assert.deepEqual(v.mas.murio, [g[1].jugador]);
  for (const i of [0, 2, 3, 4]) await j.ok(g[i], 'responder', g[i === 4 ? 3 : 4].jugador); assert.equal((await j.ve(g[2])).fase, 'atardecer'); await j.ok(g[2], 'siguiente');
  await j.ok(g[0], 'responder', g[2].jugador); await j.ok(g[2], 'responder', g[0].jugador); await codigo(j.hacer(g[0], 'seguir'), 'aun_no'); await j.pasa('60 seconds'); await j.ok(g[0], 'seguir');
  v = await j.ve(g[3]); assert.equal(v.fase, 'resultado'); assert.equal(v.mas.gana, 'lobo'); assert.deepEqual(v.puntos, { [g[0].jugador]: 3 });
  j = await pueblo(['lobo', 'vidente', 'bruja', 'pueblo', 'pueblo', 'pueblo']); g = j.gente; for (const p of g) await j.ok(p, 'responder', 'ya'); await j.noche(3, 0, 0, 0, 0); await g[5].llamar('salir', { p_sala: j.sala }); assert.equal((await j.r()).fase, 'bruja', 'ya no se espera a quien se fue');
  await g[2].llamar('salir', { p_sala: j.sala }); assert.equal((await g[0].estado()).sala.estado, 'terminada', 'con cuatro ya no alcanza');
  for (const n of [5, 6, 7, 8, 9, 10]) { const [{ p }] = await db.sql('select private.mdu_papeles(array(select gen_random_uuid() from generate_series(1,$1::integer))) as p', [n]), c = x => Object.values(p).filter(y => y === x).length; assert.deepEqual([c('lobo'), c('vidente'), c('bruja'), Object.keys(p).length], [n < 8 ? 1 : 2, 1, n < 6 ? 0 : 1, n]); }
});

test('más a fondo: va por etapas, pasar no cuesta y se puede cambiar', async () => {
  const j = await jugar('fondo', { nombres: DOS, modo: 'pareja' }), [a, b] = j.gente, etapas = [];
  for (let i = 1; i <= 12; i++) {
    const v = await j.ve(a); assert.equal(v.va, i); assert.equal(MAZO[v.carta].grupo, String(v.mas.etapa)); etapas.push(v.mas.etapa);
    if (i === 2) { await j.ok(a, 'responder', 'si'); await j.ok(b, 'otra'); assert.notEqual((await j.ve(a)).carta, v.carta); assert.equal((await j.ve(a)).mia, null); }
    await j.ok(a, 'responder', 'si'); await j.ok(b, 'responder', i % 2 ? 'si' : 'paso');
  }
  assert.deepEqual(etapas, [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]); assert.deepEqual(await j.puntos(), { Lupe: 12, Ana: 6 }); assert.equal((await a.estado()).sala.estado, 'terminada');
});

test('calientes: manda el nivel más bajo, y solo si los dos quieren', async () => {
  const a = await db.persona(), crear = (tipo, modo) => a.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: modo, p_duracion: 'noche', p_tipo: tipo });
  for (const t of ['ardientes', 'antojos', 'caliente']) await codigo(crear(t, 'amigos'), 'solo_pareja');
  const r = await crear('ardientes', 'pareja'), b = await db.persona(); await b.llamar('unirse', { p_codigo: r.codigo, p_nombre: 'Ana' }); const nivel = (p, n) => p.llamar('nivel', { p_sala: r.sala, p_nivel: n });
  await codigo(a.llamar('empezar', { p_sala: r.sala }), 'falta_aceptar'); await nivel(a, 3); await codigo(a.llamar('empezar', { p_sala: r.sala }), 'falta_aceptar'); await codigo(nivel(a, 4), 'datos_invalidos'); await codigo(nivel(a, null), 'datos_invalidos'); await nivel(b, 2);
  let e = await b.llamar('estado', { p_sala: r.sala, p_rev: null }); assert.equal(e.sala.nivel, 2); assert.equal(e.yo.nivel, 2); assert.ok(e.jugadores.every(j => !('nivel' in j)), 'no se dice hasta dónde quería la otra persona');
  assert.equal((await a.llamar('empezar', { p_sala: r.sala })).ok, true);
  const g = await partida(db, { tipo: 'nunca', nombres: TRES, modo: 'amigos' }); await codigo(g.gente[0].llamar('nivel', { p_sala: g.sala, p_nivel: 3 }), 'solo_pareja'); await codigo(g.gente[0].llamar('cambiar', { p_sala: g.sala, p_tipo: 'ardientes', p_estado: 'jugando' }), 'solo_pareja');
});

test('preguntas calientes: empiezan un nivel abajo y suben', async () => {
  for (const n of [1, 2, 3]) {
    const j = await jugar('ardientes', { nivel: n }), vistos = [];
    for (let i = 1; i <= 12; i++) { const v = await j.ve(j.gente[0]); vistos.push(MAZO[v.carta].nivel ?? 1); await j.todos('si', 'paso'); }
    assert.deepEqual(vistos, Array.from({ length: 12 }, (_, i) => (n > 1 && i < 4 ? n - 1 : n)));
  }
});

test('antojos: solo se sabe lo que quieren los dos', async () => {
  const j = await jugar('antojos', { nivel: 3 }), [a, b] = j.gente, si = [];
  await j.ok(a, 'responder', 'si'); let v = await j.ve(b); assert.ok(!sabe(v, '"si"')); assert.deepEqual(v.faltan, [b.jugador]); await j.ok(b, 'responder', 'no');
  let r = await j.r(); assert.equal(r.va, 2, 'si no coinciden, sigue otra sin decir nada'); v = await j.ve(a); assert.equal(v.fase, 'responder'); assert.deepEqual(v.mas.lista, []); assert.deepEqual(v.respuestas, []);
  si.push(r.carta); await j.todos('si', 'talvez'); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.equal(v.mas.coinciden, 1); assert.deepEqual(v.mas.lista, [{ carta: r.carta, como: 1 }]); assert.deepEqual(v.respuestas, []); assert.ok(!sabe(v, 'talvez') || v.mia === 'talvez'); assert.ok(!sabe(await j.ve(a), 'talvez'));
  await j.siguiente(); r = await j.r(); await j.todos('si', 'si'); v = await j.ve(b); assert.equal(v.mas.coinciden, 2); assert.equal(v.mas.lista.length, 2); assert.equal(v.mas.lista[0].carta, r.carta); assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 0 }, 'aquí nadie gana puntos');
  await j.siguiente(); for (let i = 4; i < 15; i++) await j.todos('no', 'si'); await j.todos('no', 'no'); v = await j.ve(a); assert.equal(v.fase, 'resultado', 'la última siempre enseña la lista'); assert.equal(v.mas.coinciden, 0); assert.equal(v.mas.lista.length, 2);
  await j.siguiente(); assert.equal((await a.estado()).sala.estado, 'terminada');
});

test('bajarle al nivel vale en ese momento', async () => {
  let j = await jugar('ardientes', { nivel: 3 }); const nivel = (p, n) => p.llamar('nivel', { p_sala: j.sala, p_nivel: n }); let [a, b] = j.gente;
  await j.pon({ carta: 3100 }); assert.equal(MAZO[3100].nivel, 3); assert.equal((await nivel(b, 1)).ok, true); let r = await j.r(); assert.equal(MAZO[r.carta].nivel ?? 1, 1); assert.equal((await a.estado()).sala.nivel, 1); assert.equal(r.va, 1);
  await codigo(nivel(b, 0), 'cambia_de_juego'); await nivel(b, 3); assert.equal((await a.estado()).sala.nivel, 3);
  assert.equal((await b.llamar('cambiar', { p_sala: j.sala, p_tipo: 'nunca', p_estado: 'jugando' })).ok, true); await nivel(b, 0); assert.equal((await a.estado()).sala.picantes, false); await codigo(a.llamar('cambiar', { p_sala: j.sala, p_tipo: 'antojos', p_estado: 'jugando' }), 'falta_aceptar');
  await nivel(b, 2); assert.equal((await a.llamar('cambiar', { p_sala: j.sala, p_tipo: 'antojos', p_estado: 'jugando' })).ok, true); assert.equal((await a.estado()).sala.nivel, 2);
  // En Calientes, las cartas de la mano que ya no quedan se cambian por otras.
  j = await caliente('caliente', 3, { duracion: 'semana' }); [a, b] = j.gente; const manos = async () => (await db.sql('select carta from public.mdu_manos where sala_id=$1', [j.sala])).map(x => CARTA[x.carta]);
  let m = await manos(); assert.equal(m.length, 12); assert.ok(m.every(c => c.familia === 'verde' || (c.picante && c.nivel >= 2))); await nivel(a, 1); m = await manos(); assert.equal(m.length, 12); assert.equal(m.filter(c => c.familia === 'verde').length, 2); assert.ok(m.every(c => c.familia === 'verde' || (c.picante && !c.nivel)));
  // Memorama con premio: las cartas son favores, y si hay calientes salen esas.
  j = await caliente('memorama', 3); const monton = async () => (await db.sql('select monton from public.mdu_mesas where sala_id=$1', [j.sala]))[0].monton.map(x => CARTA[x]);
  assert.ok((await monton()).filter(c => c.picante).length >= 10); await j.gente[0].llamar('nivel', { p_sala: j.sala, p_nivel: 0 }); assert.ok((await monton()).every(c => !c.picante)); assert.equal((await monton()).length, 20);
});

test('las salas de antes y la app anterior siguen igual', async () => {
  // El interruptor de siempre ("picantes") es el nivel coqueto: nunca salen las nuevas.
  const j = await partida(db, { tipo: 'caliente', picantes: true, duracion: 'semana' }); assert.equal((await j.gente[0].estado()).sala.nivel, 1);
  for (let i = 0; i < 30; i++) await db.sql(`select private.mdu_robar($1,$2,'accion')`, [j.sala, j.gente[0].jugador]);
  assert.ok((await j.mano(j.gente[0])).every(x => !CARTA[x.carta].nivel));
  const n = await partida(db, { tipo: 'nunca', picantes: true, duracion: 'noche' }), vistas = new Set();
  for (let i = 0; i < 15; i++) { const r = (await db.sql('select * from public.mdu_rondas where sala_id=$1 order by num desc limit 1', [n.sala]))[0]; vistas.add(r.carta); await db.sql('select private.mdu_nueva_ronda($1,1)', [n.sala]); }
  assert.ok([...vistas].every(c => !MAZO[c].nivel));
});

test('modo tragos: lo prende cualquiera, cada quien dice si toma y nunca va con las calientes', async () => {
  const j = await partida(db, { tipo: 'nunca', nombres: TRES, modo: 'amigos' }), [a, b] = j.gente, tragos = (p, si, sala = j.sala) => p.llamar('tragos', { p_sala: sala, p_si: si });
  assert.equal((await a.estado()).sala.tragos, false); assert.equal((await tragos(b, true)).ok, true); assert.equal((await a.estado()).sala.tragos, true); await a.llamar('sin_alcohol', { p_sala: j.sala, p_si: true });
  const e = await b.estado(); assert.deepEqual(e.jugadores.map(x => x.sinAlcohol), [true, false, false]); assert.equal(e.yo.sinAlcohol, false); assert.equal((await tragos(a, false)).ok, true); assert.equal((await a.estado()).sala.tragos, false);
  const x = await db.persona(); await codigo(tragos(x, true), 'no_estas'); await codigo(x.llamar('sin_alcohol', { p_sala: j.sala, p_si: true }), 'no_estas');
  const c = await caliente('ardientes', 2); await codigo(tragos(c.gente[0], true, c.sala), 'tragos_no');
  // Se prendió en la espera y luego los dos aceptaron calientes: al empezar se apaga.
  const p = await db.persona(), q = await db.persona(), r = await p.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'pareja', p_duracion: 'noche', p_tipo: 'nunca' }); await q.llamar('unirse', { p_codigo: r.codigo, p_nombre: 'Ana' });
  await tragos(p, true, r.sala); for (const y of [p, q]) await y.llamar('nivel', { p_sala: r.sala, p_nivel: 2 }); await p.llamar('empezar', { p_sala: r.sala }); assert.equal((await p.llamar('estado', { p_sala: r.sala, p_rev: null })).sala.tragos, false);
});
