// Vuelve a resolver unos cuantos de los repartos guardados (src/datos/semillas.ts), de principio a fin. Uso: node --test pruebas/repartos.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SEMILLAS } from '../src/datos/semillas.ts';
import { semilla } from '../src/tipos.ts';
import * as S from '../src/reglas/solitarios.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const claveDe = (e: any) => e.juego === 'blanca' ? [...e.m.map((p: any) => p.c.join('.'))].sort().join('|') + '#' + [...e.l].map((x: any) => x ?? -1).sort((a: number, b: number) => a - b).join('.') : e.m.map((p: any) => p.t + ':' + p.c.map(S.cara).join('.')).join('|') + '#' + e.d.length + '#' + e.z.length + '#' + (e.vueltas > 1 && e.juego === 'trece' ? 1 : 0) + (e.juego === 'picos' ? '/' + S.num(e.d.at(-1)) : '') + (e.juego === 'trece' ? '/' + e.vueltas + '/' + e.d.join('.') : '') + (e.c.length ? e.c.map((p: any) => p.length).join('.') : '');
/** Primero en lo que promete: un montículo con lo bien que va cada posición. */
function monton(e0: any): any[] | null {
  const visto = new Set<string>(), monton: { e: any; v: number; l: any }[] = []; let n = 0;
  const mete = (x: any) => { monton.push(x); let i = monton.length - 1; while (i && monton[(i - 1) >> 1].v < monton[i].v) { const p = (i - 1) >> 1; [monton[i], monton[p]] = [monton[p], monton[i]]; i = p; } };
  const saca = () => { const r = monton[0], u = monton.pop()!; if (monton.length) { monton[0] = u; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < monton.length && monton[a].v > monton[m].v) m = a; if (b < monton.length && monton[b].v > monton[m].v) m = b; if (m === i) break; [monton[i], monton[m]] = [monton[m], monton[i]]; i = m; } } return r; };
  const val = (e: any, h: number) => { const juego = e0.juego, N = (c: number) => S.num(S.cara(c)); let v = 0;
    if (juego === 'picos' || juego === 'trece') return -e.m.filter((p: any) => p.c.length).length * 10 - h * 0.05;
    for (const p of e.m) { if (!p.c.length) v += juego === 'blanca' ? 14 : juego === 'spider' ? 30 : 4; v -= p.t * (juego === 'spider' ? 12 : 9); for (let i = Math.max(1, p.t + 1); i < p.c.length; i++) { const a = p.c[i - 1], b = p.c[i]; if (N(a) === N(b) + 1 && (juego !== 'spider' || (S.cara(a) % 52) / 13 | 0) === (juego !== 'spider' || (S.cara(b) % 52) / 13 | 0)) v += juego === 'spider' ? 7 : 1.5; else if (N(a) === N(b) + 1) v += 1; else v -= juego === 'spider' ? 4 : juego === 'blanca' ? 4 : 2; if (juego === 'blanca') { let m = 14; for (let k = 0; k < i; k++) m = Math.min(m, N(p.c[k])); if (m < N(b)) v -= 3; } } }
    v += e.c.reduce((a: number, p: any) => a + p.length * (juego === 'spider' ? 8 : 10), 0) - e.l.filter((x: any) => x !== null).length * 7; return v - h * (juego === 'solitario' ? 0.25 : 0.1); };
  mete({ e: e0, v: 0, l: null }); visto.add(claveDe(e0));
  while (monton.length && n < 20000) {
    const { e, l } = saca(); n++;
    if (S.ganoSoli(e) || S.yaSale(e)) { const r = []; for (let x = l; x; x = x.antes) r.push(x.m); return r.reverse(); }
    const h = l ? l.h + 1 : 1, hijos: [any, any][] = S.movidas(e).map((v: any) => [S.mueve(e, v), v]); const z = S.mazo(e); if (z && (e0.juego !== 'solitario' || z.vueltas < 8)) hijos.push([z, 'z']);
    for (const [s, m] of hijos) { const k = claveDe(s); if (visto.has(k)) continue; visto.add(k); mete({ e: s, v: val(s, h), l: { m, antes: l, h } }); }
  }
  return null;
}

// La araña: se busca por capas anchas.
const N = (c: number) => S.num(c % 1000), P = (c: number) => (((c % 1000) % 52) / 13) | 0;
const claveS = (e: any) => e.m.map((p: any) => p.t + ':' + p.c.map((c: number) => c % 1000 % 52).join('.')).sort().join('|') + e.z.length;
const valS = (e: any) => { let v = e.c.length * 160; for (const p of e.m) { if (!p.c.length) { v += 28; continue; } v -= p.t * 14; let orden = true; for (let i = p.c.length - 1; i > p.t; i--) { const a = p.c[i - 1], b = p.c[i]; if (N(a) === N(b) + 1 && P(a) === P(b)) v += orden ? 8 : 6; else { orden = false; v += N(a) === N(b) + 1 ? 1 : N(a) < N(b) ? -7 : -3; } } if (!p.t && N(p.c[0]) === 13) v += 8; } return v; };
function capas(e0: any, rnd = semilla(7)): any[] | null {
  let capa = [{ e: e0, l: null as any, v: 0 }]; const visto = new Set([claveS(e0)]);
  for (let h = 0; h < 260; h++) {
    const sig: typeof capa = [];
    for (const { e, l } of capa) {
      const hijos: [any, any][] = S.movidas(e).map((v: any) => [S.mueve(e, v), v]), z = S.mazo(e); if (z) hijos.push([z, 'z']);
      for (const [s, m] of hijos) { const k = claveS(s); if (visto.has(k)) continue; visto.add(k); const x = { e: s, l: { m, antes: l }, v: valS(s) + (m === 'z' ? 40 : 0) + rnd() * 3 }; if (S.ganoSoli(s)) { const r = []; for (let y: any = x.l; y; y = y.antes) r.push(y.m); return r.reverse(); } sig.push(x); }
    }
    if (!sig.length) return null;
    // Se guardan las mejores de cada cantidad de repartos, para no gastar el mazo antes de tiempo.
    const por = new Map<number, typeof capa>(); for (const x of sig) { const g = por.get(x.e.z.length) ?? []; g.push(x); por.set(x.e.z.length, g); }
    capa = [...por.values()].flatMap(g => g.sort((a, b) => b.v - a.v).slice(0, 60));
  }
  return null;
}

for (const [k, l] of Object.entries(SEMILLAS)) test(`${k}: los repartos guardados tienen salida`, () => {
  const [, juego, op] = /^([a-z]+)(\d*)$/.exec(k)!, cuantos = juego === 'spider' ? 8 : 6; let salen = 0;
  for (let i = 0; i < cuantos && !(juego === 'spider' && salen); i++) {
    const e0 = S.nuevoSoli(juego, op, l[Math.floor((i + .5) * l.length / cuantos)]), pasos = juego === 'spider' ? capas(e0) : monton(e0); if (!pasos) continue;
    let e = e0; for (const m of pasos) { if (m !== 'z') assert.ok(S.seVale(e, m)); e = m === 'z' ? S.mazo(e)! : S.mueve(e, m); }
    for (let n = 0; S.yaSale(e) && !S.ganoSoli(e) && n < 60; n++) e = S.mueve(e, S.sube(e)!);
    assert.ok(S.ganoSoli(e)); salen++;
  }
  // La búsqueda de la araña tiene algo de suerte: basta con que salga una.
  if (juego === 'spider') assert.ok(salen > 0); else assert.equal(salen, cuantos);
});
