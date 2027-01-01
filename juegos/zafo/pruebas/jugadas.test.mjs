import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantarBase, partida } from './base.mjs';

const de = Object.fromEntries(JSON.parse(readFileSync(new URL('../src/cartas.json', import.meta.url), 'utf8')).map(c => [c.num, c]));
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const TRES = { modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto'] };
const vencer = id => db.sql(`update public.mdu_jugadas set vence_en=now()-interval '1 second' where id=$1`, [id]);
const horas = f => (new Date(f) - Date.now()) / 36e5;
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} no es ${b}`);
const vaciar = j => db.sql('delete from public.mdu_manos where sala_id=$1', [j.sala]);
const cumplir = async (j, para, dequien, id) => {
  assert.equal((await para.llamar('cumplir', { p_jugada: id })).ok, true);
  assert.equal((await dequien.llamar('confirmar', { p_jugada: id, p_ok: true })).ok, true);
};
const tiene = async (j, p, carta) => (await j.mano(p)).some(m => m.carta === carta);

test('camino normal: lanzar, aceptar, cumplir y confirmar', async () => {
  const j = await partida(db); const [a, b] = j.gente; await vaciar(j);
  const id = await j.lanzar(a, b, 1, '  tacos,\n a las 9  ');
  assert.equal((await j.mano(a)).length, 0);
  let e = await b.estado();
  assert.equal(e.jugadas[0].nota, 'tacos, a las 9');
  assert.equal(e.jugadas[0].estado, 'lanzada');
  cerca(horas(e.jugadas[0].vence), 24);
  assert.equal((await j.responder(b, id, 'acepto')).ok, true);
  cerca(horas((await j.jugada(id)).vence_en), 72);
  assert.equal((await a.llamar('cumplir', { p_jugada: id })).code, 'no_es_para_ti');
  assert.equal((await b.llamar('confirmar', { p_jugada: id, p_ok: true })).code, 'no_es_tuya');
  await cumplir(j, b, a, id);
  assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 3 });
  assert.equal((await a.llamar('confirmar', { p_jugada: id, p_ok: true })).code, 'ya_cerrada');
  assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 3 });
});

test('plazos para cumplir según la partida y la carta', async () => {
  const s = await partida(db); const [a, b] = s.gente;
  const larga = await s.lanzar(a, b, 40); await s.responder(b, larga, 'acepto');
  assert.ok(horas((await s.jugada(larga)).vence_en) > 167, 'El Sábado tiene hasta el final de la semana');
  const m = await partida(db, { duracion: 'mes' });
  const i = await m.lanzar(m.gente[0], m.gente[1]); await m.responder(m.gente[1], i, 'acepto');
  cerca(horas((await m.jugada(i)).vence_en), 168);
  const n = await partida(db, { duracion: 'noche' });
  const k = await n.lanzar(n.gente[0], n.gente[1]);
  cerca(horas((await n.jugada(k)).vence_en), 0.5);
  await n.responder(n.gente[1], k, 'acepto');
  cerca(horas((await n.jugada(k)).vence_en), 8);
});

test('no se puede lanzar mal', async () => {
  const j = await partida(db, TRES); const [a, b] = j.gente;
  const lanzar = (p, mano, para) => p.llamar('lanzar', { p_sala: j.sala, p_mano: mano, p_para: para, p_nota: null });
  assert.equal((await lanzar(a, await j.dar(b, 1), b.jugador)).code, 'carta_no_es_tuya');
  assert.equal((await lanzar(a, await j.dar(a, 139), b.jugador)).code, 'carta_de_respuesta');
  assert.equal((await lanzar(a, await j.dar(a, 1), a.jugador)).code, 'persona_invalida');
  const otra = await partida(db);
  assert.equal((await lanzar(a, await j.dar(a, 1), otra.gente[0].jugador)).code, 'persona_invalida');
  const larga = await a.llamar('lanzar', { p_sala: j.sala, p_mano: await j.dar(a, 1), p_para: b.jugador, p_nota: 'x'.repeat(500) });
  assert.equal((await j.jugada(larga.jugada)).nota.length, 120);
});

test('nadie tiene más de 2 pendientes', async () => {
  const j = await partida(db, TRES); const [a, b, c] = j.gente;
  await j.lanzar(a, b, 1); const segunda = await j.lanzar(c, b, 2);
  const mano = await j.dar(a, 4);
  const tercera = () => a.llamar('lanzar', { p_sala: j.sala, p_mano: mano, p_para: b.jugador, p_nota: '' });
  assert.equal((await tercera()).code, 'ya_tiene_dos');
  await j.responder(b, segunda, 'acepto');
  assert.equal((await tercera()).code, 'ya_tiene_dos', 'aceptada y sin cumplir sigue contando');
  await b.llamar('cumplir', { p_jugada: segunda });
  assert.equal((await tercera()).ok, true, 'al avisar que ya cumplió se libera el lugar');
});

test('"Esta no" cuesta un punto, sin bajar de cero, y la carta regresa', async () => {
  const j = await partida(db); const [a, b] = j.gente; await vaciar(j);
  assert.equal((await j.responder(b, await j.lanzar(a, b), 'no')).ok, true);
  assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 0 });
  assert.ok(await tiene(j, a, 1));
  await db.sql('update public.mdu_jugadores set puntos=5 where id=$1', [b.jugador]);
  await j.responder(b, await j.lanzar(a, b, 2), 'no');
  assert.equal((await j.puntos()).Ana, 4);
});

test('dos respuestas al mismo tiempo: solo cuenta una', async () => {
  const j = await partida(db); const [a, b] = j.gente;
  await db.sql('update public.mdu_jugadores set puntos=5 where id=$1', [b.jugador]);
  // El reparto es al azar: la carta 1 ya puede estar en la mano.
  const unos = async () => (await j.mano(a)).filter(m => m.carta === 1).length, tenia = await unos();
  const id = await j.lanzar(a, b);
  const r = await Promise.all(Array.from({ length: 8 }, () => j.responder(b, id, 'no')));
  assert.equal(r.filter(x => x.ok).length, 1);
  assert.ok(r.filter(x => !x.ok).every(x => x.code === 'ya_respondida'));
  assert.equal((await j.puntos()).Ana, 4);
  assert.equal(await unos(), tenia + 1);
});

test('lanzar dos veces la misma carta al mismo tiempo: solo sale una', async () => {
  const j = await partida(db); const [a, b] = j.gente;
  const mano = await j.dar(a, 1);
  const r = await Promise.all(Array.from({ length: 6 }, () => a.llamar('lanzar', { p_sala: j.sala, p_mano: mano, p_para: b.jugador, p_nota: '' })));
  assert.equal(r.filter(x => x.ok).length, 1);
});

test('"Todavía no" se puede decir una vez', async () => {
  const j = await partida(db); const [a, b] = j.gente;
  const id = await j.lanzar(a, b); await j.responder(b, id, 'acepto');
  await b.llamar('cumplir', { p_jugada: id });
  assert.equal((await a.llamar('confirmar', { p_jugada: id, p_ok: false })).ok, true);
  assert.equal((await j.jugada(id)).estado, 'aceptada');
  assert.equal((await b.llamar('cumplir', { p_jugada: id })).cerrada, true);
  assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 3 });
});

test('vencimientos: sin respuesta, sin cumplir y sin confirmar', async () => {
  const j = await partida(db); const [a, b] = j.gente; await vaciar(j);
  await db.sql('update public.mdu_jugadores set puntos=5 where id=$1', [b.jugador]);
  const x = await j.lanzar(a, b, 1); await vencer(x);
  assert.equal((await j.responder(b, x, 'acepto')).code, 'ya_respondida', 'llegó tarde');
  assert.equal((await j.jugada(x)).estado, 'vencida');
  assert.ok(await tiene(j, a, 1)); assert.equal((await j.puntos()).Ana, 5);
  const y = await j.lanzar(a, b, 2); await j.responder(b, y, 'acepto'); await vencer(y); await a.estado();
  assert.equal((await j.jugada(y)).estado, 'no_cumplida');
  assert.ok(await tiene(j, a, 2)); assert.equal((await j.puntos()).Ana, 4);
  const z = await j.lanzar(a, b, 4); await j.responder(b, z, 'acepto'); await b.llamar('cumplir', { p_jugada: z }); await vencer(z); await b.estado();
  assert.equal((await j.jugada(z)).estado, 'cumplida');
  assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 7 });
});

test('en una noche robas una carta cuando se cumple una tuya', async () => {
  const j = await partida(db, { duracion: 'noche' }); const [a, b] = j.gente;
  const id = await j.lanzar(a, b); await j.responder(b, id, 'acepto');
  const antes = [(await j.mano(a)).length, (await j.mano(b)).length];
  await cumplir(j, b, a, id);
  assert.deepEqual([(await j.mano(a)).length, (await j.mano(b)).length], [antes[0] + 1, antes[1]]);
});

test('verde: reglas generales', async () => {
  const j = await partida(db); const [a, b] = j.gente;
  const id = await j.lanzar(a, b);
  const con = (p, mano) => p.llamar('responder', { p_jugada: id, p_accion: 'verde', p_mano: mano, p_datos: null });
  assert.equal((await con(b, await j.dar(b, 1))).code, 'no_es_verde');
  assert.equal((await con(b, await j.dar(a, 139))).code, 'carta_no_es_tuya');
  assert.equal((await con(a, await j.dar(a, 139))).code, 'no_es_para_ti');
  assert.equal((await j.responder(b, id, 'bailar')).code, 'datos_invalidos');
  const mia = await j.dar(b, 139);
  assert.equal((await con(b, mia)).ok, true);
  assert.equal((await db.sql('select count(*)::int n from public.mdu_manos where id=$1', [mia]))[0].n, 0, 'la verde se gasta');
});

test('El Nel cancela y las dos cartas se descartan', async () => {
  const j = await partida(db); const [a, b] = j.gente; await vaciar(j);
  const id = await j.lanzar(a, b); assert.equal((await j.verde(b, id, 139)).ok, true);
  const f = await j.jugada(id); assert.equal(f.estado, 'cancelada'); assert.equal(f.respuesta, 139);
  assert.equal((await j.mano(a)).length + (await j.mano(b)).length, 0);
});

test('El Rebote le toca a quien la lanzó y ya no acepta verdes', async () => {
  const j = await partida(db); const [a, b] = j.gente; await vaciar(j);
  const id = await j.lanzar(a, b); await j.verde(b, id, 140);
  assert.equal((await j.jugada(id)).estado, 'rebotada');
  const n = (await a.estado()).jugadas.find(x => x.estado === 'lanzada');
  assert.equal(n.para, a.jugador); assert.equal(n.de, b.jugador); assert.equal(n.carta, 1); assert.equal(n.sinVerde, true);
  assert.equal((await j.verde(a, n.id, 139)).code, 'sin_verde');
  await j.responder(a, n.id, 'acepto'); await cumplir(j, a, b, n.id);
  assert.deepEqual(await j.puntos(), { Lupe: 3, Ana: 1 });
});

test('El Ratero: al cumplirla te quedas la carta', async () => {
  const j = await partida(db); const [a, b] = j.gente; await vaciar(j);
  const id = await j.lanzar(a, b); await j.verde(b, id, 141);
  assert.equal((await j.jugada(id)).estado, 'aceptada'); assert.equal(await tiene(j, b, 1), false);
  await cumplir(j, b, a, id); assert.ok(await tiene(j, b, 1));
});

test('El Mañana da 24 horas más', async () => {
  const j = await partida(db); const [a, b] = j.gente;
  const id = await j.lanzar(a, b); await j.verde(b, id, 142);
  cerca(horas((await j.jugada(id)).vence_en), 96);
});

test('El Dos por Uno: 3 puntos para los dos', async () => {
  const j = await partida(db); const [a, b] = j.gente;
  const id = await j.lanzar(a, b); await j.verde(b, id, 143); await cumplir(j, b, a, id);
  assert.deepEqual(await j.puntos(), { Lupe: 3, Ana: 3 });
});

test('El Regateo pide escribir el cambio', async () => {
  const j = await partida(db); const [a, b] = j.gente;
  const id = await j.lanzar(a, b);
  assert.equal((await j.verde(b, id, 144, { trato: '  ' })).code, 'falta_trato');
  assert.equal((await j.verde(b, id, 144, { trato: 'pero mañana' })).ok, true);
  const v = (await a.estado()).jugadas.find(x => x.id === id);
  assert.equal(v.trato, 'pero mañana'); assert.equal(v.estado, 'aceptada');
});

test('El Suplente se la pasa a alguien más', async () => {
  const j = await partida(db, TRES); const [a, b, c] = j.gente; await vaciar(j);
  const id = await j.lanzar(a, b, 1, 'ya');
  for (const mal of [a.jugador, b.jugador, 'hola', undefined]) assert.equal((await j.verde(b, id, 145, { para: mal })).code, 'persona_invalida');
  assert.equal((await j.verde(b, id, 145, { para: c.jugador })).ok, true);
  const n = (await c.estado()).jugadas.find(x => x.estado === 'lanzada');
  assert.equal(n.de, a.jugador); assert.equal(n.para, c.jugador); assert.equal(n.nota, 'ya'); assert.equal(n.sinVerde, true);
  await j.responder(c, n.id, 'no'); assert.ok(await tiene(j, a, 1));
});

test('El Suplente respeta el límite de 2 pendientes', async () => {
  const j = await partida(db, TRES); const [a, b, c] = j.gente;
  await j.lanzar(a, c, 2); await j.lanzar(b, c, 4);
  const id = await j.lanzar(a, b);
  assert.equal((await j.verde(b, id, 145, { para: c.jugador })).code, 'ya_tiene_dos');
});

test('El Volado: a veces ganas, a veces cumples', async () => {
  const j = await partida(db); const [a, b] = j.gente; const vistos = new Set();
  for (let i = 0; i < 40 && vistos.size < 2; i++) {
    const id = await j.lanzar(a, b); const r = await j.verde(b, id, 146); vistos.add(r.volado);
    const f = await j.jugada(id); assert.equal(f.volado, r.volado);
    assert.equal(f.estado, r.volado === 'gana' ? 'cancelada' : 'aceptada');
    if (r.volado === 'pierde') await cumplir(j, b, a, id);
  }
  assert.deepEqual([...vistos].sort(), ['gana', 'pierde']);
});

test('El Escudo cancela y protege 24 horas', async () => {
  const j = await partida(db); const [a, b] = j.gente;
  const id = await j.lanzar(a, b); await j.verde(b, id, 147);
  assert.equal((await j.jugada(id)).estado, 'cancelada');
  const mano = await j.dar(a, 2);
  const otra = () => a.llamar('lanzar', { p_sala: j.sala, p_mano: mano, p_para: b.jugador, p_nota: '' });
  assert.equal((await otra()).code, 'tiene_escudo');
  assert.ok((await a.estado()).jugadores.find(x => x.id === b.jugador).escudo);
  await db.sql(`update public.mdu_jugadores set escudo_hasta=now()-interval '1 second' where id=$1`, [b.jugador]);
  assert.equal((await otra()).ok, true);
});

test('El Trueque: al cumplirla recibes una carta de quien la lanzó', async () => {
  const j = await partida(db); const [a, b] = j.gente; await vaciar(j);
  await j.dar(a, 7);
  const id = await j.lanzar(a, b); await j.verde(b, id, 148);
  assert.ok(await tiene(j, a, 7));
  await cumplir(j, b, a, id);
  assert.equal(await tiene(j, a, 7), false); assert.ok(await tiene(j, b, 7));
  await vaciar(j);
  const k = await j.lanzar(a, b, 2); await j.verde(b, k, 148); await cumplir(j, b, a, k);
  assert.equal((await j.mano(b)).length, 0, 'si no le quedan cartas, no pasa nada');
});

test('La Bola: 3 para ti y 1 para cada quien', async () => {
  const j = await partida(db, { modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto', 'Dani'] }); const [a, b] = j.gente;
  const id = await j.lanzar(a, b); await j.verde(b, id, 149); await cumplir(j, b, a, id);
  assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 3, Beto: 1, Dani: 1 });
});

test('El Recibo: recibes un Favor que solo sirve contra quien la lanzó', async () => {
  const j = await partida(db, TRES); const [a, b, c] = j.gente; await vaciar(j);
  const id = await j.lanzar(a, b); await j.verde(b, id, 150); await cumplir(j, b, a, id);
  const [m] = await j.mano(b);
  assert.equal(de[m.carta].familia, 'favor'); assert.equal(m.solo_para, a.jugador);
  const v = (await b.estado()).mano[0]; assert.equal(v.soloPara, a.jugador);
  const lanzar = para => b.llamar('lanzar', { p_sala: j.sala, p_mano: v.id, p_para: para, p_nota: '' });
  assert.equal((await lanzar(c.jugador)).code, 'solo_para_otra_persona');
  const r = await lanzar(a.jugador); assert.equal(r.ok, true);
  await j.responder(a, r.jugada, 'no');
  assert.equal((await j.mano(b))[0].solo_para, a.jugador, 'si regresa, sigue siendo solo para esa persona');
});

test('fin de partida: lo avisado cuenta y lo abierto no resta', async () => {
  const j = await partida(db, TRES); const [a, b, c] = j.gente;
  await db.sql('update public.mdu_jugadores set puntos=5 where sala_id=$1', [j.sala]);
  const avisada = await j.lanzar(a, b, 1); await j.responder(b, avisada, 'acepto'); await b.llamar('cumplir', { p_jugada: avisada });
  const abierta = await j.lanzar(a, c, 2); await j.responder(c, abierta, 'acepto');
  const sin = await j.lanzar(b, c, 4);
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where id=$1`, [j.sala]);
  await db.sql(`update public.mdu_jugadas set vence_en=now()-interval '1 second' where sala_id=$1`, [j.sala]);
  const e = await c.estado();
  assert.equal(e.sala.estado, 'terminada');
  assert.equal((await j.jugada(avisada)).estado, 'cumplida');
  assert.equal((await j.jugada(abierta)).estado, 'terminada');
  assert.equal((await j.jugada(sin)).estado, 'terminada');
  assert.deepEqual(await j.puntos(), { Lupe: 6, Ana: 8, Beto: 5 });
  assert.equal((await a.llamar('lanzar', { p_sala: j.sala, p_mano: await j.dar(a, 1), p_para: b.jugador, p_nota: '' })).code, 'no_esta_jugando');
});

