import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../src/js/reglas.js'; import { campana } from './simula.mjs';
const nuevo = (m = 0) => { const p = R.perfilNuevo(), v = R.viajeNuevo(p, m), r = R.dado(3); return { p, v, r, e: R.enemigoDe(r, m, 1) }; };
const hastaAtaque = (q, defiendeA) => { let ya = false; for (let i = 0; i < 4000; i++) { if (defiendeA !== null && !ya && q.fase === 'aviso' && q.t <= defiendeA) { q.defiende(); ya = true; } const ev = q.tick(1 / 120); if (ev.some((x) => x.tipo === 'ataca')) return ev.map((x) => x.tipo); } throw new Error('nunca atacó'); };

test('bloqueo perfecto: cero daño y contragolpe', () => { const { p, v, r, e } = nuevo(); e.vida = e.max = 1e6; const q = new R.Pelea(v, p, e, r), antes = v.vida, t = hastaAtaque(q, 0.1); assert.ok(t.includes('perfecto')); assert.equal(v.vida, antes); });
test('bloqueo temprano reduce el daño; sin bloqueo duele completo', () => {
  const d = (x) => { const { p, v, r, e } = nuevo(); e.vida = e.max = 1e6; const q = new R.Pelea(v, p, e, r), a = v.vida, t = hastaAtaque(q, x); assert.ok(t.includes('recibe')); return a - v.vida; };
  assert.ok(d(0.4) < d(null) * 0.5);
});
test('apretar como loco no sirve: el escudo tarda en volver', () => { const { p, v, r, e } = nuevo(), q = new R.Pelea(v, p, e, r); assert.equal(q.defiende(), true); assert.equal(q.defiende(), false); });
test('las habilidades se recargan y la helada corta el golpe', () => { const { p, v, r, e } = nuevo(); e.vida = e.max = 1e6; v.cd = [0, 0, 0]; const q = new R.Pelea(v, p, e, r); while (q.fase !== 'aviso') q.tick(1 / 60); assert.equal(q.usa(1), true); assert.equal(q.fase, 'espera'); assert.equal(q.usa(1), false); });
test('segundo aliento levanta una sola vez', () => { const { p, v, r, e } = nuevo(); e.vida = e.max = 1e9; e.dano = 1e6; v.dones = ['aliento']; const q = new R.Pelea(v, p, e, r); let n = 0; while (!q.fin) n += q.tick(1 / 60).filter((x) => x.tipo === 'aliento').length; assert.equal(n, 1); assert.equal(q.fin, 'pierde'); });
test('las cartas salen completas en todos los mundos', () => { const r = R.dado(9); for (let i = 0; i < 4000; i++) { const c = R.sacaCarta(r, { mundo: i % 5, paso: 1 + (i % 16), suerte: i % 15 }); assert.ok(R.RANURAS.includes(c.ranura) && c.precio > 0 && Object.values(c.st).every((x) => Number.isInteger(x) && x > 0)); assert.equal(Object.keys(c.st).length, 1 + R.RAREZAS[c.rareza].afijos); assert.equal(!!c.don, c.rareza >= 3); } });
test('los altares ofrecen tres dones distintos', () => { const r = R.dado(2); for (let i = 0; i < 500; i++) assert.equal(new Set(R.tresDones(r, { dones: ['aliento', 'remate'], equipo: {} })).size, 3); });
test('un guardado roto o de otra versión no truena', () => { for (const x of [null, 'x', {}, { oro: -5, abierto: 99, mejoras: { ojo: 900, filo: 'a' }, record: [99] }, { oro: NaN }]) { const p = R.leerPerfil(x); assert.ok(p.oro >= 0 && p.abierto <= 4 && p.mejoras.ojo <= 20 && p.record.length === 5); } const p = R.perfilNuevo(); p.oro = 77; p.mejoras.filo = 3; assert.deepEqual(R.leerPerfil(JSON.parse(JSON.stringify(p))), p); });
test('dificultad: quien juega normal pasa cada mundo en pocos intentos y quien falla mucho también llega', () => {
  const med = (h) => { const T = Array.from({ length: 30 }, (_, i) => campana(h, i + 50)); return R.MUNDOS.map((_, m) => T.map((t) => t[m].n).sort((a, b) => a - b)[15]); };
  const n = med('normal'), m = med('malo'); assert.ok(n.every((x) => x >= 1 && x <= 5), `normal ${n}`); assert.ok(m.every((x) => x >= 2 && x <= 10), `malo ${m}`);
});
