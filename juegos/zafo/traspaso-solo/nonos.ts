import { NONOS } from '../src/solo/datos/dibujos.ts';
import { saleNono } from '../src/solo/reglas/figuras.ts';
import { writeFileSync } from 'node:fs';
let h = '<body style="margin:0;background:#24152f;color:#fff;font:12px sans-serif;display:flex;flex-wrap:wrap;gap:12px;width:1400px">';
for (const [n, l] of Object.entries(NONOS)) for (const x of l) { const N = Number(n), d = x.d.map(r => [...r].map(c => c === '#')), mal = x.d.length !== N || x.d.some(r => r.length !== N), sale = !mal && saleNono(d); if (mal || !sale) console.log(n, x.t, mal ? `tamaño ${x.d.length}: ${x.d.map(r => r.length)}` : 'NO SALE'); const k = N === 5 ? 12 : N === 10 ? 11 : 11; h += `<div><svg width="${N * k}" height="${x.d.length * k}">${x.d.map((r, y) => [...r].map((c, a) => c === '#' ? `<rect x="${a * k}" y="${y * k}" width="${k - 1}" height="${k - 1}" fill="${x.c}"/>` : '').join('')).join('')}</svg><br>${x.t} ${sale ? '' : 'X'}</div>`; }
writeFileSync('nonos.html', h); console.log('listo');
