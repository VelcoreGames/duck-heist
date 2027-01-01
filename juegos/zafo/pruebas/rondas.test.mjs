// El Impostor, ¿Quién es más probable?, Yo nunca, ¿Me conoces? y La mejor respuesta, y cambiar de juego en la misma sala.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantarBase, partida } from './base.mjs';

const MAZOS = JSON.parse(readFileSync(new URL('../src/mazos.json', import.meta.url), 'utf8'));
const de = Object.fromEntries(MAZOS.map(c => [c.num, c]));
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const TRES = ['Lupe', 'Ana', 'Beto'], CUATRO = [...TRES, 'Caro'];
/** Partida con atajos: `r()` es la ronda real de la base y `hacer` llama con la ronda y la fase que se están viendo. */
async function jugar(tipo, { nombres = CUATRO, modo = 'amigos', ...o } = {}) {
  const j = await partida(db, { tipo, nombres, modo, ...o });
  j.r = async () => (await db.sql('select * from public.mdu_rondas where sala_id=$1 order by num desc limit 1', [j.sala]))[0];
  j.ve = async p => (await p.estado()).ronda;
  j.hacer = async (p, accion, valor = null, visto) => { const r = visto ?? await j.r(); return p.llamar('ronda', { p_sala: j.sala, p_ronda: r.num, p_fase: r.fase, p_accion: accion, p_valor: valor }); };
  j.ok = async (...a) => assert.deepEqual(await j.hacer(...a), { ok: true });
  j.todos = async (...valores) => { for (const [i, v] of valores.entries()) await j.ok(j.gente[i], 'responder', v); };
  j.siguiente = () => j.ok(j.gente[0], 'siguiente');
  j.pasa = cuanto => db.sql(`update public.mdu_rondas set desde=desde-$2::interval where sala_id=$1`, [j.sala, cuanto]);
  j.quien = async () => { const r = await j.r(); return j.gente.find(p => p.jugador === r.quien); };
  return j;
}
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const crear = (p, tipo, modo = 'amigos', nombre = 'Lupe') => p.llamar('crear_sala', { p_nombre: nombre, p_modo: modo, p_duracion: 'noche', p_tipo: tipo });

test('cuántos se necesitan: tres para los de votar, dos para Yo nunca y ¿Me conoces?', async () => {
  for (const [tipo, minimo] of [['impostor', 3], ['probable', 3], ['frase', 3], ['nunca', 2], ['conoces', 2]]) {
    const a = await db.persona();
    if (minimo === 3) await codigo(crear(a, tipo, 'pareja'), 'solo_amigos'); else { const x = await crear(a, tipo, 'pareja'); assert.equal(x.ok, true); await a.llamar('borrar', { p_sala: x.sala }); }
    const r = await crear(a, tipo);
    for (let i = 1; i < minimo; i++) {
      await codigo(a.llamar('empezar', { p_sala: r.sala }), 'faltan_jugadores');
      await (await db.persona()).llamar('unirse', { p_codigo: r.codigo, p_nombre: `Otro ${i}` });
    }
    assert.equal((await a.llamar('empezar', { p_sala: r.sala })).ok, true, tipo);
    const e = await a.estado?.() ?? await a.llamar('estado', { p_sala: r.sala, p_rev: null });
    assert.equal(e.sala.duracion, 'noche'); assert.equal(e.mano.length, 0); assert.equal(e.ronda.juego, tipo); assert.equal(e.ronda.va, 1);
  }
});

test('yo nunca: se contesta en secreto, se revela a la vez y suma quien sí', async () => {
  const j = await jugar('nunca', { nombres: TRES }); const [a, b, c] = j.gente;
  await j.ok(a, 'responder', 'si');
  let v = await j.ve(b);
  assert.equal(v.fase, 'responder'); assert.deepEqual(v.respuestas, []); assert.equal(v.mia, null); assert.deepEqual(new Set(v.faltan), new Set([b.jugador, c.jugador]));
  assert.ok(!JSON.stringify(v).includes('"si"'), 'nadie ve lo que contestó otra persona');
  assert.equal((await j.ve(a)).mia, 'si');
  await j.ok(a, 'responder', 'no'); await j.ok(a, 'responder', 'si'); // se puede cambiar mientras falte alguien
  await codigo(j.hacer(b, 'responder', 'quizá'), 'datos_invalidos'); await codigo(j.hacer(b, 'responder', null), 'datos_invalidos'); await codigo(j.hacer(b, 'siguiente'), 'datos_invalidos');
  const visto = await j.r();
  await j.ok(b, 'responder', 'no'); await j.ok(c, 'responder', 'si');
  v = await j.ve(b); assert.equal(v.fase, 'resultado'); assert.equal(v.respuestas.length, 3); assert.deepEqual(v.puntos, { [a.jugador]: 1, [c.jugador]: 1 });
  assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 0, Beto: 1 });
  await codigo(j.hacer(b, 'responder', 'si', visto), 'ronda_cerrada');
  // Dos tocan "siguiente" a la vez: solo avanza una.
  const r = await j.r(); await Promise.all([j.hacer(a, 'siguiente', null, r), j.hacer(b, 'siguiente', null, r)]);
  assert.equal((await j.r()).va, 2);
});

