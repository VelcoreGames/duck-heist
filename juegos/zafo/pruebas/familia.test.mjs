// Modo familiar, equipos, lo que hizo cada quien en la noche y "Esta no me gustó".
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantarBase, partida } from './base.mjs';

const leer = u => JSON.parse(readFileSync(new URL(u, import.meta.url), 'utf8'));
const MAZOS = leer('../src/mazos.json'), CARTAS = leer('../src/cartas.json');
const GRANDES = new Set(MAZOS.filter(t => t.grandes).map(t => t.num)), CARTAS_GRANDES = new Set(CARTAS.filter(t => t.grandes).map(t => t.num));
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const bien = async promesa => { const r = await promesa; assert.equal(r.ok, true, r.code); return r; };

/** Una partida de amigos, con atajos para jugar sus rondas. */
async function jugar(tipo, o = {}) {
  const j = await partida(db, { tipo, nombres: ['Lupe', 'Ana', 'Beto', 'Caro'], modo: 'amigos', duracion: 'noche', ...o });
  j.ronda = async (p = j.gente[0]) => (await p.estado()).ronda;
  j.hacer = async (p, accion, valor = null, visto) => { const r = visto ?? await j.ronda(p); return p.llamar('ronda', { p_sala: j.sala, p_ronda: r.num, p_fase: r.clave, p_accion: accion, p_valor: valor }); };
  j.ok = async (...a) => bien(j.hacer(...a));
  j.pon = async campos => { const k = Object.keys(campos); await db.sql(`update public.mdu_rondas set ${k.map((c, i) => `${c}=$${i + 2}`).join(',')} where id=(select id from public.mdu_rondas where sala_id=$1 order by num desc limit 1)`, [j.sala, ...Object.values(campos)]); };
  j.quien = async () => { const r = await j.ronda(); return j.gente.find(p => p.jugador === r.quien); };
  j.cambia = (t, estado = 'jugando') => j.gente[0].llamar('cambiar', { p_sala: j.sala, p_tipo: t, p_estado: estado });
  j.familiar = si => j.gente[0].llamar('familiar', { p_sala: j.sala, p_si: si });
  j.equipos = (que, p = j.gente[0]) => p.llamar('equipos', { p_sala: j.sala, p_que: que });
  /** Deja a los dos primeros en Sol y a los demás en Luna, sin depender de la suerte. */
  j.bandos = async (...b) => { for (const [i, p] of j.gente.entries()) await db.sql('update public.mdu_jugadores set bando=$2 where id=$1', [p.jugador, b[i]]); };
  return j;
}

test('catálogo: las marcadas quedaron en la base y en familia sobran cartas en todos los juegos', async () => {
  assert.deepEqual(new Set((await db.sql('select num from public.mdu_tarjetas where grandes')).map(x => x.num)), GRANDES);
  assert.deepEqual(new Set((await db.sql('select num from public.mdu_cartas where grandes')).map(x => x.num)), CARTAS_GRANDES);
  for (const mazo of new Set(MAZOS.map(t => t.mazo))) {
    if (['ardientes', 'antojos', 'paranoia'].includes(mazo)) continue;
    const quedan = MAZOS.filter(t => t.mazo === mazo && !t.picante && !t.temporada && t.modo !== 'pareja' && !t.grandes).length;
    assert.ok(quedan >= (mazo === 'basta' ? 15 : 55), `${mazo}: en familia solo quedan ${quedan}`);
  }
});

