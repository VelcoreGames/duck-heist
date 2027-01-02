/* ============================================================
   MÓDULO 3 · ARMAS VIVIENTES: estadísticas, niveles, evolución
   ============================================================ */
const STAT_K = ['ps', 'atq', 'def', 'mag', 'res', 'vel'];
const STAGE_K = [1, 1.22, 1.5], EVO_LV = [10, 22], TOPE = [100, 300], TEMPLE = .02;   // TEMPLE: lo que suma cada mejora de la fragua
const xpFor = l => l <= 1 ? 0 : Math.floor(.8 * l * l * l);
let _uid = 1;
const maxLv = () => G?.plus ? TOPE[1] : TOPE[0];   // la partida plus sigue hasta el 300
const stageFor = lv => lv >= EVO_LV[1] ? 2 : lv >= EVO_LV[0] ? 1 : 0;

function mkWeapon(f, el, lv, o = {}) {
  if (o.ley) { f = LEY[o.ley].f; el = 'mito'; }
  const w = {
    uid: Date.now().toString(36) + (_uid++).toString(36), f, t: [el], lv, xp: xpFor(lv),
    iv: STAT_K.map(() => o.iv != null ? o.iv + ri(0, 7) : ri(0, 24)),
    st: o.st ?? stageFor(lv), br: null, nick: o.nick || null, relic: !!o.relic, sta: null, staN: 0, mv: [], hp: 1
  };
  if (o.br) setBranch(w, o.br); if (o.fus) { w.t = [el, o.fus]; w.fus = 1; w.st = 2; } if (o.ley) { w.ley = o.ley; w.t = ['mito', LEY[o.ley].t2]; w.st = 2; } if (o.tp) w.tp = o.tp;
  w.mv = (o.mv || defaultMoves(w)).map(id => ({ id, pp: MOVES[id].pp }));
  w.hp = maxHp(w);
  return w;
}
function setBranch(w, b) {
  w.br = b; const [p, q] = BRANCH[b].t;
  w.t = [w.t[0], w.t[0] === p ? q : p];
}
function wName(w) {
  if (w.nick) return w.nick;
  if (w.ley) return LEY[w.ley].n;
  if (w.fus) return (w.fus > 1 ? ALMAS2_N : ALMAS_N)[w.f];
  if (w.br && w.st === 2) return BR_NAMES[w.f][Object.keys(BRANCH).indexOf(w.br)];
  return FAM[w.f].st[w.st];
}
function baseStat(w, k) {
  const i = STAT_K.indexOf(k), F = FAM[w.f];
  let b = F.b[i] * STAGE_K[w.st];
  if (w.br) b *= BRANCH[w.br].up[k] || 1;
  if (w.relic) b *= 1.06;
  if (w.fus) b *= (w.fus > 1 ? ALMAS2 : ALMAS)[k];
  if (w.ley) b *= LEY_K[k] * (LEY[w.ley].up[k] || 1);
  const v = (2 * b + w.iv[i]) * w.lv / 100;
  const r = k === 'ps' ? Math.floor(v) + w.lv + 12 : Math.floor(v) + 5;
  return w.tp ? r + Math.max(w.tp, Math.floor(r * TEMPLE * w.tp)) : r;   // cada mejora sube al menos un punto
}
const maxHp = w => baseStat(w, 'ps');
const critOf = w => FAM[w.f].cr + (w.br ? BRANCH[w.br].cr || 0 : 0) + (w.fus ? (w.fus > 1 ? ALMAS2 : ALMAS).cr : 0) + (w.ley ? LEY_K.cr : 0);
const alive = w => w.hp > 0;