test('más probable: suma quien coincide con la mayoría, y sin mayoría no suma nadie', async () => {
  const j = await jugar('probable'); const [a, b, c, d] = j.gente, id = p => p.jugador;
  await codigo(j.hacer(a, 'responder', 'si'), 'datos_invalidos'); await codigo(j.hacer(a, 'responder', (await db.persona()).id), 'datos_invalidos');
  await j.todos(id(b), id(b), id(b), id(a)); assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 1, Beto: 1, Caro: 0 });
  await j.siguiente(); await j.todos(id(a), id(b), id(c), id(d)); assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 1, Beto: 1, Caro: 0 });
  await j.siguiente(); await j.todos(id(a), id(a), id(d), id(d)); assert.deepEqual(await j.puntos(), { Lupe: 2, Ana: 2, Beto: 2, Caro: 1 }, 'con empate ganan los dos lados');
});

test('¿me conoces?: rota la persona, suma quien le atina y la partida es pareja', async () => {
  const j = await jugar('conoces', { modo: 'pareja', nombres: ['Lupe', 'Ana'] }); const [a, b] = j.gente;
  assert.equal((await j.r()).de, 10); assert.equal(await j.quien(), a);
  await codigo(j.hacer(a, 'responder', '4'), 'datos_invalidos');
  await j.ok(a, 'responder', '2'); assert.ok(!JSON.stringify((await j.ve(b)).respuestas).includes('2')); await j.ok(b, 'responder', '2');
  assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 1 });
  await j.siguiente(); assert.equal(await j.quien(), b); await j.todos('1', '0'); assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 1 });
  await j.siguiente(); assert.equal(await j.quien(), a);
  const t = await jugar('conoces', { nombres: TRES }); assert.equal((await t.r()).de, 12);
  const orden = []; for (let i = 0; i < 6; i++) { orden.push((await t.quien()).nombre); await t.todos('0', '0', '0'); await t.siguiente(); }
  assert.deepEqual(orden, [...TRES, ...TRES]);
});

test('impostor: nadie se entera antes de tiempo, y al impostor nunca le llega la palabra', async () => {
  const j = await jugar('impostor'); const imp = await j.quien(), otros = j.gente.filter(p => p !== imp), r = await j.r();
  assert.equal(r.fase, 'ver'); assert.equal(r.de, 5); assert.equal(de[r.carta].mazo, 'palabra'); assert.ok(r.van.includes(r.empieza));
  for (const p of otros) { const v = await j.ve(p); assert.equal(v.carta, r.carta); assert.equal(v.soyImpostor, false); assert.equal(v.quien, null); assert.equal(v.grupo, de[r.carta].grupo); }
  const secreto = await j.ve(imp); assert.equal(secreto.carta, null); assert.equal(secreto.soyImpostor, true); assert.equal(secreto.grupo, de[r.carta].grupo);
  assert.ok(!JSON.stringify(await imp.estado()).includes(`:${r.carta},`)); assert.ok(!JSON.stringify(await imp.estado()).includes(de[r.carta].nombre));
  await codigo(j.hacer(otros[0], 'responder', imp.jugador), 'datos_invalidos');
  await j.ok(otros[0], 'votar'); assert.equal((await j.r()).fase, 'votar');
  await codigo(j.hacer(otros[0], 'responder', otros[0].jugador), 'datos_invalidos');
  for (const p of otros) await j.ok(p, 'responder', imp.jugador);
  assert.equal((await j.ve(otros[0])).quien, null); await j.ok(imp, 'responder', otros[0].jugador);
  // Lo atraparon: tiene una oportunidad.
  const v = await j.ve(imp); assert.equal(v.fase, 'adivinar'); assert.equal(v.quien, imp.jugador); assert.equal(v.carta, null); assert.deepEqual(v.faltan, [imp.jugador]); assert.equal(v.respuestas.length, 4);
  assert.deepEqual(Object.values(await j.puntos()), [0, 0, 0, 0], 'los puntos salen al final');
  const grupo = MAZOS.filter(c => c.grupo === de[r.carta].grupo && c.num !== r.carta);
  await codigo(j.hacer(otros[0], 'responder', String(r.carta)), 'datos_invalidos'); await codigo(j.hacer(imp, 'responder', '401'), 'datos_invalidos');
  await codigo(j.hacer(imp, 'responder', String(MAZOS.find(c => c.mazo === 'palabra' && c.grupo !== de[r.carta].grupo).num)), 'datos_invalidos');
  await j.ok(imp, 'responder', String(grupo[0].num));
  const p = await j.puntos(); assert.equal(p[imp.nombre], 0); for (const o of otros) assert.equal(p[o.nombre], 2);
  assert.equal((await j.ve(imp)).carta, r.carta, 'al final todos ven la palabra');
});