test('modo familiar: quita el alcohol y las de grandes, también las que ya estaban en la mesa', async () => {
  const j = await jugar('nunca'), [a, b] = j.gente;
  await bien(a.llamar('tragos', { p_sala: j.sala, p_si: true }));
  const grande = MAZOS.find(t => t.mazo === 'nunca' && t.grandes && t.modo !== 'pareja').num;
  await j.pon({ carta: grande });
  await bien(j.familiar(true));
  const e = await b.estado(); assert.equal(e.sala.familiar, true); assert.equal(e.sala.tragos, false); assert.equal(e.ronda.va, 1); assert.notEqual(e.ronda.carta, grande);
  await codigo(a.llamar('tragos', { p_sala: j.sala, p_si: true }), 'familia_tragos');
  // Muchas cartas de todos los juegos: nunca sale una de grandes.
  for (const mazo of ['nunca', 'probable', 'cuento', 'fondo', 'mimica', 'frase', 'piensen', 'tres']) {
    const [{ v }] = await db.sql('select private.mdu_tarjetas($1,$2,200) as v', [j.sala, mazo]);
    assert.ok(v.length > 40); assert.ok(v.every(n => !GRANDES.has(n)), mazo);
  }
  for (const f of ['pregunta', 'reto']) { await db.sql(`update public.mdu_salas set tipo='verdad' where id=$1`, [j.sala]); for (let i = 0; i < 60; i++) { const [{ n }] = await db.sql('select private.mdu_escoger($1,$2) as n', [j.sala, f]); assert.ok(!CARTAS_GRANDES.has(n)); } }
  for (let i = 0; i < 40; i++) { const [{ n }] = await db.sql(`select private.mdu_prenda($1,'{}') as n`, [j.sala]); assert.ok(!CARTAS_GRANDES.has(n)); }
  await bien(j.familiar(false)); assert.equal((await b.estado()).sala.familiar, false);
  await bien(a.llamar('tragos', { p_sala: j.sala, p_si: true }));
});

test('modo familiar: Paranoia no sale, ni en la lista, y solo es para amigos', async () => {
  const j = await jugar('nunca'), [a] = j.gente;
  await bien(a.llamar('lista', { p_sala: j.sala, p_tipos: ['probable', 'paranoia', 'bomba'] }));
  await bien(j.familiar(true));
  assert.deepEqual((await a.estado()).noche.lista, ['probable', 'bomba']);
  await codigo(a.llamar('lista', { p_sala: j.sala, p_tipos: ['paranoia'] }), 'familia_no');
  await codigo(j.cambia('paranoia'), 'familia_no');
  await bien(j.familiar(false)); await bien(j.cambia('paranoia')); await codigo(j.familiar(true), 'familia_no');
  const d = await partida(db, { tipo: 'nunca', duracion: 'noche' });
  await codigo(d.gente[0].llamar('familiar', { p_sala: d.sala, p_si: true }), 'solo_amigos');
  await codigo((await db.persona()).llamar('familiar', { p_sala: j.sala, p_si: true }), 'no_estas');
});

test('modo familiar: las que escribió el grupo no salen, y en Pregunta o reto se puede volver a escoger', async () => {
  const j = await jugar('nunca'), [a] = j.gente;
  await bien(a.llamar('propia', { p_sala: j.sala, p_mazo: 'nunca', p_texto: 'Yo nunca he hecho algo que no les voy a decir.' }));
  await j.pon({ propia: 'La que ya estaba en la mesa', carta: null }); await bien(j.familiar(true));
  assert.equal((await j.ronda()).propia, null);
  for (let i = 0; i < 12; i++) assert.equal((await db.sql(`select private.mdu_propia_de($1,'nunca',1) as t`, [j.sala]))[0].t, null);
  await bien(j.familiar(false)); await bien(j.cambia('verdad'));
  const e = await a.estado(), toca = j.gente.find(p => p.jugador === e.sala.turno);
  await bien(toca.llamar('turno', { p_sala: j.sala, p_accion: 'pregunta' }));
  await db.sql(`update public.mdu_jugadas set carta=$2 where sala_id=$1 and estado='aceptada'`, [j.sala, CARTAS.find(c => c.grandes && c.familia === 'pregunta').num]);
  await bien(j.familiar(true));
  assert.equal((await a.estado()).sala.turno, toca.jugador); await bien(toca.llamar('turno', { p_sala: j.sala, p_accion: 'pregunta' }));
});

