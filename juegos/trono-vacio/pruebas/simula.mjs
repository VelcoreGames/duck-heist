// Juega solo muchas veces para ver qué tan difícil es cada mundo.
import * as R from '../src/js/reglas.js';
const habil = { malo: [0.15, 0.25], normal: [0.42, 0.25], bueno: [0.72, 0.18] };
export function viaje(perfil, mundo, r, [pp, pb], mira) {
  const v = R.viajeNuevo(perfil, mundo); let seg = 0;
  for (; v.paso <= R.PASOS; v.paso++) {
    const e = R.enemigoDe(r, mundo, v.paso, perfil.legado), p = new R.Pelea(v, perfil, e, r);
    let plan = null, t = 0;
    while (!p.fin && t < 240) {
      for (const x of p.tick(1 / 30)) if (x.tipo === 'aviso') { const q = r(); plan = q < pp ? p.s.perfecto * 0.5 : q < pp + pb ? 0.4 : null; }
      if (plan !== null && p.fase === 'aviso' && p.t <= plan) { p.defiende(); plan = null; }
      if (v.cd[0] === 0) p.usa(0); if (v.cd[1] === 0) p.usa(1); if (v.cd[2] === 0 && v.vida < p.s.vida * 0.6) p.usa(2);
      t += 1 / 30;
    }
    seg += t + 5;
    mira?.({ paso: v.paso, t, queda: v.vida / p.s.vida, gana: p.fin === 'gana' });
    if (p.fin !== 'gana') return { gano: false, v, seg };
    const s = R.calcula(v, perfil); v.oro += Math.round(e.oro * s.oro); v.vida = Math.min(s.vida, v.vida + s.vida * 0.1);
    const c = R.sacaCarta(r, { mundo, paso: v.paso, suerte: perfil.mejoras.suerte, piso: e.jefe ? 2 : e.elite ? 1 : 0 });
    if (R.poderCon(v, perfil, c) > R.poder(s)) { v.oro += v.equipo[c.ranura]?.precio ?? 0; const a = s.vida; v.equipo[c.ranura] = c; v.vida = Math.max(1, v.vida + Math.max(0, R.calcula(v, perfil).vida - a)); } else v.oro += Math.round(c.precio * s.oro);
    if (R.PASOS_ALTAR.includes(v.paso)) { const d = R.tresDones(r, v), b = d.map((k) => [R.poder(R.calcula({ ...v, dones: [...v.dones, k] }, perfil)), k]).sort((a, b) => b[0] - a[0])[0][1]; v.dones.push(b); v.vida = Math.min(R.calcula(v, perfil).vida, v.vida + R.calcula(v, perfil).vida * 0.25); }
  }
  return { gano: true, v, seg };
}
export function campana(nivel, semilla) {
  const r = R.dado(semilla), p = R.perfilNuevo(), out = [];
  for (let m = 0; m < 5; m++) {
    let n = 0, seg = 0, pasos = [];
    for (; n < 80;) {
      n++; const q = viaje(p, m, r, habil[nivel]); p.oro += q.v.oro; seg += q.seg; pasos.push(q.v.paso);
      for (let k = 0; k < 200; k++) { const id = Object.keys(R.MEJORAS).filter((x) => p.mejoras[x] < (R.MEJORAS[x].tope ?? 999)).sort((a, b) => R.costoMejora(a, p.mejoras[a]) - R.costoMejora(b, p.mejoras[b]))[0]; const c = R.costoMejora(id, p.mejoras[id]); if (c > p.oro) break; p.oro -= c; p.mejoras[id]++; }
      if (q.gano) break;
    }
    out.push({ n, min: seg / 60, paso1: pasos[0], filo: p.mejoras.filo });
  }
  return out;
}
if (process.argv[1].endsWith('simula.mjs')) for (const h of Object.keys(habil)) {
  const N = 60, T = Array.from({ length: N }, (_, i) => campana(h, i + 1));
  console.log(h.padEnd(7), R.MUNDOS.map((_, m) => { const a = T.map((t) => t[m].n).sort((x, y) => x - y); return `M${m + 1}: ${a[N >> 1]} viajes (${a[6]}–${a[53]}), ${(T.reduce((s, t) => s + t[m].min, 0) / N).toFixed(0)}min, cae en ${(T.reduce((s, t) => s + t[m].paso1, 0) / N).toFixed(0)}, filo ${(T.reduce((s, t) => s + t[m].filo, 0) / N).toFixed(0)}`; }).join(' | '));
}
