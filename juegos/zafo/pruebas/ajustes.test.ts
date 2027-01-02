import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leeCelular, leeRonda, seLee } from '../src/lectura.ts';
import { DE_UNO, type Partida } from '../src/celular.ts';
import { A, conLargo } from '../src/textosAjustes.ts';
import { MODOS, esCaliente } from '../src/textos.ts';
import type { Juego, Ronda, Tarjeta, Tipo } from '../src/tipos.ts';

const LISTA = JSON.parse(readFileSync(new URL('../src/mazos.json', import.meta.url), 'utf8')) as Tarjeta[];
const ronda = (juego: Juego, o: Partial<Ronda> = {}) => ({ juego, fase: 'responder', propia: null, pista: null, mas: null, soyImpostor: false, ...o }) as Ronda;
const de = (mazo: string) => LISTA.find(c => c.mazo === mazo && !c.picante)!;

test('en voz alta: se lee lo que ven todos', () => {
  for (const j of ['nunca', 'probable', 'telepatia', 'piensen', 'fondo'] as const) assert.equal(leeRonda(ronda(j), de(j)), de(j).nombre, j);
  assert.equal(leeRonda(ronda('nunca', { propia: 'Yo nunca he cantado en la regadera' }), de('nunca')), 'Yo nunca he cantado en la regadera');
  const c = de('conoces'); assert.equal(leeRonda(ronda('conoces'), c), [c.nombre, ...c.opciones!].join('. '));
  const s = de('sintonia'); assert.equal(leeRonda(ronda('sintonia', { pista: 'Sopa' }), s), `${s.opciones!.join(' o ')}. La pista es: Sopa`);
  assert.equal(leeRonda(ronda('basta', { mas: { letra: 'M' } }), null), 'Letra M');
  const f = leeRonda(ronda('frase'), de('frase')); assert.ok(!f.includes('_') && f.includes('…'), f);
  assert.equal(leeRonda(ronda('frase', { fase: 'resultado' }), de('frase'), 'Ya completa.'), 'Ya completa.'); assert.equal(leeRonda(ronda('nunca', { fase: 'resultado' }), de('nunca')), '', 'la misma no se repite al revelar');
});
test('en voz alta: nunca lo secreto ni lo subido de tono', () => {
  for (const j of ['impostor', 'prohibida', 'mimica', 'bomba', 'paranoia', 'dibujado', 'lobo'] as const) for (const fase of ['preparar', 'responder', 'votar', 'adivinar'] as const) assert.equal(leeRonda(ronda(j, { fase: fase as Ronda['fase'] }), { num: 1, mazo: 'x', nombre: 'SECRETO', opciones: ['SECRETO'] } as unknown as Tarjeta), '', `${j} en ${fase}`);
  assert.equal(leeRonda(ronda('paranoia', { fase: 'resultado', mas: { salio: false } }), de('paranoia')), '', 'si no cayó, nadie sabe cuál era'); assert.equal(leeRonda(ronda('paranoia', { fase: 'resultado', mas: { salio: true } }), de('paranoia')), de('paranoia').nombre);
  const picantes = LISTA.filter(c => c.picante); assert.ok(picantes.length > 200); for (const c of picantes) for (const j of ['nunca', 'cuento', 'probable', 'conoces', 'sintonia', 'frase'] as const) for (const fase of ['preparar', 'responder', 'resultado'] as const) assert.equal(leeRonda(ronda(j, { fase }), c, 'x'), '');
  for (const m of MODOS.filter(m => esCaliente(m.id))) assert.equal(leeRonda(ronda(m.id as Juego), de('nunca')), '');
});
test('en voz alta con un solo celular: lo mismo, y la bomba hasta que se prende', () => {
  const va = { clave: 'a', texto: 'SECRETO', opciones: ['Sol', 'Luna'] };
  for (const j of DE_UNO) { const t = leeCelular({ juego: j, fase: 'listo' } as unknown as Partida, va); if (!seLee(j) || j === 'bomba') assert.equal(t, '', j); else assert.ok(t, j); }
  assert.equal(leeCelular({ juego: 'nunca' } as unknown as Partida, null), '');
});
test('cuánto dura: la pantalla y la base están de acuerdo en a qué juegos les toca', () => {
  const sql = readFileSync(new URL('../../../supabase/migrations/20270112_me_debes_una_rummy.sql', import.meta.url), 'utf8'), f = sql.slice(sql.indexOf('function private.mdu_cuantas('), sql.indexOf('$$;', sql.indexOf('function private.mdu_cuantas(')));
  for (const m of MODOS) assert.equal(new RegExp(`'${m.id}'`).test(f), conLargo(m.id), m.id);
  assert.equal(A.son('nunca', 8), '8 cartas'); assert.equal(A.son('piedad', 1), '1 mano'); assert.equal(A.son('memorama', 2), '2 juegos'); assert.equal(A.son('pirinola', 40), 'hasta 40 giros'); assert.equal(A.son('rummy', 350), 'a 350 puntos'); assert.equal(A.son('papelitos', 4), '4 papelitos cada quien');
  for (const m of MODOS) if (conLargo(m.id as Tipo) && !['pirinola', 'rummy'].includes(m.id)) assert.doesNotMatch(A.son(m.id, 1), /s$/);
});
