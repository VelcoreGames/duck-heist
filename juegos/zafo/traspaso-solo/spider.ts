// Spider: búsqueda por capas anchas. Uso: node spider.ts op desde paso segundos ancho
const S = await import('../src/solo/reglas/solitarios.ts');
const [, , op, desde, paso, seg, anchoT] = process.argv, ANCHO = Number(anchoT);
const N = (c: number) => S.num(c % 1000), P = (c: number) => (((c % 1000) % 52) / 13) | 0;
const clave = (e: any) => e.m.map((p: any) => p.t + ':' + p.c.map((c: number) => c % 1000 % 52).join('.')).sort().join('|') + e.z.length;
const val = (e: any) => { let v = e.c.length * 160; for (const p of e.m) { if (!p.c.length) { v += 28; continue; } v -= p.t * 14; let orden = true; for (let i = p.c.length - 1; i > p.t; i--) { const a = p.c[i - 1], b = p.c[i]; if (N(a) === N(b) + 1 && P(a) === P(b)) v += orden ? 8 : 6; else { orden = false; v += N(a) === N(b) + 1 ? 1 : N(a) < N(b) ? -7 : -3; } } if (!p.t && N(p.c[0]) === 13) v += 8; } return v; };
function resuelve(e0: any): any[] | null {
  let capa = [{ e: e0, l: null as any, v: 0 }]; const visto = new Set([clave(e0)]);
  for (let h = 0; h < 260; h++) {
    const sig: typeof capa = [];
    for (const { e, l } of capa) {
      const hijos: [any, any][] = S.movidas(e).map((v: any) => [S.mueve(e, v), v]), z = S.mazo(e); if (z) hijos.push([z, 'z']);
      for (const [s, m] of hijos) { const k = clave(s); if (visto.has(k)) continue; visto.add(k); const x = { e: s, l: { m, antes: l }, v: val(s) + (m === 'z' ? 40 : 0) + Math.random() * 3 }; if (S.ganoSoli(s)) { const r = []; for (let y: any = x.l; y; y = y.antes) r.push(y.m); return r.reverse(); } sig.push(x); }
    }
    if (!sig.length) return null;
    // Se guardan las mejores de cada cantidad de repartos, para no gastar el mazo antes de tiempo.
    const por = new Map<number, typeof capa>(); for (const x of sig) { const g = por.get(x.e.z.length) ?? []; g.push(x); por.set(x.e.z.length, g); }
    capa = [...por.values()].flatMap(g => g.sort((a, b) => b.v - a.v).slice(0, ANCHO));
  }
  return null;
}
const t0 = performance.now(), bien: number[] = []; let n = 0, pasos = 0;
for (let s = Number(desde); performance.now() - t0 < Number(seg) * 1000; s += Number(paso)) { n++; const e = S.nuevoSoli('spider', op, s), r = resuelve(e); if (r) { let x = e; for (const m of r) { if (m === 'z') x = S.mazo(x); else { if (!S.seVale(x, m)) throw Error('no se vale'); x = S.mueve(x, m); } } if (!S.ganoSoli(x)) throw Error('no gana'); bien.push(s); pasos += r.length; } }
console.log(JSON.stringify({ op, bien, probados: n, pasos: Math.round(pasos / bien.length), ms: Math.round((performance.now() - t0) / n) }));
