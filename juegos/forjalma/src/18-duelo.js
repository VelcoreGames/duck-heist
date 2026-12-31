/* ============================================================
   MÓDULO 18 · DUELO DEL DÍA: un rival distinto cada fecha, igual
   para todos, a la altura de tu arsenal. Premio una vez al día.
   ============================================================ */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dailyDuel(key = dayKey()) {
  const R = mulberry([...key].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261)), p = a => a[Math.floor(R() * a.length)], F = FAM_IDS.slice(), T = TYPE_IDS.slice(1), cut = a => a.splice(Math.floor(R() * a.length), 1)[0];
  return { key, n: 1 + Math.floor(R() * 3), party: Array.from({ length: 4 }, () => [cut(F), cut(T)]), prize: p([['kit2', 2], ['sello_t', 2], ['acero', 3], ['aceite', 2], ['chispa', 1], ['nucleo_' + p(TYPE_IDS.slice(1)), 2]]) };
}
TALK.retadora = async W => {
  const N = 'Nara', D = G.duelo, d = dailyDuel(), ay = new Date(); ay.setDate(ay.getDate() - 1); if (!G.flags.brasa) return say('¿Buscas duelo? Primero habla con Brasa, la herrera.', N);
  if (D.dia === d.key) return say(`Hoy ya me ganaste. Mañana traigo otras armas.${D.racha > 1 ? ` Llevas ${D.racha} días seguidos.` : ''}`, N); const ready = readyCount(); if (!ready) return say('Tus armas están desgastadas. Repáralas y hablamos.', N);
  const n = Math.min(d.n, ready), size = clamp(G.arsenal.length, Math.max(n, 2), 4), top = G.arsenal.map(w => w.lv).sort((a, b) => b - a).slice(0, 3), lv = clamp(Math.round(top.reduce((a, b) => a + b, 0) / top.length), 3, MAX_LV), run_ = D.dia === dayKey(ay) ? D.racha : 0;
  if (await choose(`Cada día traigo armas distintas. Hoy: ${n} contra ${n}, nivel ${lv}. Si ganas, te llevas ${ITEMS[d.prize[0]].n} ×${d.prize[1]} y oro. ¿Va?`, ['¡Va!', 'Ahora no'], { who: N }) !== 0) return;
  const tr = { n: N, look: L(2, 3, 4, 7), n_: n, ai: 1, gold: 40 * lv, a: '', b: '¡Bien peleado! Mañana me toca a mí.' }, foe = d.party.slice(0, size).map(([f, t]) => mkWeapon(f, t, lv, { iv: 8 })); if (await W.battle({ n, tr, foe }) !== 'win') return;
  D.dia = d.key; D.racha = run_ + 1; D.mejor = Math.max(D.mejor, D.racha); D.ganados++; addItem(...d.prize); sfx('item'); const extra = D.racha % 7 === 0; if (extra) addItem('drusa');
  await say([`Recibiste ${ITEMS[d.prize[0]].n} ×${d.prize[1]}.`, extra ? `¡${D.racha} días seguidos! Te ganaste también una Drusa de Éter.` : `Días seguidos: ${D.racha}. Cada siete te doy una Drusa de Éter.`], N); saveGame(true);
};