/* Técnicas que puede aprender: familia + elemento + segundo elemento */
function learnset(w) {
  const l = FAM_MV[w.f].map((m, i) => [m[0], w.f + '_' + i]);
  w.t.forEach((t, k) => TYPE_MV[t].forEach((m, i) => l.push([m[0] + (k ? 2 : 0), t + '_' + i])));
  if (w.ley) l.push([1, 'ley_' + w.ley]);
  return l.sort((a, b) => a[0] - b[0]);
}
function defaultMoves(w) {
  const ls = learnset(w).filter(m => m[0] <= w.lv).map(m => MOVES[m[1]]);
  const best = (arr, n) => arr.sort((a, b) => (b.p * (b.fx.hits ? (b.fx.hits[0] + b.fx.hits[1]) / 2 : 1)) - (a.p * (a.fx.hits ? (a.fx.hits[0] + a.fx.hits[1]) / 2 : 1))).slice(0, n);
  const fam = ls.filter(m => m.src === 'fam' && m.p), out = [];
  const el = ls.filter(m => m.src === 'type' && m.p && m.t === w.t[0]);
  const magic = baseStat(w, 'mag') > baseStat(w, 'atq');
  if (w.ley) out.push(MOVES['ley_' + w.ley]);
  if (w.fus > 1) out.push(...w.t.flatMap(t => best(ls.filter(m => m.src === 'type' && m.t === t && m.p && (m.c === 'mag') === magic), 1)));
  const elPref = el.filter(m => (m.c === 'mag') === magic);
  out.push(...best(fam, 1));
  out.push(...best(elPref.length ? elPref : el, 1));
  if (w.t[1]) out.push(...best(ls.filter(m => m.t === w.t[1] && m.p), 1));
  const sup = ls.filter(m => m.c === 'est');
  if (sup.length) out.push(sup[sup.length - 1]);
  for (const m of best(ls.filter(m => m.p), 9)) if (out.length < 4 && !out.includes(m)) out.push(m);
  return [...new Set(out)].slice(0, 4).map(m => m.id);
}
const newMovesAt = (w, lv) => learnset(w).filter(m => m[0] === lv && !w.mv.some(x => x.id === m[1])).map(m => m[1]);
function teach(w, id) { if (w.mv.length < 4 && !w.mv.some(m => m.id === id)) { w.mv.push({ id, pp: MOVES[id].pp }); return true; } return false; }

/* Suma EXP y devuelve los niveles subidos con las técnicas nuevas */
function gainXp(w, n) {
  const ups = []; if (w.lv >= maxLv()) return ups;
  w.xp += n;
  while (w.lv < maxLv() && w.xp >= xpFor(w.lv + 1)) {
    const old = STAT_K.map(k => baseStat(w, k)); w.lv++;
    const now = STAT_K.map(k => baseStat(w, k)); if (w.hp > 0) w.hp += now[0] - old[0];
    ups.push({ lv: w.lv, old, now, moves: newMovesAt(w, w.lv) });
  }
  if (w.lv >= maxLv()) w.xp = xpFor(w.lv);
  return ups;
}
const canEvolve = w => w.st < 2 && w.lv >= EVO_LV[w.st];
const canBranch = w => !w.br && !w.fus && !w.ley && w.lv >= EVO_LV[0];
function evolve(w, branch) {                          // por nivel o por mineral
  const r = maxHp(w); if (branch) setBranch(w, branch);
  if (w.st < 2 && (canEvolve(w) || branch)) w.st++;
  const m = maxHp(w); if (w.hp > 0) w.hp = Math.min(m, w.hp + Math.max(0, m - r));
  if (!branch) return [];
  const opts = learnset(w).filter(x => MOVES[x[1]].t === w.t[1] && MOVES[x[1]].src === 'type' && x[0] <= w.lv && MOVES[x[1]].p && !w.mv.some(q => q.id === x[1]));
  return opts.length ? [opts[opts.length - 1][1]] : [];
}
/* Fusión: dos armas del mismo tipo, en su forma final y de distinto elemento, se vuelven una de dos elementos.
   Esa arma siempre se empuña sola: tiene las ventajas de pelear con una, y ya no se puede separar.
   En la partida plus, dos ya fusionadas del mismo tipo vuelven a unirse: cuatro almas. Las legendarias no se funden nunca. */
