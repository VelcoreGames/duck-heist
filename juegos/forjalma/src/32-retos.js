/* ============================================================
   MÓDULO 32 · RETOS: dificultad que se cambia cuando quieras,
   reintentar un duelo sin castigo y Hazañas con premio.
   ============================================================ */
const DIFIC = [
  { n: 'Historia', d: 'Te quitan menos y aguantan menos. Para disfrutar el cuento.' },
  { n: 'Normal', d: 'Como se pensó el juego.' },
  { n: 'Leyenda', d: 'Pegan y aguantan más, pero los duelos pagan mitad más de oro.' }
];
const DURACION = ['No', 'Rápido', 'Máximo'], ATIEMPO = ['Automático', 'Normal', 'Fácil'];

/* Lo que tenías antes del duelo: si lo repites, regresa tal cual */
const fotoDuelo = () => ({ bag: { ...G.bag }, pp: new Map([...G.arsenal, ...G.box].map(w => [w, w.mv.map(m => ({ ...m }))])) });
function vuelveDuelo(f, foe) { G.bag = { ...f.bag }; for (const [w, mv] of f.pp) w.mv = mv.map(m => ({ ...m })); for (const w of foe) repair(w); G.vida = 1; }
/* Después de perder: true si quiere otra vez */
async function otraVez(tr, foe, n) {
  const c = n === 1 && consejo(tr, foe); if (c) await say(c);
  for (; ;) {
    const o = ['Intentarlo otra vez', 'Cambiar armas'], baja = n > 1 && G.dif > 0; if (baja) o.push(`Bajar a ${DIFIC[G.dif - 1].n}`); o.push('Volver al yunque');
    const i = await choose(n > 1 ? `Van ${n} intentos. Cada uno enseña algo. ¿Qué haces?` : '¿Qué haces? Si lo intentas otra vez, recuperas tu vida y lo que gastaste.', o, { otra: 1, cancel: o.length - 1 });
    if (i === 1) { await run(new ArsenalScene()); continue; } if (baja && i === 2) { G.dif--; Toast.add(`Dificultad: ${DIFIC[G.dif].n}`); return true; } return i === 0;
  }
}