test('impostor: si adivina gana 2, y si se escapa o hay empate gana 3', async () => {
  const j = await jugar('impostor'); let imp = await j.quien(), otros = j.gente.filter(p => p !== imp);
  await j.ok(imp, 'votar'); for (const p of otros) await j.ok(p, 'responder', imp.jugador); await j.ok(imp, 'responder', otros[1].jugador);
  await j.ok(imp, 'responder', String((await j.r()).carta));
  let p = await j.puntos(); assert.equal(p[imp.nombre], 2); for (const o of otros) assert.equal(p[o.nombre], 1);
  await db.sql('update public.mdu_jugadores set puntos=0 where sala_id=$1', [j.sala]); await j.siguiente();
  imp = await j.quien(); otros = j.gente.filter(x => x !== imp); await j.ok(imp, 'votar');
  await j.ok(otros[0], 'responder', imp.jugador); await j.ok(otros[1], 'responder', imp.jugador); await j.ok(otros[2], 'responder', otros[0].jugador); await j.ok(imp, 'responder', otros[0].jugador);
  p = await j.puntos(); assert.equal((await j.r()).fase, 'resultado'); assert.equal(p[imp.nombre], 3); assert.equal(p[otros[0].nombre], 1); assert.equal(p[otros[2].nombre], 0);
});

test('la mejor respuesta: mano de 5 sin repetir, votos secretos y un punto por voto', async () => {
  const j = await jugar('frase', { nombres: TRES }); const [a, b, c] = j.gente;
  const manos = []; for (const p of j.gente) { const v = await j.ve(p); assert.equal(v.mano.length, 5); assert.ok(v.mano.every(n => de[n].mazo === 'remate')); manos.push(v.mano); }
  assert.equal(new Set(manos.flat()).size, 15);
  await codigo(j.hacer(a, 'responder', String(manos[1][0])), 'carta_no_es_tuya'); await codigo(j.hacer(a, 'responder', null), 'carta_no_es_tuya');
  await j.ok(a, 'responder', String(manos[0][0])); await codigo(j.hacer(a, 'responder', String(manos[0][1])), 'ya_jugaste');
  assert.equal((await j.ve(b)).opciones, null); assert.equal((await j.ve(a)).jugue, manos[0][0]);
  await j.ok(b, 'responder', String(manos[1][0])); await j.ok(c, 'responder', String(manos[2][0]));
  const v = await j.ve(a); assert.equal(v.fase, 'elegir'); assert.deepEqual(new Set(v.opciones), new Set(manos.map(m => m[0]))); assert.deepEqual(v.respuestas, [], 'sin decir de quién es cada una');
  await codigo(j.hacer(a, 'responder', String(manos[0][0])), 'datos_invalidos'); await codigo(j.hacer(a, 'responder', String(manos[0][1])), 'datos_invalidos');
  await j.ok(a, 'responder', String(manos[1][0])); await j.ok(b, 'responder', String(manos[2][0])); await j.ok(c, 'responder', String(manos[1][0]));
  assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 2, Beto: 1 });
  await j.siguiente(); const nueva = (await j.ve(a)).mano; assert.equal(nueva.length, 5); assert.ok(!nueva.includes(manos[0][0])); assert.deepEqual(manos[0].slice(1).filter(n => !nueva.includes(n)), []);
});

