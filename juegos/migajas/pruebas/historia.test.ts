// La historia entera, jugada de verdad por el piloto. Uso: node --test juegos/migajas/pruebas/historia.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { nuevo } from './ayuda.ts';
import { termina } from './piloto.ts';
for (const s of [1, 2, 3, 4, 5, 6, 7, 8]) test(`de la playa a Don Rancio, semilla ${s}`, () => { const { m, j } = nuevo(s * 1117), p = termina(m, j); if (process.env.VER) console.log(p.diario.join('\n'), `\nmuertes ${p.muertes}`, m.fin); assert.ok(m.mapa.vencio, `se quedó en «${p.tarea}»\n${p.diario.slice(-6).join('\n')}\n${JSON.stringify(m.fin)}`); });
