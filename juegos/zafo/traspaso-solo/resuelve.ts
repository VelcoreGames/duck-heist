// Busca repartos con solución comprobada. Uso: node resuelve.ts juego op desde cuantos segundos
const S = await import('../src/solo/reglas/solitarios.ts');
const [, , juego, op, desde, cuantos, seg] = process.argv, NODOS = Number(process.argv[7] ?? 4000);
const clave = (e: any) => e.juego === 'blanca' ? [...e.m.map((p: any) => p.c.join('.'))].sort().join('|') + '#' + [...e.l].map((x: any) => x ?? -1).sort((a: number, b: number) => a - b).join('.') : e.m.map((p: any) => p.t + ':' + p.c.map(S.cara).join('.')).join('|') + '#' + e.d.length + '#' + e.z.length + '#' + (e.vueltas > 1 && e.juego === 'trece' ? 1 : 0) + (e.juego === 'picos' ? '/' + S.num(e.d.at(-1)) : '') + (e.juego === 'trece' ? '/' + e.vueltas + '/' + e.d.join('.') : '') + (e.c.length ? e.c.map((p: any) => p.length).join('.') : '');
/** Primero en lo que promete: un montículo con lo bien que va cada posición. */
function resuelve(e0: any): any[] | null {
  const visto = new Set<string>(), monton: { e: any; v: number; l: any }[] = []; let n = 0;
  const mete = (x: any) => { monton.push(x); let i = monton.length - 1; while (i && monton[(i - 1) >> 1].v < monton[i].v) { const p = (i - 1) >> 1; [monton[i], monton[p]] = [monton[p], monton[i]]; i = p; } };
  const saca = () => { const r = monton[0], u = monton.pop()!; if (monton.length) { monton[0] = u; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < monton.length && monton[a].v > monton[m].v) m = a; if (b < monton.length && monton[b].v > monton[m].v) m = b; if (m === i) break; [monton[i], monton[m]] = [monton[m], monton[i]]; i = m; } } return r; };
  const val = (e: any, h: number) => { const N = (c: number) => S.num(S.cara(c)); let v = 0;
    if (juego === 'picos' || juego === 'trece') return -e.m.filter((p: any) => p.c.length).length * 10 - h * 0.05;
    for (const p of e.m) { if (!p.c.length) v += juego === 'blanca' ? 14 : juego === 'spider' ? 30 : 4; v -= p.t * (juego === 'spider' ? 12 : 9); for (let i = Math.max(1, p.t + 1); i < p.c.length; i++) { const a = p.c[i - 1], b = p.c[i]; if (N(a) === N(b) + 1 && (juego !== 'spider' || (S.cara(a) % 52) / 13 | 0) === (juego !== 'spider' || (S.cara(b) % 52) / 13 | 0)) v += juego === 'spider' ? 7 : 1.5; else if (N(a) === N(b) + 1) v += 1; else v -= juego === 'spider' ? 4 : juego === 'blanca' ? 4 : 2; if (juego === 'blanca') { let m = 14; for (let k = 0; k < i; k++) m = Math.min(m, N(p.c[k])); if (m < N(b)) v -= 3; } } }
    v += e.c.reduce((a: number, p: any) => a + p.length * (juego === 'spider' ? 8 : 10), 0) - e.l.filter((x: any) => x !== null).length * 7; return v - h * (juego === 'solitario' ? 0.25 : 0.1); };
  mete({ e: e0, v: 0, l: null }); visto.add(clave(e0));
  while (monton.length && n < NODOS) {
    const { e, l } = saca(); n++;
    if (S.ganoSoli(e) || S.yaSale(e)) { const r = []; for (let x = l; x; x = x.antes) r.push(x.m); return r.reverse(); }
    const h = l ? l.h + 1 : 1, hijos: [any, any][] = S.movidas(e).map((v: any) => [S.mueve(e, v), v]); const z = S.mazo(e); if (z && (juego !== 'solitario' || z.vueltas < 8)) hijos.push([z, 'z']);
    for (const [s, m] of hijos) { const k = clave(s); if (visto.has(k)) continue; visto.add(k); mete({ e: s, v: val(s, h), l: { m, antes: l, h } }); }
  }
  return null;
}
const t0 = performance.now(), bien: number[] = []; let probados = 0, pasos = 0;
for (let s = Number(desde); bien.length < Number(cuantos) && performance.now() - t0 < Number(seg) * 1000; s++) { probados++; const e = S.nuevoSoli(juego, op, s), r = resuelve(e); if (r) { let x = e; for (const m of r) { if (m === 'z') x = S.mazo(x); else { if (!S.seVale(x, m)) throw Error('no se vale'); x = S.mueve(x, m); } } if (!S.ganoSoli(x) && !S.yaSale(x)) throw Error('no gana'); for (let g = 0; S.yaSale(x) && !S.ganoSoli(x); g++) { const v = S.sube(x); if (!v || g > 60) throw Error('atorado al subir'); x = S.mueve(x, v); } bien.push(s); pasos += r.length; } }
console.log(JSON.stringify({ juego, op, bien, probados, pasos: Math.round(pasos / bien.length), ms: Math.round((performance.now() - t0) / probados) }));