test('diez personas juegan las ocho cartas de La mejor respuesta sin quedarse sin mano', async () => {
  const j = await jugar('frase', { nombres: Array.from({ length: 10 }, (_, i) => `Persona ${i}`) });
  for (let ronda = 1; ronda <= 8; ronda++) {
    for (const p of j.gente) { const m = (await j.ve(p)).mano; assert.equal(m.length, 5); await j.ok(p, 'responder', String(m[0])); }
    for (const p of j.gente) { const v = await j.ve(p); await j.ok(p, 'responder', String(v.opciones.find(n => n !== v.jugue))); }
    await j.siguiente();
  }
  const e = await j.gente[0].estado(); assert.equal(e.sala.estado, 'terminada'); assert.equal(e.ronda, null); assert.equal(e.jugadores.reduce((s, x) => s + x.puntos, 0), 80);
});

test('quien se distrae no detiene a los demás, y regresa solo', async () => {
  const j = await jugar('nunca', { nombres: CUATRO }); const [a, b, c, d] = j.gente;
  await j.todos('si', 'no', 'si');
  await codigo(j.hacer(a, 'seguir'), 'aun_no'); await j.pasa('44 seconds'); await codigo(j.hacer(a, 'seguir'), 'aun_no'); await j.pasa('2 seconds');
  const r = await j.r(); await Promise.all([j.hacer(a, 'seguir', null, r), j.hacer(b, 'seguir', null, r)]);
  assert.equal((await j.r()).fase, 'resultado'); assert.equal((await j.r()).num, 1);
  await j.siguiente(); assert.equal((await j.r()).van.length, 3, 'a la siguiente ya no se le espera'); assert.ok(!(await j.r()).van.includes(d.jugador));
  const v = await j.ve(d); assert.equal(v.voy, false); await codigo(j.hacer(d, 'responder', 'si'), 'entras_luego');
  await j.todos('no', 'no', 'no'); await j.siguiente(); assert.equal((await j.r()).van.length, 4, 'su celular volvió a preguntar'); void c;
});

test('si falta la persona de la carta o nadie contesta, sale otra y no se gasta el turno', async () => {
  const j = await jugar('conoces', { nombres: TRES }); const [a, b, c] = j.gente;
  await j.ok(b, 'responder', '0'); await j.ok(c, 'responder', '1'); await j.pasa('1 minute'); await j.ok(b, 'seguir');
  let r = await j.r(); assert.equal(r.num, 2); assert.equal(r.va, 1); assert.equal(r.quien, b.jugador); assert.equal(r.fase, 'responder'); assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 0, Beto: 0 });
  await j.pasa('1 minute'); await j.ok(c, 'seguir'); r = await j.r(); assert.equal(r.num, 3); assert.equal(r.va, 1); void a;
  const f = await jugar('frase', { nombres: TRES }); const m = (await j.ve.call(null, f.gente[0])).mano; void m;
  const mia = (await f.ve(f.gente[0])).mano; await f.ok(f.gente[0], 'responder', String(mia[0])); await f.pasa('2 minutes'); await f.ok(f.gente[0], 'seguir');
  assert.equal((await f.r()).fase, 'responder'); assert.deepEqual((await f.ve(f.gente[0])).mano, mia, 'la carta que jugó regresa a su mano');
});

test('salirse a media ronda: si falta gente se acaba, y si no, sigue', async () => {
  const j = await jugar('impostor'); let imp = await j.quien();
  await imp.llamar('salir', { p_sala: j.sala }); const r = await j.r();
  assert.equal(r.num, 2); assert.equal(r.va, 1); assert.equal(r.van.length, 3); assert.ok(!r.van.includes(imp.jugador));
  const quedan = j.gente.filter(p => p !== imp); await quedan[0].llamar('salir', { p_sala: j.sala });
  assert.equal((await quedan[1].estado()).sala.estado, 'terminada');

  const k = await jugar('impostor'); imp = await k.quien(); const otros = k.gente.filter(p => p !== imp); await k.ok(imp, 'votar');
  for (const p of otros) await k.ok(p, 'responder', imp.jugador); await k.ok(imp, 'responder', otros[0].jugador); assert.equal((await k.r()).fase, 'adivinar');
  await imp.llamar('salir', { p_sala: k.sala }); assert.equal((await k.r()).fase, 'resultado'); for (const p of otros) assert.equal((await k.puntos())[p.nombre], 2);

  const n = await jugar('nunca', { nombres: TRES }); await n.ok(n.gente[0], 'responder', 'si'); await n.ok(n.gente[1], 'responder', 'si'); await n.gente[2].llamar('salir', { p_sala: n.sala });
  assert.equal((await n.r()).fase, 'resultado', 'solo faltaba quien se salió');
});