test('modo familiar: las manos, la frase y el memorama se cambian por cartas para todos', async () => {
  const c = await partida(db, { tipo: 'clasico', modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto'] }), g = CARTAS.find(x => x.grandes && x.num <= 150 || x.num === 132).num;
  const antes = (await c.mano(c.gente[1])).length; await c.dar(c.gente[1], g);
  await bien(c.gente[0].llamar('familiar', { p_sala: c.sala, p_si: true }));
  const ya = await c.mano(c.gente[1]); assert.equal(ya.length, antes + 1); assert.ok(ya.every(x => !CARTAS_GRANDES.has(x.carta)));
  const f = await jugar('frase'), tienen = new Set((await db.sql('select carta from public.mdu_remates')).map(r => r.carta)), remate = MAZOS.find(t => t.mazo === 'remate' && t.grandes && !tienen.has(t.num)).num;
  await db.sql('update public.mdu_remates set carta=$2 where ctid=(select ctid from public.mdu_remates where jugador_id=$1 limit 1)', [f.gente[1].jugador, remate]);
  await bien(f.familiar(true));
  const e = (await f.gente[1].estado()).ronda; assert.equal(e.mano.length, 5); assert.ok(!e.mano.includes(remate));
  const m = await jugar('memorama'); await db.sql('update public.mdu_mesas set monton[1]=$2 where sala_id=$1', [m.sala, CARTAS.find(x => x.grandes && x.mazo === 'rapida').num]);
  await bien(m.familiar(true));
  assert.ok((await db.sql('select monton from public.mdu_mesas where sala_id=$1', [m.sala]))[0].monton.every(n => !CARTAS_GRANDES.has(n)));
});

test('equipos: se reparten parejo, cada quien se puede cambiar y nadie se queda sin compañía', async () => {
  const j = await jugar('nunca', { nombres: ['Lupe', 'Ana', 'Beto', 'Caro', 'Dani'] }), [a, b] = j.gente;
  const bandos = async () => (await a.estado()).jugadores.map(x => x.bando);
  assert.deepEqual(await bandos(), [null, null, null, null, null]);
  await bien(j.equipos('si'));
  const v = await bandos(); assert.ok([2, 3].includes(v.filter(x => x === 0).length)); assert.ok(v.every(x => x === 0 || x === 1)); assert.equal((await b.estado()).sala.equipos, true);
  await bien(j.equipos('cambiarme', b)); assert.equal((await bandos())[1], 1 - v[1]);
  for (let i = 0; i < 6; i++) { await bien(j.equipos('revolver')); const n = (await bandos()).filter(x => x === 0).length; assert.ok(n === 2 || n === 3); }
  // Quien llega después cae en el que tiene menos.
  await j.bandos(0, 0, 0, 1, 1); const f = await db.persona(); await bien(f.llamar('unirse', { p_codigo: j.codigo, p_nombre: 'Eli' }));
  assert.equal((await bandos())[5], 1);
  // Si todos se fueron al mismo, al empezar se emparejan.
  await j.bandos(0, 0, 0, 0, 0); await db.sql('update public.mdu_jugadores set bando=0 where sala_id=$1', [j.sala]);
  await bien(j.cambia('mimica')); const r = await j.ronda(); assert.deepEqual(r.equipos.de.map(x => x.length), [4, 2]);
  await codigo(j.equipos('otra cosa'), 'datos_invalidos'); await bien(j.equipos('no')); assert.deepEqual(await bandos(), [null, null, null, null, null, null]);
  const d = await partida(db, { tipo: 'nunca', duracion: 'noche' }); await codigo(d.gente[0].llamar('equipos', { p_sala: d.sala, p_que: 'si' }), 'solo_amigos');
});

test('equipos: Mímica y Palabra prohibida turnan al equipo, cada palabra es para todos los suyos y gana el que junte más', async () => {
  for (const tipo of ['mimica', 'prohibida']) {
    const j = await jugar('nunca', { nombres: ['Lupe', 'Ana', 'Beto', 'Caro', 'Dani'] }); await bien(j.equipos('si')); await j.bandos(0, 1, 0, 1, 1); await bien(j.cambia(tipo));
    const turnos = [], [a, , b] = j.gente;
    for (let va = 1; va <= 6; va++) {
      const r = await j.ronda(), q = await j.quien(); assert.equal(r.va, va); assert.equal(r.de, 6, 'dos turnos por el equipo más grande'); turnos.push(q.nombre);
      await j.ok(q, 'responder', 'ya');
      await codigo(j.hacer(q, 'responder', 'quien sea'), 'datos_invalidos');
      await j.ok(q, 'responder', va % 2 ? 'si,,si' : 'si,'); // Sol junta 2 por turno, y Luna 1.
      const f = await j.ronda(); assert.equal(f.fase, 'resultado'); assert.deepEqual(f.equipos.gano, va % 2 ? [2, 0] : [0, 1]); assert.equal(f.cartas.length, va % 2 ? 3 : 2);
      assert.deepEqual(f.puntos, Object.fromEntries((va % 2 ? [0, 2] : [1, 3, 4]).map(i => [j.gente[i].jugador, va % 2 ? 2 : 1])));
      await j.ok(a, 'siguiente');
    }
    assert.deepEqual(turnos, ['Lupe', 'Ana', 'Beto', 'Caro', 'Lupe', 'Dani']);
    const e = await b.estado(); assert.equal(e.sala.estado, 'terminada'); assert.deepEqual(Object.values(await j.puntos()), [6, 3, 6, 3, 3]);
    assert.deepEqual(e.noche.juegos[0].equipos.total, [6, 3]);
    assert.deepEqual(j.gente.map(p => e.noche.juegos[0].puntos[p.jugador]), [3, 1, 3, 1, 1]);
  }
});

test('equipos: el marcador sigue de un turno a otro, y quien entra tarde acaba con lo de su equipo', async () => {
  const j = await jugar('nunca'); await bien(j.equipos('si')); await j.bandos(0, 0, 1, 1); await bien(j.cambia('mimica')); const [a] = j.gente;
  const turno = async palabras => { const q = await j.quien(); await j.ok(q, 'responder', 'ya'); await j.ok(q, 'responder', palabras); await j.ok(a, 'siguiente'); };
  await turno('si,si,si'); assert.deepEqual((await j.ronda()).equipos.lleva, [3, 0]);
  const f = await db.persona(); await bien(f.llamar('unirse', { p_codigo: j.codigo, p_nombre: 'Eli' })); await db.sql('update public.mdu_jugadores set bando=1 where user_id=$1', [f.id]);
  await turno('si,si'); assert.deepEqual((await j.ronda()).equipos.lleva, [3, 2]); assert.equal((await j.ronda()).equipos.de[1].length, 3);
  // Si a quien le toca se va, le toca a otra persona del mismo equipo y no se pierde lo que llevan.
  const q = await j.quien(); await bien(q.llamar('salir', { p_sala: j.sala }));
  const r = await j.ronda(j.gente.find(p => p !== q)); assert.equal(r.va, 3); assert.deepEqual(r.equipos.lleva, [3, 2]);
  const otro = j.gente.find(p => p !== q); await bien(otro.llamar('acabar', { p_sala: j.sala }));
  const e = await f.llamar('estado', { p_sala: j.sala, p_rev: null }); assert.deepEqual(e.noche.juegos[0].equipos.total, [3, 2]); const suyo = e.noche.juegos[0].equipos.de.findIndex(x => x.includes(e.yo.id)); assert.equal(suyo, 0, 'pasó al equipo que se quedó con una sola persona'); assert.equal(e.yo.puntos, 3);
});

test('equipos: con menos de cuatro se juega como siempre', async () => {
  const j = await jugar('nunca', { nombres: ['Lupe', 'Ana', 'Beto'] }); await bien(j.equipos('si')); await bien(j.cambia('mimica'));
  const r = await j.ronda(); assert.equal(r.equipos, null); const q = await j.quien(), otra = j.gente.find(p => p !== q);
  await j.ok(q, 'responder', 'ya'); await codigo(j.hacer(q, 'responder', 'si'), 'datos_invalidos'); await j.ok(q, 'responder', otra.jugador);
  assert.deepEqual((await j.ronda()).puntos, { [q.jugador]: 1, [otra.jugador]: 1 });
});

test('equipos: en ¡Basta! cuenta lo mejor del equipo en cada columna, y repetir con los suyos no quita puntos', async () => {
  const j = await jugar('nunca'); await bien(j.equipos('si')); await j.bandos(0, 0, 1, 1); await bien(j.cambia('basta')); const [a, b, c, d] = j.gente; await j.pon({ dato: 0 });
  const visto = await j.ronda(); assert.equal(visto.equipos.de.length, 2);
  await j.ok(a, 'basta', JSON.stringify(['Ana', 'Ardilla', 'Asia', 'Atún', 'Aro']));
  const r = await j.ronda();
  await j.ok(b, 'responder', JSON.stringify(['Ana', '', 'Asia', '', '']), r); // repite con su equipo
  await j.ok(c, 'responder', JSON.stringify(['Alma', 'Ardilla', '', '', '']), r); // repite Ardilla con el otro
  await j.ok(d, 'responder', JSON.stringify(['', '', 'África', 'Zeta', '']), r);
  const v = await j.ronda(); assert.equal(v.fase, 'revisar');
  const hoja = id => v.mas.hojas.find(h => h.jugador === id.jugador).palabras.map(p => p.vale);
  assert.deepEqual(hoja(a), [10, 5, 10, 10, 10]); assert.deepEqual(hoja(b), [10, 0, 10, 0, 0]); assert.deepEqual(hoja(c), [10, 5, 0, 0, 0]); assert.deepEqual(hoja(d), [0, 0, 10, 0, 0]);
  // Para tachar cuentan los del otro equipo: con una de dos no basta, con las dos sí.
  await j.ok(c, 'tachar', `${a.jugador}:5`); assert.equal((await j.ronda()).mas.hojas.find(h => h.jugador === a.jugador).palabras[4].vale, 10);
  await j.ok(d, 'tachar', `${a.jugador}:5`); assert.equal((await j.ronda()).mas.hojas.find(h => h.jugador === a.jugador).palabras[4].vale, 0);
  for (const p of j.gente) await j.ok(p, 'responder', 'ya');
  const f = await j.ronda(); assert.equal(f.fase, 'resultado'); assert.deepEqual(f.equipos.hojas, [35, 25]); assert.deepEqual(f.equipos.gano, [3, 0]); assert.deepEqual(f.puntos, { [a.jugador]: 3, [b.jugador]: 3 });
});

test('equipos: Papelitos usa los que ya armaron en la sala', async () => {
  const j = await jugar('nunca'); await bien(j.equipos('si')); await j.bandos(1, 0, 1, 0); await bien(j.cambia('papelitos'));
  const e = (await j.gente[0].estado()).mesa.dato.equipos, ids = i => j.gente[i].jugador;
  assert.deepEqual(new Set(e[0]), new Set([ids(1), ids(3)])); assert.deepEqual(new Set(e[1]), new Set([ids(0), ids(2)]));
});

test('"esta no me gustó": ya no sale en ninguna sala donde esté esa persona, y se puede deshacer', async () => {
  const j = await jugar('basta'), [a, b] = j.gente, todas = MAZOS.filter(t => t.mazo === 'basta' && !t.temporada && t.modo !== 'pareja').map(t => t.num), [deja, ...quita] = todas;
  const sale = async () => (await db.sql(`select private.mdu_tarjetas($1,'basta',1) as v`, [j.sala]))[0].v[0];
  await bien(b.llamar('no_me_gusta', { p_tarjetas: quita, p_cartas: null, p_si: true })); await bien(b.llamar('no_me_gusta', { p_tarjetas: quita, p_cartas: null, p_si: true }));
  for (let i = 0; i < 15; i++) assert.equal(await sale(), deja);
  // Si ya no queda ninguna otra, el juego no se atora.
  await bien(a.llamar('no_me_gusta', { p_tarjetas: [deja], p_cartas: [], p_si: true })); assert.ok(todas.includes(await sale()));
  await bien(a.llamar('no_me_gusta', { p_tarjetas: [deja], p_cartas: [], p_si: false })); await bien(b.llamar('salir', { p_sala: j.sala }));
  const van = new Set(); for (let i = 0; i < 40; i++) van.add(await sale()); assert.ok(van.size > 5, 'ya se fue quien no las quería');
  // Las de Pregunta o reto también, y las de cama no se apuntan.
  const preguntas = CARTAS.filter(c => c.mazo === 'turno' && c.familia === 'pregunta' && !c.picante && !c.temporada && c.modo !== 'pareja' && c.noche).map(c => c.num), una = preguntas[3];
  await bien(a.llamar('no_me_gusta', { p_tarjetas: [], p_cartas: preguntas.filter(n => n !== una), p_si: true })); await db.sql(`update public.mdu_salas set tipo='verdad' where id=$1`, [j.sala]);
  for (let i = 0; i < 10; i++) assert.equal((await db.sql(`select private.mdu_escoger($1,'pregunta') as n`, [j.sala]))[0].n, una);
  const picante = MAZOS.find(t => t.picante).num; await bien(a.llamar('no_me_gusta', { p_tarjetas: [picante, 32000], p_cartas: [], p_si: true }));
  assert.equal((await db.sql('select count(*)::int as n from public.mdu_no_gusta where num in ($1,32000)', [picante]))[0].n, 0);
  await codigo(a.llamar('no_me_gusta', { p_tarjetas: [], p_cartas: [], p_si: true }), 'datos_invalidos');
  await codigo(db.llamarComo('authenticated', null, 'mdu_no_me_gusta', { p_tarjetas: [1], p_cartas: [], p_si: true }), 'sin_sesion');
  await assert.rejects(db.llamarComo('anon', null, 'mdu_no_me_gusta', { p_tarjetas: [1], p_cartas: [], p_si: true }), /permission denied/);
});

test('premios: al cerrar la noche se cuenta qué hizo cada quien, y antes no', async () => {
  const j = await jugar('nunca'), [a, b, c, d] = j.gente, todos = async (...v) => { const r = await j.ronda(); for (const [i, p] of j.gente.entries()) await j.ok(p, 'responder', v[i], r); };
  await todos('si', 'si', 'no', 'no'); await j.ok(a, 'siguiente'); await todos('si', 'no', 'no', 'no');
  await bien(j.cambia('probable')); await todos(b.jugador, b.jugador, b.jugador, a.jugador);
  await bien(j.cambia('cuento')); const q = await j.quien(), oyen = j.gente.filter(p => p !== q); await j.ok(q, 'responder', 'no');
  { const r = await j.ronda(); for (const [i, p] of oyen.entries()) await j.ok(p, 'responder', i ? 'si' : 'no', r); }
  await bien(j.cambia('bomba')); { const x = await j.quien(); await j.ok(x, 'responder', 'ya'); await j.ok(x, 'responder', d.jugador); }
  await bien(j.cambia('mimica')); { const x = await j.quien(), y = j.gente.find(p => p !== x); await j.ok(x, 'responder', 'ya'); await j.ok(x, 'responder', `${y.jugador},,${y.jugador}`); j.mimo = [x, y]; }
  await bien(j.cambia('verdad')); { const e = await a.estado(), x = j.gente.find(p => p.jugador === e.sala.turno); await bien(x.llamar('turno', { p_sala: j.sala, p_accion: 'reto' })); await bien(x.llamar('turno', { p_sala: j.sala, p_accion: 'listo' })); j.valiente = x; }
  await bien(a.llamar('acabar', { p_sala: j.sala }));
  assert.equal((await a.estado()).noche.hazanas, null, 'todavía no hay campeón');
  await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' }));
  const h = (await c.estado()).noche.hazanas, de = p => h[p.jugador] ?? {};
  assert.equal(de(a).confeso, 2); assert.equal(de(b).confeso, 1); assert.equal(de(b).santo, 1); assert.equal(de(c).santo, 2);
  assert.equal(de(b).votado, 3); assert.equal(de(a).votado, 1); assert.equal(de(q).engano, 2); assert.equal(de(oyen[0]).olfato, 1);
  assert.equal(de(d).bomba, 1); assert.equal(de(j.mimo[0]).actua, 2); assert.equal(de(j.mimo[1]).adivina, 2); assert.equal(de(j.valiente).valiente, 1);
  // La siguiente noche empieza en ceros.
  await bien(j.cambia('nunca', 'terminada')); await todos('no', 'no', 'no', 'no'); await db.sql('update public.mdu_jugadores set puntos=1 where id=$1', [d.jugador]); await bien(a.llamar('acabar', { p_sala: j.sala })); await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' }));
  const n = (await a.estado()).noche.hazanas; assert.deepEqual(n[a.jugador], { santo: 1 }); assert.deepEqual(n[d.jugador], { santo: 1, gano: 1 });
});

test('otra partida con la misma gente conserva el modo familiar y los equipos', async () => {
  const j = await jugar('nunca'), [a] = j.gente; await bien(j.familiar(true)); await bien(j.equipos('si')); await bien(a.llamar('acabar', { p_sala: j.sala }));
  const r = await bien(a.llamar('revancha', { p_sala: j.sala })), e = await a.llamar('estado', { p_sala: r.sala, p_rev: null });
  assert.equal(e.sala.familiar, true); assert.equal(e.sala.equipos, true);
});
