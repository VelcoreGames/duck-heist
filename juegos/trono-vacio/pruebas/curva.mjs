import * as R from '../src/js/reglas.js';
import { viaje } from './simula.mjs';
// Cuánto dura cada pelea y cuánto queda de vida, paso a paso
for (const m of [0, 2, 4]) { const r = R.dado(7), T = {}; 
  for (let i = 0; i < 200; i++) { const p = R.perfilNuevo(); p.mejoras.filo = p.mejoras.vigor = [0,0,7,0,13][m]; viaje(p, m, r, [0.42, 0.25], (x) => { const t = T[x.paso] ??= [0, 0, 0, 0]; t[0]++; t[1] += x.t; t[2] += x.queda; t[3] += x.gana; }); }
  console.log('Mundo', m + 1, Object.entries(T).map(([k, t]) => `${k}:${(t[1] / t[0]).toFixed(1)}s/${(100 * t[2] / t[0]).toFixed(0)}%/n${t[0]}`).join(' ')); }