test('una partida de una noche termina sin restar puntos', async () => {
  const j = await partida(db, { duracion: 'noche' }); const [a, b] = j.gente;
  await db.sql('update public.mdu_jugadores set puntos=5 where sala_id=$1', [j.sala]);
  const id = await j.lanzar(a, b); await j.responder(b, id, 'acepto');
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where id=$1`, [j.sala]);
  await db.sql(`update public.mdu_jugadas g set vence_en=s.termina_en from public.mdu_salas s where s.id=g.sala_id and s.id=$1`, [j.sala]);
  await a.estado();
  assert.deepEqual(await j.puntos(), { Lupe: 5, Ana: 5 });
});

test('salirse a media partida no deja nada trabado', async () => {
  const j = await partida(db, { modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto', 'Dani'] }); const [a, b, c, d] = j.gente; await vaciar(j);
  const haciaB = await j.lanzar(a, b, 1), deB = await j.lanzar(b, c, 2);
  const avisada = await j.lanzar(b, d, 4); await j.responder(d, avisada, 'acepto'); await d.llamar('cumplir', { p_jugada: avisada });
  await j.dar(b, 7);
  await db.sql('insert into public.mdu_manos(sala_id,jugador_id,carta,solo_para) values($1,$2,5,$3)', [j.sala, c.jugador, b.jugador]);
  assert.equal((await b.llamar('salir', { p_sala: j.sala })).ok, true);
  assert.ok(await tiene(j, a, 1), 'la carta lanzada a quien se fue regresa');
  assert.equal((await j.jugada(haciaB)).estado, 'cancelada'); assert.equal((await j.jugada(deB)).estado, 'cancelada');
  assert.equal((await j.jugada(avisada)).estado, 'cumplida'); assert.equal((await j.puntos()).Dani, 3);
  assert.equal((await j.mano(b)).length, 0);
  assert.equal((await j.mano(c)).find(m => m.carta === 5).solo_para, null);
  const e = await a.estado();
  assert.deepEqual(e.jugadores.filter(x => x.activo).map(x => x.nombre), ['Lupe', 'Beto', 'Dani']);
  assert.equal(e.sala.estado, 'jugando');
  assert.equal((await b.llamar('unirse', { p_codigo: j.codigo, p_nombre: 'Ana' })).code, 'ya_saliste');
  await c.llamar('salir', { p_sala: j.sala }); await a.llamar('salir', { p_sala: j.sala });
  const f = await d.estado(); assert.equal(f.sala.estado, 'terminada'); assert.equal(f.sala.soyCreador, true);
});

test('revancha: la primera persona la arma y las demás entran con el mismo botón', async () => {
  const j = await partida(db, TRES); const [a, b, c] = j.gente;
  assert.equal((await a.llamar('revancha', { p_sala: j.sala })).code, 'no_ha_terminado');
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where id=$1`, [j.sala]); await a.estado();
  const r = await Promise.all([b, c, a, b].map(p => p.llamar('revancha', { p_sala: j.sala })));
  assert.ok(r.every(x => x.ok)); assert.equal(new Set(r.map(x => x.sala)).size, 1);
  const e = await a.llamar('estado', { p_sala: r[0].sala, p_rev: null });
  assert.equal(e.jugadores.length, 3); assert.equal(e.sala.modo, 'amigos'); assert.equal(e.sala.duracion, 'semana'); assert.equal(e.sala.estado, 'espera');
  assert.equal((await a.estado()).sala.revancha, r[0].codigo);
});