/* ---------- Hazañas: tres grados por lo que ya haces al jugar; el premio llega solo ---------- */
const HAZANAS = [
  { id: 'doma', n: 'Voz que amansa', d: 'armas domadas', v: () => G.count.caught, m: [5, 25, 60], p: ['sello_t', 'sello_m', 'sello_m'] },
  { id: 'gana', n: 'Paso firme', d: 'combates ganados', v: () => G.count.won, m: [25, 120, 400], p: ['kit2', 'kit3', 'drusa'] },
  { id: 'perfecto', n: 'Pulso de herrero', d: 'golpes o defensas perfectas', v: () => G.count.perf, m: [10, 60, 250], p: ['aceite', 'chispa', 'drusa'] },
  { id: 'reaccion', n: 'Alquimia de guerra', d: 'reacciones provocadas', v: () => G.count.reac, m: [5, 40, 120], p: ['pano', 'acero', 'mithril'] },
  { id: 'duo', n: 'Dos aceros, un grito', d: 'combinados y golpes maestros', v: () => G.count.duo, m: [5, 50, 200], p: ['kit2', 'acero', 'drusa'] },
  { id: 'orbes', n: 'El camino de los diez', d: 'orbes recuperados', v: () => emblems(), m: [3, 7, 10], p: ['kit3', 'chispa', 'zaahita'] },
  { id: 'formas', n: 'Memoria del Códice', d: 'formas en el Códice', v: () => dexCount(2), m: [15, 50, 120], p: ['sello_t', 'sello_m', 'zaahita'] },
  { id: 'ayuda', n: 'Nadie se queda solo', d: 'encargos cumplidos', v: () => Object.keys(QUESTS).filter(k => G.flags['q_' + k] === 2).length, m: [5, 15, 30], p: ['kit2', 'mithril', 'drusa'] },
  { id: 'perdona', n: 'Manos abiertas', d: 'Juramentados perdonados', v: () => Object.keys(G.flags).filter(k => k.startsWith('perdon_') && G.flags[k]).length, m: [1, 4, 8], p: ['chispa', 'drusa', 'zaahita'] },
  { id: 'evo', n: 'El acero cambia', d: 'evoluciones', v: () => G.count.evo, m: [3, 12, 30], p: ['acero', 'mithril', 'drusa'] },
  { id: 'forja', n: 'Oficio del abuelo', d: 'armas forjadas', v: () => G.count.forged, m: [2, 8, 20], p: ['hierro', 'acero', 'mithril'] },
  { id: 'nara', n: 'Cita con Nara', d: 'duelos del día ganados', v: () => G.duelo.ganados, m: [1, 7, 30], p: ['sello_t', 'chispa', 'drusa'] }
];
const GRADO = ['Bronce', 'Plata', 'Oro'], GRADO_C = ['#c07840', '#b8c4d0', '#f0c040'], GRADO_ORO = [300, 1200, 4000];
const Hazanas = {
  grado: h => G.haz[h.id] || 0,
  /* entrega lo que ya se cumplió; una partida vieja recibe todo junto */
  revisa() {
    if (!G?.haz || !G.arsenal.length) return []; const l = [];
    for (const h of HAZANAS) { let g = this.grado(h); const v = h.v(); while (g < 3 && v >= h.m[g]) { addItem(h.p[g]); G.gold += GRADO_ORO[g]; l.push(`${h.n}, ${GRADO[g]}`); g++; } G.haz[h.id] = g; }
    if (l.length) { sfx('catch'); if (l.length < 3) for (const t of l) Toast.add(`Hazaña: ${t}`); else Toast.add(`${l.length} hazañas cumplidas: míralas en Portador`); } return l;
  }
};
class HazanasScene {
  constructor() { this.list = new List({ items: HAZANAS, onPick: () => { }, onBack: () => this.done(), render: (h, x, y, w, rh, sel) => {
    if (sel) { box(x, y, w, rh, '#40301e'); cursor(x + 3, y + (rh - 11) / 2); } const g = Hazanas.grado(h), ty = y + (rh - 11) / 2, v = h.v(), m = h.m[Math.min(g, 2)], r = g > 2 ? 'Completa' : `${Math.min(v, m)}/${m}`;
    for (let i = 0; i < 3; i++) { box(x + 13 + i * 9, ty + 2, 7, 7, '#141118'); box(x + 14 + i * 9, ty + 3, 5, 5, i < g ? GRADO_C[i] : '#3a3540'); } text(fit(h.n, w - 54 - textW(r)), x + 43, ty, g > 2 ? '#a8a098' : INK); textR(r, x + w - 6, ty, g > 2 ? '#48a060' : '#a05020', SH_D);
  } }); }
  key(a) { this.list.key(a); }
  draw() {
    menuBg('Hazañas', '#a07830'); backBtn(this); const w = Math.min(View.W - 10, 320), x = (View.W - w) / 2, ph = 44, rh = View.touch ? 20 : 17, vis = Math.min(HAZANAS.length, Math.floor((View.H - 24 - ph - 20) / rh)), h = this.list.items[this.list.cur], g = Hazanas.grado(h);
    win(x, 21, w, vis * rh + 14); this.list.rh = rh; this.list.draw(x + 7, 28, w - 14, vis * rh); const y = View.H - ph - 3; win(x, y, w, ph);
    text(fit(`${h.v()} ${h.d}`, w - 22), x + 11, y + 8); text(fit(g > 2 ? 'Ya tienes los tres grados.' : `${GRADO[g]}: ${ITEMS[h.p[g]].n} y ${GRADO_ORO[g]} de oro`, w - 22), x + 11, y + 22, '#a05020', SH_D);
  }
}
