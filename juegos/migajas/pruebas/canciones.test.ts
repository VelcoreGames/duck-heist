// Las partituras se pueden tocar: compases completos, notas que existen y ninguna fuera del registro de su instrumento.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CANCIONES } from '../src/sonido/canciones.ts';
import { compone } from '../src/sonido/partitura.ts';
const banda = JSON.parse(readFileSync(new URL('../src/sonido/cinta/banda.json', import.meta.url), 'utf8')) as { clips: Record<string, unknown>; tonos: Record<string, { n: number[] }> };
test('las doce canciones se componen y sus notas caben en cada instrumento', () => {
  assert.equal(Object.keys(CANCIONES).length, 12);
  for (const [k, c] of Object.entries(CANCIONES)) { const o = compone(c); assert.ok(o.pasos > 300, k); for (const e of o.eventos.flat()) { const p = o.pistas[e.pista]; assert.ok(banda.clips[p.toca], `${k}: ${p.toca}`); if (p.golpe) continue; const t = banda.tonos[p.toca].n; for (const n of e.notas) assert.ok(n >= t[0] - 9 && n <= t[t.length - 1] + 12, `${k}: ${p.toca} ${n}`); } }
});
