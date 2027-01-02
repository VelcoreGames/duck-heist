/* Cómo reacciona alguien que lee el aviso de un jefe: busca la salida que su golpe único pide. Devuelve una orden o nada. */
module.exports = (c, b) => {
  const g = b.g[0], f = b.g[1], J = f.carga?.J; if (!J) return null; const S = J.sal || [], l = []; const est = (m, w, h) => b.damage(g, f, m, w, h, { r: .94 }).x / f.mx * (m.fx.hits ? 2.4 : 1);
  if (S.includes('vacio') && !g.imp) return null; if (S.includes('sano') && g.hp >= g.mx * .7) return null; if (S.includes('estado') && f.sta) return null;
  if (S.includes('cubre') || S.includes('quieto')) return { type: 'cubre' };
  if (S.includes('armas') && g.belt.length > 1) { const i = g.belt.findIndex(w => !g.d.includes(w)); if (i >= 0) return { type: 'armas', d: [i, -1] }; }
  g.d.forEach((w, h) => w && w.mv.forEach((s, mi) => { const m = c.MOVES[s.id]; if (s.pp > 0) l.push({ m, h, mi, e: m.p ? est(m, w, h) * Math.min(100, b.hitChance(g, f, m)) / 100 : 0, ef: m.p ? b.eficacia(m, w, f).eff : 1 }); }));
  const va = q => q && { type: 'move', h: q.h, mi: q.mi }, mejor = k => l.filter(k).sort((a, x) => x.e - a.e)[0];
  if (S.includes('cura')) { const q = mejor(q => q.m.fx.heal || q.m.fx.healAll); if (q) return va(q); }
  if (S.includes('sinacero')) return va(mejor(q => q.m.p && q.m.c !== 'fis')) || { type: 'cubre' };
  if (S.includes('tipo')) { const q = mejor(q => q.m.p && J.tipos.includes(q.m.t)); if (q) return va(q); }
  if (S.includes('eficaz')) { const q = mejor(q => q.m.p && q.ef > 1); if (q) return va(q); }
  if (g.imp >= 3) return { type: 'duo' }; const q = mejor(q => q.m.p), pide = S.includes('golpe') ? .15 : J.baja ? .07 : .22; if (q && q.e >= pide) return va(q);
  return J.fx?.brk ? null : { type: 'cubre' };
};