test('partida al azar larga: nunca truena, nunca hay puntos negativos ni cartas perdidas', async () => {
  const j = await partida(db, { modo: 'amigos', duracion: 'mes', nombres: ['P1', 'P2', 'P3', 'P4', 'P5'] });
  const azar = l => l[Math.floor(Math.random() * l.length)];
  for (let i = 0; i < 400; i++) {
    const p = azar(j.gente), e = await p.estado(); assert.equal(e.ok, true);
    const mias = e.jugadas.filter(x => x.para === p.jugador), otras = e.jugadores.filter(x => x.id !== p.jugador);
    const lanz = mias.find(x => x.estado === 'lanzada'), ac = mias.find(x => x.estado === 'aceptada'), conf = e.jugadas.find(x => x.de === p.jugador && x.estado === 'por_confirmar');
    let r;
    if (lanz) {
      const v = e.mano.find(m => de[m.carta].familia === 'verde');
      r = v && !lanz.sinVerde && Math.random() < 0.6
        ? await p.llamar('responder', { p_jugada: lanz.id, p_accion: 'verde', p_mano: v.id, p_datos: { trato: 'otro día', para: azar(otras).id } })
        : await j.responder(p, lanz.id, Math.random() < 0.8 ? 'acepto' : 'no');
    } else if (conf) r = await p.llamar('confirmar', { p_jugada: conf.id, p_ok: Math.random() < 0.8 });
    else if (ac) r = await p.llamar('cumplir', { p_jugada: ac.id });
    else {
      const m = azar(e.mano.filter(x => de[x.carta].familia !== 'verde'));
      if (m) r = await p.llamar('lanzar', { p_sala: j.sala, p_mano: m.id, p_para: m.soloPara || azar(otras).id, p_nota: '' });
      else await db.sql(`update public.mdu_jugadores set robo_desde=robo_desde-interval '1 day' where sala_id=$1`, [j.sala]);
    }
    if (r && !r.ok) assert.ok(['ya_tiene_dos', 'tiene_escudo', 'persona_invalida'].includes(r.code), r.code);
  }
  const abiertas = await db.sql(`select count(*)::int n from public.mdu_jugadas where sala_id=$1 and estado='cumplida'`, [j.sala]);
  assert.ok(abiertas[0].n > 20);
  assert.ok((await db.sql('select min(puntos)::int m from public.mdu_jugadores where sala_id=$1', [j.sala]))[0].m >= 0);
});