test('quien llega tarde ve la carta y entra a la siguiente', async () => {
  const j = await jugar('impostor', { nombres: TRES }); const p = await db.persona();
  await p.llamar('unirse', { p_codigo: j.codigo, p_nombre: 'Dani' }); const e = await p.llamar('estado', { p_sala: j.sala, p_rev: null });
  assert.equal(e.ronda.voy, false); assert.equal(e.ronda.carta, null); assert.equal(e.ronda.grupo, null); assert.equal(e.mano.length, 0);
  const imp = await j.quien(), otro = j.gente.find(x => x !== imp); await j.ok(imp, 'votar'); await codigo(j.hacer(p, 'responder', imp.jugador), 'entras_luego'); await codigo(j.hacer(otro, 'responder', e.yo.id), 'datos_invalidos');
  for (const x of j.gente) await j.ok(x, 'responder', (x === imp ? otro : imp).jugador); await j.ok(imp, 'responder', String((await j.r()).carta)); await j.siguiente();
  assert.equal((await j.r()).van.length, 4);
});

test('las cartas no se repiten entre partidas de la misma gente', async () => {
  const j = await jugar('probable', { nombres: TRES }); const vistas = [];
  const partidaCompleta = async () => { for (let i = 0; i < 12; i++) { vistas.push((await j.r()).carta); await j.todos(...j.gente.map(p => p.jugador)); await j.siguiente(); } };
  await partidaCompleta(); assert.equal((await j.gente[0].estado()).sala.estado, 'terminada');
  await j.gente[1].llamar('cambiar', { p_sala: j.sala, p_tipo: 'probable', p_estado: 'terminada' }); await partidaCompleta();
  assert.equal(new Set(vistas).size, 24);
  const otra = await j.gente[0].llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'amigos', p_duracion: 'noche', p_tipo: 'probable' });
  for (const p of j.gente.slice(1)) await p.llamar('unirse', { p_codigo: otra.codigo, p_nombre: p.nombre }); await j.gente[0].llamar('empezar', { p_sala: otra.sala });
  assert.ok(!vistas.includes((await j.gente[0].llamar('estado', { p_sala: otra.sala, p_rev: null })).ronda.carta));
});

test('las cartas de pareja, de amigos y picantes salen solo donde toca', async () => {
  const revisar = async (tipo, o, malo) => {
    const j = await jugar(tipo, o), vistas = [];
    for (let i = 0; i < 45; i++) { vistas.push(de[(await j.r()).carta]); await db.sql(`select private.mdu_nueva_ronda($1,1)`, [j.sala]); }
    assert.deepEqual(vistas.filter(malo), []); return vistas;
  };
  const dos = { modo: 'pareja', nombres: ['Lupe', 'Ana'] };
  for (const tipo of ['nunca', 'conoces']) {
    await revisar(tipo, { nombres: TRES }, c => c.modo === 'pareja' || c.picante);
    await revisar(tipo, dos, c => c.modo === 'amigos' || c.picante);
    assert.ok((await revisar(tipo, { ...dos, picantes: true }, c => c.modo === 'amigos')).some(c => c.picante));
  }
});