const fusionable = w => w.st === 2 && !w.ley && (!w.fus || w.fus === 1 && !!G?.plus);
const hacenPareja = (a, b) => a !== b && fusionable(a) && fusionable(b) && a.f === b.f && (a.fus || 0) === (b.fus || 0) && (a.fus ? new Set([...a.t, ...b.t]).size > 2 : a.t[0] !== b.t[0]);
function fusiona(a, b) {
  const lv = Math.max(a.lv, b.lv), w = mkWeapon(a.f, a.t[0], lv, { st: 2, relic: a.relic || b.relic });
  w.xp = Math.max(a.xp, b.xp); w.t = a.fus ? [...new Set([a.t[0], b.t[0], a.t[1], b.t[1]])] : [a.t[0], b.t[0]]; w.fus = a.fus ? 2 : 1; if (a.fus && (a.tp || b.tp)) w.tp = Math.max(a.tp || 0, b.tp || 0); w.iv = a.iv.map((v, i) => Math.max(v, b.iv[i]));
  w.mv = defaultMoves(w).map(id => ({ id, pp: MOVES[id].pp })); w.hp = maxHp(w); return w;
}
/* Cuántas manos pide cada arma. Las de una mano se combinan entre ellas y con el escudo; la lanza, solo con el escudo;
   las de dos manos, las fusionadas y las legendarias van solas. La regla vale igual para el jugador y para sus rivales. */
const DOS_MANOS = ['mandoble', 'mazo', 'guadana', 'arco', 'baston'];
const vaSola = w => !!(w.fus || w.ley) || DOS_MANOS.includes(w.f);
const caben = (a, b) => !!a && !!b && a !== b && !vaSola(a) && !vaSola(b) && (a.f === 'escudo') + (b.f === 'escudo') < 2 && (a.f !== 'lanza' && b.f !== 'lanza' || a.f === 'escudo' || b.f === 'escudo');
const acomoda = (a, b) => b && a.f === 'escudo' ? [b, a] : [a, b || null];   // el escudo va siempre en la izquierda
const manosDe = w => w.fus || w.ley ? 'Va sola' : DOS_MANOS.includes(w.f) ? 'A dos manos' : w.f === 'escudo' ? 'De apoyo' : w.f === 'lanza' ? 'Con escudo' : 'De una mano';
const porQueSola = w => w.fus ? 'Un arma fusionada siempre va sola' : w.ley ? 'Una leyenda siempre va sola' : DOS_MANOS.includes(w.f) ? `${FAM[w.f].n}: pide las dos manos` : '';
/* Lo que se lleva en las manos: la primera del cinturón y la siguiente que la pueda acompañar */
function empunadas(ws, manos) { const a = ws[0]; if (!a) return [a, null]; return acomoda(a, manos > 1 ? ws.find(w => caben(a, w)) : null); }
const aUna = () => !!G.arsenal[0] && !empunadas(G.arsenal, G.manos)[1];   // el jugador pelea con una sola arma
/* Cómo saca sus armas un rival: en orden, de dos en dos cuando se puede */
function tandas(ws, n) { const r = []; for (let i = 0; i < ws.length; i++) r.push(n > 1 && caben(ws[i], ws[i + 1]) ? acomoda(ws[i], ws[++i]) : [ws[i], null]); return r; }
function repair(w) { w.hp = maxHp(w); w.sta = null; w.staN = 0; w.mv.forEach(m => m.pp = MOVES[m.id].pp); }
const xpRatio = w => w.lv >= maxLv() ? 1 : clamp((w.xp - xpFor(w.lv)) / (xpFor(w.lv + 1) - xpFor(w.lv)), 0, 1);
const catchRate = w => [.5, .34, .22][w.st] * (w.f === 'escudo' ? .85 : 1);

/* Aceite de Éter sobre un arma. Devuelve texto o null si no tiene efecto */
function applyCure(w, it) {
  if (!it.pp || w.mv.every(m => m.pp >= MOVES[m.id].pp)) return null; w.mv.forEach(m => m.pp = Math.min(MOVES[m.id].pp, m.pp + it.pp)); return `Las técnicas de ${wName(w)} recuperaron usos.`;
}
