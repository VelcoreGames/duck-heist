// Turbo, Infinito, Calientes y Pregunta o reto.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantarBase, partida } from './base.mjs';

const CARTAS = JSON.parse(readFileSync(new URL('../src/cartas.json', import.meta.url), 'utf8'));
const de = Object.fromEntries(CARTAS.map(c => [c.num, c]));
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const crear = (p, tipo, modo = 'pareja', duracion = 'semana', nombre = 'Lupe') => p.llamar('crear_sala', { p_nombre: nombre, p_modo: modo, p_duracion: duracion, p_tipo: tipo });
const minutos = f => (new Date(f) - Date.now()) / 6e4;
const cerca = (a, b, mas = 0.2) => assert.ok(Math.abs(a - b) < mas, `${a} no es ${b}`);
const vaciar = j => db.sql('delete from public.mdu_manos where sala_id=$1', [j.sala]);
const atrasar = (j, campo, cuanto) => db.sql(`update public.mdu_jugadores set ${campo}=${campo}-$2::interval where sala_id=$1`, [j.sala, cuanto]);
const manos = async j => (await db.sql('select carta from public.mdu_manos where sala_id=$1', [j.sala])).map(m => de[m.carta]);
const TRES = { modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto'] };

// ---------------------------------------------------------------- crear

test('se crean los cinco modos y cada quien ve cuál es', async () => {
  const p = await db.persona();
  for (const [tipo, duracion] of [['clasico', 'mes'], ['turbo', 'turbo'], ['infinito', 'infinito'], ['caliente', 'mes'], ['verdad', 'noche']]) {
    const r = await crear(p, tipo, 'pareja', 'mes'); assert.equal(r.ok, true, tipo);
    const { sala } = await p.llamar('estado', { p_sala: r.sala, p_rev: null });
    assert.equal(sala.tipo, tipo); assert.equal(sala.duracion, duracion);
    assert.equal((await p.llamar('mis_salas')).salas.find(s => s.id === r.sala).tipo, tipo);
    await p.llamar('borrar', { p_sala: r.sala });
  }
  assert.equal((await crear(p, 'ruleta')).code, 'datos_invalidos');
  assert.equal((await crear(p, 'clasico', 'pareja', 'turbo')).code, 'datos_invalidos', 'el ritmo turbo solo lo pone su modo');
  assert.equal((await crear(p, 'caliente', 'amigos')).code, 'solo_pareja');
});

test('un celular con la versión anterior crea su sala como siempre y nunca recibe cartas que no conoce', async () => {
  const j = await partida(db, { tipo: null, duracion: 'mes', picantes: true }); const [a] = j.gente;
  assert.equal((await a.estado()).sala.tipo, 'clasico');
  for (let i = 0; i < 12; i++) {
    await vaciar(j); await atrasar(j, 'robo_desde', '10 days 1 minute'); await a.estado();
    for (const c of await manos(j)) assert.ok(c.num <= 150, c.nombre);
  }
  await a.llamar('acabar', { p_sala: j.sala });
  const r = await a.llamar('revancha', { p_sala: j.sala }); assert.equal(r.ok, true);
  assert.equal((await db.sql('select tipo from public.mdu_salas where id=$1', [r.sala]))[0].tipo, null);
});

test('el modo clásico reparte también cartas nuevas, nunca las de Pregunta o reto', async () => {
  const j = await partida(db, { duracion: 'mes', picantes: true }); const [a] = j.gente;
  const vistas = new Set();
  for (let i = 0; i < 25; i++) { await vaciar(j); await atrasar(j, 'robo_desde', '10 days 1 minute'); await a.estado(); for (const c of await manos(j)) { assert.notEqual(c.mazo, 'turno', c.nombre); vistas.add(c.num); } }
  assert.ok([...vistas].some(n => n > 150));
});

// ---------------------------------------------------------------- turbo

test('turbo: puras cartas rápidas, con tiempos cortos', async () => {
  for (const o of [{}, { picantes: true }, { modo: 'amigos', nombres: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10'] }]) {
    const j = await partida(db, { tipo: 'turbo', ...o });
    for (const p of j.gente) { const e = await p.estado(); assert.equal(e.mano.length, 6); for (const m of e.mano) assert.equal(de[m.carta].mazo, 'rapida', de[m.carta].nombre); }
  }
  const j = await partida(db, { tipo: 'turbo' }); const [a, b] = j.gente;
  let e = await a.estado();
  assert.equal(e.sala.meta, 20); cerca(minutos(e.sala.termina), 240); cerca(minutos(e.yo.proximaCarta), 5);
  const id = await j.lanzar(a, b, 81); cerca(minutos((await j.jugada(id)).vence_en), 3);
  await j.responder(b, id, 'acepto'); cerca(minutos((await j.jugada(id)).vence_en), 10);
  const antes = (await j.mano(a)).length;
  await b.llamar('cumplir', { p_jugada: id }); cerca(minutos((await j.jugada(id)).vence_en), 3);
  await a.llamar('confirmar', { p_jugada: id, p_ok: true });
  assert.equal((await j.mano(a)).length, antes + 1, 'quien la lanzó roba otra');
});

test('turbo: llega una carta cada 5 minutos, hasta 10', async () => {
  const j = await partida(db, { tipo: 'turbo' }); const [a] = j.gente;
  await atrasar(j, 'robo_desde', '11 minutes'); assert.equal((await a.estado()).mano.length, 8);
  assert.equal((await a.estado()).mano.length, 8);
  await atrasar(j, 'robo_desde', '3 hours'); assert.equal((await a.estado()).mano.length, 10);
});

test('turbo: se acaba cuando alguien llega a 20 puntos', async () => {
  const j = await partida(db, { tipo: 'turbo', ...TRES }); const [a, b] = j.gente;
  await db.sql('update public.mdu_jugadores set puntos=17 where id=$1', [b.jugador]);
  assert.equal((await a.estado()).sala.estado, 'jugando');
  const id = await j.lanzar(a, b, 81); await j.responder(b, id, 'acepto'); await b.llamar('cumplir', { p_jugada: id }); await a.llamar('confirmar', { p_jugada: id, p_ok: true });
  const e = await a.estado();
  assert.equal(e.sala.estado, 'terminada'); assert.equal((await j.puntos()).Ana, 20);
  const r = await a.llamar('revancha', { p_sala: j.sala });
  assert.equal((await a.llamar('estado', { p_sala: r.sala, p_rev: null })).sala.tipo, 'turbo');
  const c = await partida(db); await db.sql('update public.mdu_jugadores set puntos=50 where sala_id=$1', [c.sala]);
  assert.equal((await c.gente[0].estado()).sala.estado, 'jugando', 'los demás modos no tienen meta');
});

// ---------------------------------------------------------------- infinito

test('infinito: no se vence, roba a diario y se acaba cuando alguien lo decide', async () => {
  const j = await partida(db, { tipo: 'infinito' }); const [a, b] = j.gente;
  let e = await a.estado();
  assert.equal(e.sala.termina, null); cerca(minutos(e.yo.proximaCarta), 1440);
  assert.ok(!JSON.stringify(e).includes('infinity'));
  const id = await j.lanzar(a, b, 1); cerca(minutos((await j.jugada(id)).vence_en), 1440);
  await j.responder(b, id, 'acepto'); cerca(minutos((await j.jugada(id)).vence_en), 7 * 1440);
  await db.sql(`update public.mdu_salas set empezada_en=now()-interval '2 years',creada_en=now()-interval '2 years' where id=$1`, [j.sala]);
  await atrasar(j, 'robo_desde', '1 day 1 minute');
  e = await b.estado(); assert.equal(e.sala.estado, 'jugando'); assert.equal(e.mano.length, 7);
  const [fila] = (await b.llamar('mis_salas')).salas; assert.equal(fila.id, j.sala); assert.equal(fila.termina, null); assert.equal(fila.estado, 'jugando');
  const x = await db.persona(); assert.equal((await x.llamar('acabar', { p_sala: j.sala })).code, 'no_estas');
  assert.equal((await b.llamar('acabar', { p_sala: j.sala })).ok, true);
  e = await a.estado(); assert.equal(e.sala.estado, 'terminada'); cerca(minutos(e.sala.termina), 0);
  assert.equal((await a.llamar('acabar', { p_sala: j.sala })).code, 'no_esta_jugando');
  assert.equal((await db.sql('select isfinite(termina_en) f from public.mdu_salas where id=$1', [j.sala]))[0].f, true, 'ya terminada, se limpia a los 30 días');
});

test('infinito: solo se limpia si nadie la abre en 90 días', async () => {
  const j = await partida(db, { tipo: 'infinito' }), k = await partida(db, { tipo: 'infinito' });
  const vive = async s => (await db.sql('select count(*)::int n from public.mdu_salas where id=$1', [s]))[0].n === 1;
  await atrasar(j, 'robo_desde', '91 days'); await atrasar(k, 'robo_desde', '91 days');
  await db.sql(`update public.mdu_jugadores set robo_desde=now()-interval '89 days' where id=$1`, [k.gente[0].jugador]);
  await crear(await db.persona(), 'clasico');
  assert.equal(await vive(j.sala), false); assert.equal(await vive(k.sala), true);
});

test('terminar la partida sirve en todos los modos y respeta lo ya cumplido', async () => {
  for (const tipo of ['clasico', 'turbo']) {
    const j = await partida(db, { tipo }); const [a, b] = j.gente;
    const id = await j.lanzar(a, b, 81), otra = await j.lanzar(b, a, 85);
    await j.responder(b, id, 'acepto'); await b.llamar('cumplir', { p_jugada: id });
    assert.equal((await a.llamar('acabar', { p_sala: j.sala })).ok, true);
    assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 3 }); assert.equal((await j.jugada(otra)).estado, 'terminada');
  }
});

// ---------------------------------------------------------------- calientes

test('calientes: no empieza hasta que los dos aceptan', async () => {
  const a = await db.persona(), b = await db.persona();
  const { sala, codigo } = await crear(a, 'caliente', 'pareja', 'noche');
  await b.llamar('unirse', { p_codigo: codigo, p_nombre: 'Ana' });
  assert.equal((await a.llamar('empezar', { p_sala: sala })).code, 'falta_aceptar');
  await a.llamar('picantes', { p_sala: sala, p_acepto: true });
  assert.equal((await a.llamar('empezar', { p_sala: sala })).code, 'falta_aceptar');
  await b.llamar('picantes', { p_sala: sala, p_acepto: true });
  assert.equal((await a.llamar('empezar', { p_sala: sala })).ok, true);
});

test('calientes: puras cartas calientes y verdes, en cualquier duración', async () => {
  for (const duracion of ['noche', 'semana', 'mes']) {
    const j = await partida(db, { tipo: 'caliente', duracion, picantes: true }); const [a] = j.gente;
    const e = await a.estado(); assert.equal(e.mano.length, 6); assert.equal(e.mano.filter(m => de[m.carta].familia === 'verde').length, 1);
    for (let i = 0; i < 5; i++) {
      for (const c of await manos(j)) { assert.ok(c.picante || c.familia === 'verde', c.nombre); assert.notEqual(c.mazo, 'turno'); if (duracion === 'noche') assert.ok(c.noche, c.nombre); }
      await vaciar(j); await atrasar(j, 'robo_desde', '10 days 1 minute'); await a.estado();
    }
  }
});

test('decir que no a una carta caliente nunca quita puntos', async () => {
  for (const tipo of ['caliente', 'clasico']) {
    const j = await partida(db, { tipo, picantes: true }); const [a, b] = j.gente;
    await db.sql('update public.mdu_jugadores set puntos=5 where sala_id=$1', [j.sala]);
    await j.responder(b, await j.lanzar(a, b, 100), 'no'); assert.equal((await j.puntos()).Ana, 5);
    const y = await j.lanzar(a, b, 99); await j.responder(b, y, 'acepto');
    await db.sql(`update public.mdu_jugadas set vence_en=now()-interval '1 second' where id=$1`, [y]); await a.estado();
    assert.equal((await j.jugada(y)).estado, 'no_cumplida'); assert.equal((await j.puntos()).Ana, 5);
    await j.responder(b, await j.lanzar(a, b, 81), 'no'); assert.equal((await j.puntos()).Ana, 4, 'las demás sí cuestan un punto');
  }
});

// ---------------------------------------------------------------- pregunta o reto

const turno = (j, p, accion) => p.llamar('turno', { p_sala: j.sala, p_accion: accion });
const leToca = async j => { const { sala } = await j.gente[0].estado(); return j.gente.find(p => p.jugador === sala.turno); };
const esperar = (j, cuanto) => db.sql('update public.mdu_salas set turno_desde=turno_desde-$2::interval where id=$1', [j.sala, cuanto]);

test('pregunta o reto: escoger, cumplir y pasar el turno en orden', async () => {
  const j = await partida(db, { tipo: 'verdad', ...TRES });
  const e0 = await j.gente[0].estado(); assert.equal(e0.mano.length, 0); assert.equal(e0.yo.proximaCarta, null); cerca(minutos(e0.sala.termina), 480);
  const primero = j.gente.indexOf(await leToca(j)); assert.ok(primero >= 0);
  const [a, b, c] = [0, 1, 2].map(i => j.gente[(primero + i) % 3]);
  assert.equal((await turno(j, b, 'pregunta')).code, 'no_es_tu_turno');
  assert.equal((await turno(j, a, 'listo')).code, 'falta_escoger');
  assert.equal((await turno(j, a, 'baile')).code, 'datos_invalidos');
  assert.equal((await turno(j, a, 'pregunta')).ok, true);
  assert.equal((await turno(j, a, 'reto')).code, 'ya_escogiste');
  for (const p of j.gente) { const g = (await p.estado()).jugadas[0]; assert.equal(g.estado, 'aceptada'); assert.equal(g.para, a.jugador); assert.equal(de[g.carta].familia, 'pregunta'); assert.notEqual(de[g.carta].modo, 'pareja'); }
  const abierta = (await a.estado()).jugadas[0].id;
  assert.equal((await a.llamar('cumplir', { p_jugada: abierta })).ok, false, 'la carta del turno no se cumple por la otra puerta');
  assert.equal((await turno(j, a, 'listo')).ok, true);
  assert.equal(await leToca(j), b); assert.equal((await turno(j, a, 'listo')).code, 'no_es_tu_turno');
  await turno(j, b, 'reto'); assert.equal(de[(await b.estado()).jugadas[0].carta].familia, 'reto'); await turno(j, b, 'listo');
  assert.equal(await leToca(j), c); await turno(j, c, 'reto'); await turno(j, c, 'paso');
  assert.equal(await leToca(j), a, 'da la vuelta');
  assert.deepEqual(await j.puntos(), Object.fromEntries(j.gente.map(p => [p.nombre, p === a ? 1 : p === b ? 2 : 0])));
  const e = await a.estado(); assert.deepEqual(e.jugadas.map(g => g.estado).sort(), ['cumplida', 'cumplida', 'pasada']);
  assert.equal(e.jugadores.find(x => x.id === b.jugador).cumplidas, 1);
});

test('pregunta o reto: si alguien se distrae, los demás saltan su turno, una sola vez', async () => {
  const j = await partida(db, { tipo: 'verdad', ...TRES });
  const t = await leToca(j), [x, y] = j.gente.filter(p => p !== t);
  cerca(minutos((await x.estado()).sala.saltar), 1);
  assert.equal((await turno(j, x, 'saltar')).code, 'aun_no');
  await esperar(j, '61 seconds');
  const r = await Promise.all([turno(j, x, 'saltar'), turno(j, y, 'saltar')]);
  assert.deepEqual(r.map(z => z.ok).sort(), [false, true]);
  const n = await leToca(j); assert.notEqual(n, t);
  await turno(j, n, 'reto'); const otro = j.gente.find(p => p !== n); cerca(minutos((await otro.estado()).sala.saltar), 3);
  await esperar(j, '61 seconds'); assert.equal((await turno(j, otro, 'saltar')).code, 'aun_no', 'con carta se dan 3 minutos');
  await esperar(j, '121 seconds'); assert.equal((await turno(j, otro, 'saltar')).ok, true);
  assert.equal((await otro.estado()).jugadas[0].estado, 'vencida'); assert.notEqual(await leToca(j), n);
  assert.deepEqual(Object.values(await j.puntos()), [0, 0, 0]);
});

test('pregunta o reto: quien tiene el turno se sale, alguien llega tarde y no se repiten cartas', async () => {
  const j = await partida(db, { tipo: 'verdad', ...TRES });
  const t = await leToca(j), quedan = j.gente.filter(p => p !== t);
  await turno(j, t, 'reto'); assert.equal((await t.llamar('salir', { p_sala: j.sala })).ok, true);
  j.gente = quedan; const s = await leToca(j); assert.ok(s, 'el turno pasa a alguien que sigue'); assert.equal((await s.estado()).jugadas[0].estado, 'cancelada');
  const d = await db.persona(); assert.equal((await d.llamar('unirse', { p_codigo: j.codigo, p_nombre: 'Dani' })).ok, true);
  d.estado = () => d.llamar('estado', { p_sala: j.sala, p_rev: null }); d.jugador = (await d.estado()).yo.id; assert.equal((await d.estado()).mano.length, 0);
  j.gente = [...quedan, d];
  const preguntas = [], turnos = new Set();
  for (let i = 0; i < 46; i++) { const p = await leToca(j); turnos.add(p.jugador); assert.equal((await turno(j, p, 'pregunta')).ok, true); preguntas.push((await p.estado()).jugadas[0].carta); await turno(j, p, 'listo'); }
  assert.equal(new Set(preguntas).size, 46, 'salen las 46 de amigos antes de repetir'); assert.equal(turnos.size, 3);
  assert.equal((await turno(j, await leToca(j), 'pregunta')).ok, true, 'cuando se acaban, vuelven a salir');
  await d.llamar('salir', { p_sala: j.sala }); await quedan[0].llamar('salir', { p_sala: j.sala }); assert.equal((await quedan[1].estado()).sala.estado, 'terminada');
});

test('pregunta o reto: en pareja, las calientes salen solo si los dos aceptan', async () => {
  for (const picantes of [false, true]) {
    const j = await partida(db, { tipo: 'verdad', picantes }); let n = 0;
    for (let i = 0; i < 40; i++) { const p = await leToca(j); await turno(j, p, i % 4 < 2 ? 'pregunta' : 'reto'); const c = de[(await p.estado()).jugadas[0].carta]; assert.equal(c.mazo, 'turno'); assert.notEqual(c.modo, 'amigos'); if (c.picante) n++; await turno(j, p, 'listo'); }
    assert.equal(n > 0, picantes);
  }
  const c = await partida(db); assert.equal((await turno(c, c.gente[0], 'pregunta')).code, 'datos_invalidos', 'solo en ese modo');
  const x = await db.persona(); assert.equal((await turno(c, x, 'pregunta')).code, 'no_estas');
});

test('turbo al azar entre cinco: nunca truena y siempre llega a la meta', async () => {
  const j = await partida(db, { tipo: 'turbo', modo: 'amigos', nombres: ['P1', 'P2', 'P3', 'P4', 'P5'] });
  const azar = l => l[Math.floor(Math.random() * l.length)]; let fin = false;
  for (let i = 0; i < 1500 && !fin; i++) {
    const p = azar(j.gente), e = await p.estado(); assert.equal(e.ok, true);
    if (e.sala.estado === 'terminada') { fin = true; break; }
    const mia = f => e.jugadas.find(f), lanz = mia(g => g.para === p.jugador && g.estado === 'lanzada'), ac = mia(g => g.para === p.jugador && g.estado === 'aceptada'), conf = mia(g => g.de === p.jugador && g.estado === 'por_confirmar');
    const m = e.mano.filter(x => de[x.carta].familia !== 'verde')[0]; let r;
    if (lanz) r = await j.responder(p, lanz.id, 'acepto'); else if (conf) r = await p.llamar('confirmar', { p_jugada: conf.id, p_ok: true }); else if (ac) r = await p.llamar('cumplir', { p_jugada: ac.id });
    else if (m) r = await p.llamar('lanzar', { p_sala: j.sala, p_mano: m.id, p_para: m.soloPara || azar(j.gente.filter(x => x !== p)).jugador, p_nota: '' });
    else await atrasar(j, 'robo_desde', '5 minutes');
    if (r && !r.ok) assert.ok(['ya_tiene_dos'].includes(r.code), r.code);
  }
  assert.ok(fin); assert.ok(Math.max(...Object.values(await j.puntos())) >= 20);
});