test('cambiar de juego en la misma sala: a media partida siguen los puntos, y al final empieza de cero', async () => {
  const j = await jugar('nunca', { nombres: TRES }); const [a, b, c] = j.gente; const cambiar = (p, tipo, estado = 'jugando') => p.llamar('cambiar', { p_sala: j.sala, p_tipo: tipo, p_estado: estado });
  await j.todos('si', 'si', 'no');
  for (const malo of ['clasico', 'turbo', 'caliente', 'ruleta', null]) await codigo(cambiar(a, malo), 'datos_invalidos');
  await codigo((await db.persona()).llamar('cambiar', { p_sala: j.sala, p_tipo: 'frase', p_estado: 'jugando' }), 'no_estas');
  assert.equal((await cambiar(b, 'frase')).ok, true); let e = await a.estado(); assert.equal(e.sala.tipo, 'frase'); assert.equal(e.ronda.juego, 'frase'); assert.equal(e.ronda.va, 1); assert.equal(e.ronda.mano.length, 5); assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 1, Beto: 0 });
  await cambiar(c, 'verdad'); e = await a.estado(); assert.equal(e.ronda, null); assert.ok(e.sala.turno); const turno = j.gente.find(p => p.jugador === e.sala.turno);
  assert.equal((await turno.llamar('turno', { p_sala: j.sala, p_accion: 'reto' })).ok, true); await cambiar(a, 'impostor'); e = await a.estado(); assert.equal(e.sala.turno, null); assert.equal(e.jugadas[0].estado, 'terminada'); assert.equal(e.ronda.fase, 'ver');
  await a.llamar('acabar', { p_sala: j.sala }); await cambiar(b, 'probable'); assert.equal((await a.estado()).sala.estado, 'terminada', 'estaba viendo la partida anterior');
  await Promise.all([cambiar(a, 'probable', 'terminada'), cambiar(b, 'probable', 'terminada')]);
  e = await a.estado(); assert.equal(e.sala.estado, 'jugando'); assert.equal(e.ronda.juego, 'probable'); assert.ok(new Date(e.sala.termina) > Date.now() + 7 * 36e5); assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 0, Beto: 0 });
  await c.llamar('salir', { p_sala: j.sala }); assert.equal((await a.estado()).sala.estado, 'terminada'); await codigo(cambiar(a, 'impostor', 'terminada'), 'faltan_tres'); assert.equal((await cambiar(a, 'conoces', 'terminada')).ok, true);
  const p = await jugar('conoces', { modo: 'pareja', nombres: ['Lupe', 'Ana'] }); await codigo(p.gente[0].llamar('cambiar', { p_sala: p.sala, p_tipo: 'impostor', p_estado: 'jugando' }), 'solo_amigos');
  const fuera = await partida(db, { tipo: 'clasico' }); await codigo(fuera.gente[0].llamar('cambiar', { p_sala: fuera.sala, p_tipo: 'nunca', p_estado: 'jugando' }), 'datos_invalidos');
});

test('antes de empezar también se cambia de juego', async () => {
  const a = await db.persona(), b = await db.persona(), r = await crear(a, 'impostor'); await b.llamar('unirse', { p_codigo: r.codigo, p_nombre: 'Ana' });
  await b.llamar('cambiar', { p_sala: r.sala, p_tipo: 'nunca', p_estado: 'espera' }); const e = await a.llamar('estado', { p_sala: r.sala, p_rev: null });
  assert.equal(e.sala.tipo, 'nunca'); assert.equal(e.sala.estado, 'espera'); assert.equal((await a.llamar('empezar', { p_sala: r.sala })).ok, true);
});

test('borrar la sala o repetir el catálogo no deja nada a medias', async () => {
  const j = await jugar('frase', { nombres: TRES }); await j.ok(j.gente[0], 'responder', String((await j.ve(j.gente[0])).mano[0])); const antes = await j.gente[1].estado();
  for (const f of ['20261231_me_debes_una_rondas.sql', '20270101_me_debes_una_cartas.sql', '20270103_me_debes_una_mas_modos.sql', '20270104_me_debes_una_baraja.sql', '20270105_me_debes_una_diecisiete.sql', '20270106_me_debes_una_sin_fichas.sql', '20270107_me_debes_una_sin_fichas.sql', '20270108_me_debes_una_noche.sql', '20270109_me_debes_una_gente.sql', '20270110_me_debes_una_familia.sql']) await db.pool.query(readFileSync(new URL(`../../../supabase/migrations/${f}`, import.meta.url), 'utf8'));
  assert.deepEqual((await j.gente[1].estado()).ronda, antes.ronda);
  await j.gente[0].llamar('borrar', { p_sala: j.sala });
  for (const t of ['rondas where sala_id=$1', 'remates where jugador_id in (select id from public.mdu_jugadores where sala_id=$1)']) assert.equal((await db.sql(`select 1 from public.mdu_${t}`, [j.sala])).length, 0);
});
