/* ============================================================
   MÓDULO 4 · MOTOR DE COMBATE: guerrero contra guerrero
   Cada bando es UN peleador con una vida y un turno. Las armas que
   empuña (una o dos) dan sus técnicas, sus números y sus debilidades.
   Lógica pura: resuelve turnos y emite una lista de eventos que
   la interfaz anima después. No dibuja nada (se prueba en Node).
   ============================================================ */
const IMMUNE = { mito: 'maldicion', fuego: 'quemadura', natura: 'toxina', rayo: 'paralisis', hielo: 'escarcha', tierra: 'fractura', luz: 'maldicion', sombra: 'maldicion' };
/* tipos de lo que se empuña: ahí están las debilidades */
const tiposDe = d => [...new Set(d.filter(Boolean).flatMap(w => w.t))];
const immuneTo = (g, s) => tiposDe(g.d).some(t => IMMUNE[t] === s);

/* De qué clase es cada familia (para saber qué se puede contraatacar) */
const oficio = f => FILO.includes(f) ? 'filo' : PESADO.includes(f) || f === 'guanteletes' ? 'peso' : f === 'escudo' || f === 'lanza' ? 'guardia' : 'arte';
/* Estilo: lo que da cada pareja. contra: devuelve golpes; extra: un golpe de más; rompe: el hacha baja la defensa; remate: pegar con el puño después del arma */
const ESTILOS = {
  falange: { n: 'Falange', d: 'Más defensa; a veces devuelves el golpe', k: { def: 1, res: 1 }, contra: 15 },
  escudo: { n: 'Arma y escudo', d: 'Más defensa; a veces devuelves el golpe', k: { def: 1, res: 1 }, contra: 16 },
  veloz: { n: 'Danza de filos', d: 'Más velocidad; a veces das un golpe de más', k: { vel: 1.1, atq: 1.1 }, extra: 28 },
  quiebre: { n: 'Quiebre y puño', d: 'El hacha rompe la defensa y el puño remata', k: { atq: 1.17 }, rompe: 35, remate: 1.2 },
  hacha: { n: 'Corte y quiebre', d: 'El hacha a veces rompe la defensa', k: { atq: 1.14 }, rompe: 35 },
  puno: { n: 'Acero y puño', d: 'El puño remata más fuerte después del arma', k: { atq: 1.18, vel: 1.05 }, remate: 1.3 },
  filos: { n: 'Doble filo', d: 'Más ataque y velocidad', k: { atq: 1.16, vel: 1.06 } }
};
const estiloDe = (a, b) => {
  if (!a || !b) return null; const t = f => a.f === f || b.f === f;
  return ESTILOS[t('escudo') ? t('lanza') ? 'falange' : 'escudo' : AGIL.includes(a.f) && AGIL.includes(b.f) ? 'veloz' : t('hacha') ? t('guanteletes') ? 'quiebre' : 'hacha' : t('guanteletes') ? 'puno' : 'filos'];
};
/* GRANDE: lo que gana de más un arma que pide las dos manos */
const UNA = { atq: 1.2, def: 1.12, vel: 1.06, cubre: .3 }, GRANDE = { mazo: 1.12, mandoble: 1.13, guadana: 1.07, arco: 1.09, baston: .9, espada: 1.08, katana: 1.1, dagas: 1.08, hacha: 1.18, guanteletes: 1.15, lanza: 1.06, def: 1.05 }, DOS = { def: .97, cubre: .45, resuena: 1.2, cadena: 1.25, alterna: 1.1 };

/* Fusiones: el ataque combinado de cada pareja de elementos */
const FUSION = {
  'forja+fuego': 'Acero al Rojo', 'agua+forja': 'Temple Profundo', 'forja+natura': 'Raíz de Hierro', 'forja+rayo': 'Pararrayos', 'forja+hielo': 'Yunque Helado', 'forja+tierra': 'Veta Madre', 'forja+viento': 'Vendaval de Hojas', 'forja+luz': 'Acero Consagrado', 'forja+sombra': 'Hierro Maldito',
  'agua+fuego': 'Niebla Hirviente', 'fuego+natura': 'Incendio Voraz', 'fuego+rayo': 'Plasma', 'fuego+hielo': 'Choque Térmico', 'fuego+tierra': 'Erupción', 'fuego+viento': 'Tornado de Fuego', 'fuego+luz': 'Llamarada Solar', 'fuego+sombra': 'Fuego Fatuo',
  'agua+natura': 'Pantano Vivo', 'agua+rayo': 'Mar Electrizado', 'agua+hielo': 'Iceberg', 'agua+tierra': 'Alud de Lodo', 'agua+viento': 'Tifón', 'agua+luz': 'Marea Sagrada', 'agua+sombra': 'Fosa Abisal',
  'natura+rayo': 'Zarza Eléctrica', 'hielo+natura': 'Flor de Escarcha', 'natura+tierra': 'Bosque Despierto', 'natura+viento': 'Tormenta de Espinas', 'luz+natura': 'Primavera Eterna', 'natura+sombra': 'Jardín Marchito',
  'hielo+rayo': 'Aurora Rota', 'rayo+tierra': 'Magnetita', 'rayo+viento': 'Ojo de Tormenta', 'luz+rayo': 'Relámpago Divino', 'rayo+sombra': 'Trueno Negro',
  'hielo+tierra': 'Glaciar', 'hielo+viento': 'Ventisca Cortante', 'hielo+luz': 'Prisma Helado', 'hielo+sombra': 'Invierno Sin Fin',
  'tierra+viento': 'Tormenta de Arena', 'luz+tierra': 'Pilar del Alba', 'sombra+tierra': 'Tumba Abierta', 'luz+viento': 'Alas del Cielo', 'sombra+viento': 'Susurro Letal', 'luz+sombra': 'Eclipse Total',
  'forja+mito': 'Acero de Cantar', 'fuego+mito': 'Fuego Robado a los Dioses', 'agua+mito': 'Diluvio Antiguo', 'mito+natura': 'Jardín Prohibido', 'mito+rayo': 'Ocaso de los Dioses', 'hielo+mito': 'Invierno del Lobo', 'mito+tierra': 'Espalda del Titán', 'mito+viento': 'Caballo Alado', 'luz+mito': 'Carro del Sol', 'mito+sombra': 'Barca del Olvido'
};
const RESONANCIA = { forja: 'Coro de Acero', fuego: 'Corazón de Volcán', agua: 'Marea Gemela', natura: 'Selva Voraz', rayo: 'Doble Relámpago', hielo: 'Era de Hielo', tierra: 'Quiebra Mundos', viento: 'Huracán Gemelo', luz: 'Doble Amanecer', sombra: 'Noche Absoluta', mito: 'Dos Leyendas, un Canto' };
const MAESTRO = { espada: 'Corte del Soberano', katana: 'Un Solo Corte', dagas: 'Beso Mortal', guadana: 'Siega de Almas', hacha: 'Hendir la Tierra', mazo: 'Caída del Titán', mandoble: 'Fin de Dragones', guanteletes: 'Puño del Coloso', lanza: 'Lanza del Cielo', escudo: 'Baluarte Aplastante', arco: 'Flecha del Destino', baston: 'Verbo Primordial' };
const HUELLA = { forja: { dn: { def: 1 } }, fuego: { st: 'quemadura' }, agua: { dn: { vel: 1 } }, natura: { drain: .3 }, rayo: { st: 'paralisis' }, hielo: { st: 'escarcha' }, tierra: { st: 'fractura' }, viento: { crit: 30 }, luz: { dn: { pre: 1 } }, sombra: { st: 'maldicion' }, mito: { dn: { atq: 1, mag: 1 } } };
const IMPETU = 3;
/* Reacciones: un estado deja marcado al otro y cierto elemento lo revienta. Son seis, una por estado, y gastan el estado */
const REACCION = { quemadura: ['agua', 'Vapor'], escarcha: ['fuego', 'Deshielo'], toxina: ['fuego', 'Combustión'], paralisis: ['forja', 'Sobrecarga'], fractura: ['viento', 'Erosión'], maldicion: ['luz', 'Exorcismo'] }, REACCION_K = [1.35, 1.15];   // la tuya y la del rival
const reaccionDe = (sta, m) => { const r = sta && m.p && REACCION[sta]; return r && (m.t === r[0] || m.t2 === r[0] || m.ts?.includes(r[0])) ? r[1] : null; };
/* A tiempo: [nada, bien, perfecto] al pegar y al recibir */
const TINO = { pega: [1, 1.08, 1.15], para: [1, .88, .75] };
/* Dificultad: cuánto te pegan y cuánto aguanta el rival */
const DIF = [{ pega: .7, vida: .8 }, { pega: 1, vida: 1 }, { pega: 1.2, vida: 1.15 }];
/* Todo lo que cambia según lo que lleves en las manos */
const _modo = new Map();
function modoDe(a, b) {
  if (!a) [a, b] = [b, null]; if (!a) return null; const key = [a, b].map(w => w ? w.f + w.t + (w.fus || '') + (w.ley || '') : '').join('|'); let r = _modo.get(key); if (r) return r;
  if (!b && a.fus) {
    const [p, q] = a.t, cu = a.fus > 1, fx = { brk: 1, crit: cu ? 20 : 15 }; for (const t of a.t) { const h = HUELLA[t]; if (h.st) { if (!fx.st) fx.st = [h.st, 50]; else if (!fx.st2) fx.st2 = [h.st, 50]; } if (h.dn) { fx.dn = { ...fx.dn, ...h.dn }; fx.dnc = 100; } if (h.drain) fx.drain = h.drain; if (h.crit) fx.crit += h.crit; }
    r = { k: 'una', almas: cu ? 2 : 1, n: cu ? 'Arma de Cuatro Almas' : 'Arma de Dos Almas', d: `${cu ? 'Hasta cuatro elementos' : 'Dos elementos'} en un solo acero: golpes +${Math.round((UNA.atq - 1) * 100)}% y mejor defensa.`, duo: { id: 'duo', n: cu ? CATACLISMO[a.f] : FUSION[[p, q].sort().join('+')], c: 'mejor', p: cu ? 150 : 125, a: 95, pp: 1, t: p, t2: q, ...(cu ? { ts: a.t } : {}), src: 'duo', fx } };
  } else if (!b && a.ley) {
    const Y = LEY[a.ley], h = HUELLA[Y.t2], fx = { brk: 1, crit: 20 + (h.crit || 0), ...(h.st ? { st: [h.st, 50] } : {}), ...(h.dn ? { dn: h.dn, dnc: 100 } : {}), ...(h.drain ? { drain: h.drain } : {}) };
    r = { k: 'una', ley: 1, n: 'Una leyenda a solas', d: `Golpes +${Math.round((UNA.atq - 1) * 100)}%, mejor defensa y su propio golpe final.`, duo: { id: 'duo', n: Y.grito, c: 'mejor', p: 128, a: 95, pp: 1, t: 'mito', t2: Y.t2, src: 'duo', fx } };
  } else if (!b) {
    const G2 = DOS_MANOS.includes(a.f); r = { k: 'una', g2: G2, atq: UNA.atq * (GRANDE[a.f] || 1), n: G2 ? 'A dos manos' : 'Una sola arma', d: `Golpes +${Math.round((UNA.atq * (GRANDE[a.f] || 1) - 1) * 100)}%, mejor defensa y menos debilidades.`, duo: { id: 'duo', n: MAESTRO[a.f], c: 'mejor', p: 115, a: 95, pp: 1, t: a.t[0], src: 'duo', fx: { brk: 1, crit: 15 } } };
  } else {
    const c = a.t.find(t => b.t.includes(t)), par = c ? [c, c] : [a.t[0], b.t[0]], fx = { crit: 0 }, es = estiloDe(a, b);
    for (const t of new Set(par)) { const h = HUELLA[t]; if (h.st) { if (fx.st) fx.st2 = [h.st, 50]; else fx.st = [h.st, c ? 70 : 50]; } if (h.dn) { fx.dn = { ...fx.dn, ...h.dn }; fx.dnc = 100; } if (h.drain) fx.drain = h.drain * (c ? 1.5 : 1); if (h.crit) fx.crit += h.crit; }
    if (!fx.crit) delete fx.crit;
    r = { k: c ? 'resonancia' : 'sinergia', t: c, es, gem: a.f === b.f, n: c ? `Resonancia de ${TYPES[c].n}` : `Sinergia ${TYPES[par[0]].n} y ${TYPES[par[1]].n}`,
      d: c ? `Tus ataques de ${TYPES[c].n} pegan +20% y dejan estados más seguido.` : 'Alterna las manos: cada cambio de mano pega +25%.',
      duo: { id: 'duo', n: c ? RESONANCIA[c] : FUSION[par.slice().sort().join('+')], c: 'mejor', p: c ? 125 : 120, a: 95, pp: 1, t: par[0], t2: c ? undefined : par[1], src: 'duo', fx } };
  }
  if (_modo.size > 400) _modo.clear(); _modo.set(key, r); return r;
}
/* Vida del guerrero: la dan sus dos armas más resistentes, las empuñe o no */
const vidaMax = (ws, k = 1) => { const l = ws.map(maxHp).sort((a, b) => b - a), m = l.length > 1 ? (l[0] + l[1]) / 2 : l[0] || 20; return Math.round(m * 2.7 * k); };
/* Un rival con más armas aguanta más: saca las siguientes al perder parte de su vida */
const AGUANTE = [1, 1, 1.05, 1.1, 1.2];

/* EXP por arma vencida. Las cinco del cinturón suben casi a la par, para llegar juntas al nivel 100 */
const GANA = 7, GANA_PLUS = 1.55;   // en la partida plus hay 210 niveles por delante con los mismos rivales

/* maneras de librarse del golpe único de un jefe: c = lo que hiciste desde el aviso, q = parte de su vida que le quitaste */
const SALIDA = {
  golpe: (c, d, g, q) => q >= .17, golpazo: (c, d, g, q) => q >= .25, duo: c => c.duo > 0, eficaz: c => c.ef > 0, tipo: (c, d, g, q, J) => c.ts.some(t => J.tipos.includes(t)),
  cubre: (c, d) => !!(d.v.cubre || d.v.protect), quieto: c => !c.n, sinacero: c => !c.fis, armas: c => c.armas > 0, cura: c => c.cura > 0, sano: (c, d) => d.hp >= d.mx * .7, vacio: (c, d) => !d.imp, estado: (c, d, g) => !!g.sta
};
class Battle {
  /* o: {wild, mine:[armas], foe:[armas], manos:1|2, vida:0..1, foeManos, foeName, foeK, ai:0|1|2, heals, bag} */
  constructor(o) {
    this.o = o; this.wild = !!o.wild; this.ai = o.ai ?? (o.wild ? 0 : 1); this.heals = o.heals || 0; this.bag = o.bag || {};
    this.dif = DIF[o.dif ?? 1]; this.tino = 0; this.ev = []; this.over = null; this.turnN = 0; this.runs = 0; this.captured = []; this.beaten = []; this.chispa = 0;
    const fm = o.foeManos || 2, ts = tandas(o.foe, fm), F = this.wild ? 1 : Math.max(ts.length, o.evol?.length || 0);   // con menos armas que formas, cambia él y no el arma
    const lado = (ws, s, m, k, v) => { const mx = vidaMax(ws, k); return { s, belt: ws.slice(), d: empunadas(ws, m), mx, hp: Math.max(1, Math.round(mx * v)), sg: {}, v: {}, sta: null, staN: 0, imp: 0, ult: -1, usadas: new Set() }; };
    this.g = [lado(o.mine, 0, o.manos || 2, 1, o.vida ?? 1), lado(o.foe, 1, fm, (AGUANTE[Math.ceil(o.foe.length / fm) - 1] || 2) * (o.foeK || 1) * this.dif.vida, 1)];
    Object.assign(this.g[1], { fases: F, fase: 0, tandas: ts, cuenta: 0 }); if (!this.wild) this.g[1].d = ts[0].slice(); this.mark();
    this.jefe = o.jefe || null; this.g[1].jt = 1;      // turnos que faltan para que el jefe avise su golpe único
  }
  /* --- consultas --- */
  ok(g) { return g.hp > 0; }
  /* un rival que evoluciona no cae antes de enseñar todo lo que trae: su vida no baja de la siguiente parte */
  suelo(g) { return this.o.evol && g.s && g.fase < g.fases - 1 ? Math.floor(g.mx * (1 - (g.fase + 1) / g.fases)) : 0; }
  modo(s) { return modoDe(...this.g[s].d); }
  nm(g) { return g.s ? (this.wild ? 'El Errante' : this.o.foeName) : this.o.name || 'Tu guerrero'; }
  mark() { for (const g of this.g) for (const w of g.d) if (w) g.usadas.add(w); }
  emit(k, d = {}) { this.ev.push({ k, ...d }); }
  msg(text) { this.emit('msg', { text }); }
  flush() { const e = this.ev; this.ev = []; return e; }

  /* w = arma con la que se golpea; sin ella (defensa, velocidad) cuentan las dos manos */
  stat(g, k, o = {}) {
    let s = g.sg[k] || 0; if (o.noNeg && s < 0) s = 0; if (o.noPos && s > 0) s = 0;
    const l = g.d.filter(Boolean), m = modoDe(...g.d); let v = o.w ? baseStat(o.w, k) : l.reduce((x, w) => x + baseStat(w, k), 0) / l.length;
    v *= s >= 0 ? (2 + s) / 2 : 2 / (2 - s); if (m.es && m.es.k[k]) v *= m.es.k[k];
    if (k === 'def' || k === 'res') v *= m.k === 'una' ? UNA.def * (m.g2 ? GRANDE.def : 1) : DOS.def;
    if (k === 'vel') { v *= m.k === 'una' ? UNA.vel : 1; v *= g.sta === 'paralisis' ? .5 : g.sta === 'escarcha' ? .3 : 1; }
    if (k === 'atq' && g.sta === 'quemadura') v *= .65;
    if (k === 'def' && g.sta === 'fractura') v *= .65;
    return Math.max(1, v);
  }
  moveOf(g, h, i) { const m = g.d[h]?.mv[i]; return m && m.pp > 0 ? MOVES[m.id] : MOVES.embate; }
  sinUsos(g, h) { return g.d[h].mv.every(m => m.pp <= 0); }
  noPP(g) { return g.d.every((w, h) => !w || this.sinUsos(g, h)); }
  /* el ataque combinado usa la mejor mano y el mejor de sus dos caminos (físico o éter) */
  duo(g) { const m = modoDe(...g.d); let b = null; for (const w of g.d) if (w) for (const c of ['fis', 'mag']) { const v = baseStat(w, c === 'fis' ? 'atq' : 'mag'); if (!b || v > b.v) b = { v, w, c }; } return { w: b.w, m: { ...m.duo, c: b.c } }; }
  /* eficacia contra lo que el otro empuña */
  eficacia(m, w, d) {
    const T = tiposDe(d.d), e = t => clamp(typeMult(t, T), .5, 2), mx = Math.max(...(m.ts || [m.t, m.t2]).filter(Boolean).map(e)), eff = d.d.some(w => w?.fus > 1) ? Math.min(1, mx) : mx;   // cuatro almas se cubren entre sí: nada les pega de más
    return { eff, tri: m.c === 'fis' ? clamp(d.d.filter(Boolean).reduce((x, q) => x * famMult(w.f, q.f), 1), .8, 1.25) : 1 };
  }
  damage(a, d, m, w, h, o = {}) {
    const fis = m.c === 'fis', A = m.fx.useDef ? baseStat(w, 'def') * (1 + .5 * clamp(a.sg.def || 0, 0, 4)) : this.stat(a, fis ? 'atq' : 'mag', { w, noNeg: o.crit });
    const D = this.stat(d, fis ? 'def' : 'res', { noPos: o.crit || m.fx.pierce }), M = modoDe(...a.d), f = m.fx;
    let x = (2 * w.lv / 5 + 2) * m.p * A / D / 50 + (f.hits ? 1 : 2); const { eff, tri } = this.eficacia(m, w, d); x *= eff * tri;
    if (w.t.includes(m.t) || m.t2) x *= 1.2;                 // afinidad
    if (fis && w.t.includes('forja')) x *= 1.1;              // pasiva de Forja Pura
    if (M.k === 'una') x *= M.atq || UNA.atq;
    if (M.k === 'resonancia' && m.t === M.t) x *= DOS.resuena;
    if (h >= 0 && a.ult >= 0 && a.ult !== h) x *= M.k === 'sinergia' ? DOS.cadena : M.k === 'resonancia' ? DOS.alterna : 1;   // cambio de mano
    if (M.es?.remate && h >= 0 && a.ult >= 0 && a.ult !== h && w.f === 'guanteletes') x *= M.es.remate;
    if (a.s) x *= this.dif.pega * (this.o.foeF || 1); if (reaccionDe(d.sta, m)) x *= REACCION_K[a.s];
    if (a.s && this.wild) x *= .8;                           // los Errantes pegan más suave que un Portador
    if (o.crit) x *= 1.5;
    if (f.all && d.d[0] && d.d[1]) x *= 1.25;                // el barrido castiga a quien lleva dos armas
    if (d.v.cubre && !f.brk && !f.noLine) x *= d.d[1] && d.d[0] ? DOS.cubre : UNA.cubre;
    if (f.vsDef && d.d.some(q => q && (q.f === 'escudo' || q.f === 'lanza'))) x *= f.vsDef;
    if (f.agile && d.d.some(q => q && (AGIL.includes(q.f) || q.t.includes('viento')))) x *= f.agile;
    if (f.exec && d.hp <= d.mx / 2) x *= f.exec;
    if (f.risk && d.sta === 'maldicion') x *= f.risk;
    return { x: Math.max(1, Math.floor(x * (o.r ?? 1))), eff, tri };
  }
  hitChance(a, d, m) {
    if (!m.a) return 100; const s = clamp((a.sg.pre || 0) - (d.sg.eva || 0), -5, 5), l = d.d.filter(Boolean);
    return m.a * (s >= 0 ? (3 + s) / 3 : 3 / (3 - s)) - l.reduce((x, w) => x + FAM[w.f].ev, 0) / l.length;
  }

  /* --- turno completo: una orden por guerrero --- */
  turn(act) { for (const _ of this.pasos(act)) this.tino = 0; return this.flush(); }
  /* lo mismo, pero se detiene justo antes de cada golpe ({ g, m }): ahí la interfaz puede poner `tino` (0, 1 o 2) según qué tan a tiempo fue */
  *pasos(act) {
    this.turnN++; const q = [];
    for (const g of this.g) {
      g.v.protect = g.v.counter = g.v.flinch = g.v.cubre = false; const a = g.s ? this.think(g) : g.sueno ? { type: 'duerme' } : act; if (!a) continue;
      const pr = { run: 12, armas: 10, item: 9, heal: 9, cubre: 8, duo: 0, duerme: 12, jefe: -20 }[a.type] ?? (this.moveOf(g, a.h, a.mi).fx.prio || 0);
      q.push({ g, a, pr, v: this.stat(g, 'vel') * (.92 + rnd() * .16) });
    }
    q.sort((x, y) => y.pr - x.pr || y.v - x.v);
    for (const { g, a } of q) { if (this.over) break; if (this.ok(g)) yield* this.exec(g, a); }
    if (!this.over) this.endTurn();
  }
  *exec(g, a) {
    if (a.type === 'run') return this.tryRun();
    if (a.type === 'armas') return this.empuna(g, a.d);
    if (a.type === 'item') return this.useItem(g, a);
    if (a.type === 'heal') { this.heals--; this.msg(`¡${this.nm(g)} usó un Kit Maestro!`); return this.heal(g, .25); }
    if (a.type === 'cubre') { g.v.cubre = true; this.emit('cubre', { u: g }); this.msg(`${this.nm(g)} se cubre y junta Ímpetu.`); return this.impulso(g, 1); }
    if (a.type === 'duerme') { g.sueno = 0; this.emit('duerme', { u: g }); return this.msg(`${this.nm(g)} no abre los ojos.`); }
    if (g.v.flinch && g.carga) this.sueltaCarga(g, 2);
    if (g.v.flinch) return this.msg(`¡${this.nm(g)} quedó en aturdimiento y no pudo actuar!`);
    if (g.sta === 'paralisis' && chance(22)) { this.emit('sta', { u: g, sta: 'paralisis', pulse: 1 }); return this.msg(`¡La parálisis no deja moverse a ${this.nm(g)}!`); }
    if (g.sta === 'escarcha' && chance(28)) { this.emit('sta', { u: g, sta: 'escarcha', pulse: 1 }); return this.msg(`¡El hielo inmoviliza a ${this.nm(g)}!`); }
    yield* a.type === 'jefe' ? this.golpeUnico(g) : this.useMove(g, a);
  }

  /* --- golpe único de cada jefe (sus datos viven en 44-jefes.js) ---
     Avisa al terminar un turno y en el siguiente, después de ti, lo suelta. `carga` apunta lo que hiciste mientras tanto. */
  tecnica(g) { return [].concat(this.jefe || []).filter(j => (j.fase || 0) <= g.fase).pop() || null; }
  avisa(g) { const J = this.tecnica(g); g.carga = { J, hp: g.hp, n: 0, fis: 0, ts: [], ef: 0, duo: 0, armas: 0, cura: 0 }; this.emit('carga', { u: g, J }); this.msg(J.aviso); this.emit('pista', { u: g, J }); }
  sueltaCarga(g, jt) { g.carga = null; g.jt = jt; this.emit('carga', { u: g, J: null }); }
  *golpeUnico(g) {
    const c = g.carga, J = c.J, d = this.g[0], q = Math.max(0, (c.hp - g.hp) / g.mx), usos = g.usosJ || 0; g.usosJ = usos + 1;
    if (J.sal?.some(s => SALIDA[s](c, d, g, q, J))) {
      this.sueltaCarga(g, 3); this.emit('falla', { u: g, J }); this.msg(J.falla); if (J.imp) this.impulso(d, J.imp); if (J.abre) this.boost(g, J.abre, -1);
      if (J.propio) { const r = Math.max(0, Math.min(g.hp - Math.max(1, this.suelo(g)), Math.round(g.mx * J.propio))); if (r) { g.hp -= r; this.emit('hp', { u: g, hp: g.hp, dm: r }); } } return;
    }
    /* unos golpean con lo suyo; otros, con lo que tú traes en las manos */
    let { w, m: { c: via } } = this.duo(g), t = J.t, t2 = J.t2, p = J.p; if (J.copia) { const o = this.duo(d); w = o.w; via = o.m.c; if (J.copia === 'duo') { t = o.m.t; t2 = o.m.t2; } else t = w.t[0]; }
    if (J.hambre) p += J.hambre * d.imp; if (J.crece) p += J.crece * usos; if (J.espejo) p += Math.min(130, J.espejo * q); if (J.baja) p *= 1 - Math.min(.8, q / J.baja);
    const m = { id: 'jefe', n: J.n, c: via, p: Math.round(p), a: 0, pp: 1, t, t2, src: 'jefe', fx: J.fx || {} };
    if (J.baja && q >= J.baja * .5) this.msg(J.falla); this.msg(`¡${this.nm(g)} desata ${J.n}!`); this.tino = 0; yield { g, m }; this.sueltaCarga(g, 3); this.emit('move', { u: g, m, w, h: -1, duo: false, hostil: true, jefe: J });
    const tot = this.strike(g, d, m, w, -1); this.after(g, m, tot);
    if (tot && this.ok(d)) {
      if (J.hambre && d.imp) { const n = d.imp; this.impulso(d, -n); this.impulso(g, n); this.msg(`¡${this.nm(g)} te quitó el Ímpetu!`); }
      if (J.roba) { let n = 0; for (const k in d.sg) if (d.sg[k] > 0) { g.sg[k] = Math.min(3, (g.sg[k] || 0) + d.sg[k]); d.sg[k] = 0; n++; } if (n) { this.emit('boost', { u: d, up: false }); this.emit('boost', { u: g, up: true }); this.msg(`¡${this.nm(g)} se quedó con tus mejoras!`); } }
      if (J.duerme) { d.sueno = 1; this.msg(`${this.nm(d)} se queda sin fuerzas: los ojos se le cierran.`); }
    }
    if (J.cansa && this.ok(g)) this.boost(g, J.cansa, -1);
    this.sweep();
  }
  impulso(g, n) { const v = clamp(g.imp + n, 0, IMPETU); if (v === g.imp) return; g.imp = v; this.emit('imp', { u: g, imp: v }); }
  *useMove(g, a) {
    const duo = a.type === 'duo'; let w, m, h = a.h ?? 0; if (duo) { if (g.imp < IMPETU) return this.msg('Falta Ímpetu.'); ({ w, m } = this.duo(g)); h = -1; this.impulso(g, -IMPETU); } else { if (!g.d[h]) h = 1 - h; w = g.d[h]; m = this.moveOf(g, h, a.mi); const sl = w.mv[a.mi]; if (sl && m.id !== 'embate') sl.pp--; }
    const f = m.fx, d = this.g[1 - g.s], hostil = !!(m.p || f.st || f.rst); if (d.carga && m.p) { d.carga.n++; if (m.c === 'fis') d.carga.fis++; }
    this.msg(duo ? `¡${this.nm(g)} desata ${m.n}!` : g.s ? `¡${this.nm(g)} usó ${m.n}!` : `¡${m.n} con ${wName(w)}!`); this.tino = 0; if (m.p) yield { g, m }; this.emit('move', { u: g, m, w, h, duo, hostil });
    if (m.p) { const cad = h >= 0 && g.ult >= 0 && g.ult !== h && modoDe(...g.d).k !== 'una', tot = this.strike(g, d, m, w, h); if (tot && cad && modoDe(...g.d).k === 'sinergia') this.emit('cadena', { u: g }); this.after(g, m, tot); if (tot && !duo) this.impulso(g, 1); if (h >= 0) g.ult = h; }
    else this.support(g, m, d);
    this.sweep();
  }
  strike(a, d, m, w, h) {
    const f = m.fx, M = modoDe(...a.d);
    if (d.v.protect) { if (!f.brk) { this.emit('block', { u: d }); this.msg(`¡${this.nm(d)} bloqueó el golpe!`); return 0; } d.v.protect = false; this.msg(`¡La guardia de ${this.nm(d)} se hizo añicos!`); }
    else if (d.v.cubre && f.brk) this.msg('¡El golpe rompe la guardia!');
    if (!chance(this.hitChance(a, d, m))) { this.emit('miss', { u: d }); this.msg(`¡${this.nm(d)} esquivó el ataque!`); return 0; }
    const re = reaccionDe(d.sta, m), tk = TINO[a.s ? 'para' : 'pega'][this.tino];
    const mas = !f.hits && h >= 0 && M.es?.extra && chance(M.es.extra) ? 1 : 0, hits = f.hits ? ri(f.hits[0], f.hits[1]) : 1 + mas; let tot = 0, last, n = 0, anyC = false;
    for (let i = 0; i < hits && this.ok(d) && (!i || d.hp > this.suelo(d)); i++) {
      const crit = chance(critOf(w) + (f.crit || 0) + 12 * (a.sg.crit || 0) + (M.gem ? 8 : 0)); anyC ||= crit;
      last = this.damage(a, d, m, w, h, { crit, r: (.88 + rnd() * .12) * tk * (mas && i ? .5 : 1) }); const dm = Math.max(0, Math.min(last.x, d.hp - this.suelo(d))); d.hp -= dm; tot += dm; n++;
      this.emit('hit', { u: d, a, hp: d.hp, dm, eff: last.eff, crit, t: m.t, c: m.c });
    }
    if (d.carga && tot) { const c = d.carga; c.ts.push(m.t); if (m.t2) c.ts.push(m.t2); if (last.eff > 1) c.ef++; if (m.src === 'duo') c.duo++; }
    if (re && tot) { d.sta = null; d.staN = 0; this.emit('reac', { u: d, n: re, t: REACCION[Object.keys(REACCION).find(k => REACCION[k][1] === re)][0] }); this.emit('sta', { u: d, sta: null }); this.msg(`¡Reacción: ${re}!`); }
    if (anyC) this.msg('¡Golpe crítico!');
    if (last.eff > 1) { this.msg('¡Es súper eficaz!'); if (this.ok(d)) this.impulso(d, 1); } else if (last.eff < 1) this.msg('No es muy eficaz...');
    if (hits > 1) this.msg(`¡Golpeó ${n} ${n === 1 ? 'vez' : 'veces'}!`);
    if (this.ok(d)) {
      const k = M.k === 'resonancia' && m.t === M.t && m.id !== 'duo' ? 1.5 : 1;
      if (f.st && chance(f.st[1] * k)) this.setSta(d, f.st[0]); if (f.st2 && !d.sta && chance(f.st2[1])) this.setSta(d, f.st2[0]);
      if (f.dn && chance(f.dnc || 100)) for (const q in f.dn) this.boost(d, q, -f.dn[q]);
      if (M.es?.rompe && w.f === 'hacha' && tot && !(f.dn?.def) && (d.sg.def || 0) > -4 && chance(M.es.rompe)) this.boost(d, 'def', -1);
      if (f.flinch && chance(f.flinch)) d.v.flinch = true;
    }
    const dev = d.v.counter ? 1.3 : chance(modoDe(...d.d)?.es?.contra || 0) ? .4 : 0;
    if (dev && m.c === 'fis' && tot && this.ok(a) && this.ok(d)) { const r = Math.max(0, Math.min(a.hp - this.suelo(a), Math.max(1, Math.floor(tot * dev)))); a.hp -= r; this.msg(`¡${this.nm(d)} contraataca!`); this.emit('hit', { u: a, a: d, hp: a.hp, dm: r, eff: 1, t: 'forja', c: 'fis' }); }
    return tot;
  }
  after(g, m, tot) {
    const f = m.fx; if (!tot || !this.ok(g)) return;
    if (f.drain) this.heal(g, 0, Math.max(1, Math.floor(tot * f.drain)), 'absorbió vida');
    if (f.recoil) { const r = Math.max(0, Math.min(g.hp - this.suelo(g), Math.max(1, Math.floor(tot * f.recoil)))); g.hp -= r; this.emit('hp', { u: g, hp: g.hp, dm: r }); this.msg(`${this.nm(g)} sufre por el retroceso.`); }
    if (f.selfDn && this.ok(g)) for (const k in f.selfDn) this.boost(g, k, -f.selfDn[k]);
  }
  support(g, m, d) {
    const f = m.fx;
    if (f.protect) { const c = g.v.prot || 0; g.v.prot = this.turnN === g.v.protT + 1 ? c + 1 : 1; g.v.protT = this.turnN; if (g.v.prot > 1 && !chance(100 / (1 << (g.v.prot - 1)))) return this.msg('¡Pero falló!'); g.v.protect = true; this.msg(`${this.nm(g)} levanta una guardia perfecta.`); }
    if (f.taunt) { this.msg(`¡${this.nm(g)} provoca a su rival!`); if (d.imp) { this.impulso(d, -1); this.msg(`${this.nm(d)} perdió Ímpetu.`); } }
    if (f.counter) { g.v.counter = true; this.msg(`${this.nm(g)} espera el golpe...`); }
    for (const up of [f.up, f.upAll]) if (up) for (const k in up) this.boost(g, k, up[k]);
    if (f.cureAll && g.sta) { g.sta = null; g.staN = 0; this.emit('sta', { u: g, sta: null }); this.msg(`${this.nm(g)} quedó sin estados alterados.`); }
    if (f.heal || f.healAll) this.heal(g, (f.heal || f.healAll) * .7);
    if (f.st || f.rst) {
      const s = f.rst ? pick(Object.keys(STATUS)) : f.st[0]; if (d.v.protect) { this.emit('block', { u: d }); return this.msg(`¡${this.nm(d)} bloqueó el efecto!`); }
      if (!chance(this.hitChance(g, d, m))) { this.emit('miss', { u: d }); return this.msg(`¡${this.nm(d)} lo esquivó!`); } this.setSta(d, s, true);
    }
  }
  setSta(g, s, loud) {
    if (g.sta || immuneTo(g, s)) { if (loud) this.msg(g.sta ? `${this.nm(g)} ya sufre un estado alterado.` : `¡Sus armas protegen a ${this.nm(g)} de ${STATUS[s].n}!`); return false; }
    g.sta = s; g.staN = s === 'escarcha' ? ri(2, 4) : 0; this.emit('sta', { u: g, sta: s }); this.msg(`¡${this.nm(g)} ${STATUS[s].on}!`); return true;
  }
  boost(g, k, n) {
    const o = g.sg[k] || 0, v = clamp(o + n, -4, 4); if (v === o) return this.msg(`${STAT_N[k]} de ${this.nm(g)} no puede ${n > 0 ? 'subir' : 'bajar'} más.`);
    g.sg[k] = v; this.emit('boost', { u: g, up: n > 0 }); this.msg(`${STAT_N[k]} de ${this.nm(g)} ${n > 0 ? 'subió' : 'bajó'}${Math.abs(n) > 1 ? ' mucho' : ''}.`);
  }
  heal(g, frac, abs, why) {
    if (!g.s && this.g[1].carga) this.g[1].carga.cura++;
    if (g.sta === 'maldicion') return this.msg(`¡La maldición no deja sanar a ${this.nm(g)}!`); if (g.hp >= g.mx) { if (!abs) this.msg(`${this.nm(g)} ya tiene toda su vida.`); return; }
    const n = Math.max(1, Math.min(g.mx - g.hp, abs || Math.floor(g.mx * frac))); g.hp += n; this.emit('hp', { u: g, hp: g.hp, heal: n }); this.msg(`${this.nm(g)} ${why || 'recuperó vida'}.`);
  }

  /* --- caídas, EXP y final --- */
  sweep() {
    if (this.over) return; const [a, b] = this.g;
    if (a.hp <= 0 && this.bag.chispa > 0 && !this.chispa) { this.chispa = 1; this.bag.chispa--; a.hp = Math.floor(a.mx / 2); a.sta = null; this.emit('sta', { u: a, sta: null }); this.emit('hp', { u: a, hp: a.hp, heal: a.hp }); this.msg('¡Tu Chispa Vital se enciende y te pone de pie!'); }
    for (const g of [b, a]) if (g.hp <= 0 && !g.caido) { g.caido = 1; this.emit('faint', { u: g }); this.msg(g.s && this.wild ? '¡El Errante se deshizo!' : `¡${this.nm(g)} cayó de rodillas!`); }
    if (b.hp <= 0) { this.over = 'win'; for (const w of b.belt) { this.beaten.push(w); this.award(w, b.belt.length); } } else if (a.hp <= 0) this.over = 'lose';
  }
  /* todas las armas del cinturón aprenden; las que empuñaste, más. En el último tramo cada pelea enseña más: un nivel cuesta mucho y quedan pocos rivales */
  award(f, n = 1) {
    const L = f.lv, base = GANA * (G?.plus ? GANA_PLUS : 1) * STAGE_K[f.st] * L * (L > 66 ? 1.3 + (L - 66) * .1 : 1) * (this.wild ? n > 1 ? .7 : 1 : 1.5), part = this.g[0].usadas, div = Math.sqrt(part.size || 1), msgs = [];
    for (const w of this.g[0].belt) {
      if (w.lv >= maxLv()) continue; const k = Math.pow((2 * L + 10) / (L + w.lv + 10), 2.4), p = part.has(w), xp = Math.max(1, Math.floor(base * k * (p ? 1 / div : .7))), from = xpRatio(w), ups = gainXp(w, xp);
      if (p) this.msg(`${wName(w)} ganó ${xp} de EXP.`); this.emit('xp', { w, from, to: xpRatio(w), ups: ups.length, lv: w.lv });
      for (const up of ups) { this.emit('lvl', { w, up }); this.msg(`¡${wName(w)} subió al nivel ${up.lv}!`); for (const id of up.moves) { if (teach(w, id)) { this.emit('sfx', { s: 'learn' }); this.msg(`¡${wName(w)} aprendió ${MOVES[id].n}!`); } else this.emit('learn', { w, id }); } }
    } return msgs;
  }
  endTurn() { this.cierraTurno(); const f = this.g[1]; if (!this.over && this.jefe && this.ok(f) && !f.carga && f.jt-- <= 0) this.avisa(f); }
  cierraTurno() {
    for (const g of this.g) {
      const st = g.sta; let d = 0; if (!this.ok(g)) continue;
      if (st === 'quemadura') d = g.mx / 16; if (st === 'toxina') { g.staN = Math.min(5, g.staN + 1); d = g.mx * g.staN / 26; }
      if (st === 'escarcha' && --g.staN <= 0) { g.sta = null; this.emit('sta', { u: g, sta: null }); this.msg(`El hielo de ${this.nm(g)} se derritió.`); }
      if (d) { d = Math.max(0, Math.min(g.hp - this.suelo(g), Math.max(1, Math.floor(d)))); g.hp -= d; this.emit('sta', { u: g, sta: st, pulse: 1 }); this.emit('hp', { u: g, hp: g.hp, dm: d }); this.msg(`${this.nm(g)} sufre por ${STATUS[st].n}.`); }
    }
    this.sweep(); if (this.over) return;
    /* el rival cambia de armas al perder cada parte de su vida */
    const f = this.g[1], S = this.o.suelta;
    /* un arma que ya no quiere seguir en esa mano: se va a los pocos turnos de haber salido */
    if (S && !f.suelto && f.fase === S.fase && (++f.cuenta >= S.turnos || f.hp <= this.suelo(f))) { const w = f.belt[S.i], o = f.d.find(q => q && q !== w), dm = Math.max(0, Math.min(f.hp - this.suelo(f), Math.round(f.mx * .03))); f.suelto = 1; f.hp -= dm; f.d = [o, null]; f.ult = -1; this.emit('suelta', { u: f, w, dm, hp: f.hp }); this.emit('armas', { u: f, d: f.d.slice(), quieto: 1 }); }
    if (f.fase < f.fases - 1 && f.hp <= f.mx * (1 - (f.fase + 1) / f.fases)) { do f.fase++; while (!this.o.evol && f.fase < f.fases - 1 && f.hp <= f.mx * (1 - (f.fase + 1) / f.fases)); const T = f.tandas[f.fase], E = this.o.evol?.[f.fase]; if (E) { if (f.carga) this.sueltaCarga(f, 1); this.emit('evol', { u: f, i: f.fase }); } if (!T) { if (f.sta) { f.sta = null; this.emit('sta', { u: f, sta: null }); } for (const k in E?.sube) { f.sg[k] = Math.min(3, (f.sg[k] || 0) + E.sube[k]); this.emit('boost', { u: f, up: 1 }); } this.msg(`¡${this.nm(f)} pelea con furia!`); return; } this.ponArmas(f, T.slice()); this.msg(`¡${this.nm(f)} cambia de armas: ${f.d.filter(Boolean).map(wName).join(' y ')}!`); }
  }
  ponArmas(g, d) { g.d = d; g.ult = -1; this.mark(); this.emit('armas', { u: g, d: d.slice() }); }
  /* cambiar lo que empuñas gasta el turno; d = [índice derecha, índice izquierda o -1] */
  empuna(g, [i, j]) { const a = g.belt[i], b = j >= 0 && caben(a, g.belt[j]) ? g.belt[j] : null; if (!a) return; if (this.g[1].carga) this.g[1].carga.armas++; this.ponArmas(g, acomoda(a, b)); this.msg(b ? `Empuñas ${wName(a)} y ${wName(b)}.` : `Empuñas ${wName(a)}${a.fus ? '' : ' a dos manos'}.`); }
  tryRun() {
    if (!this.wild) return this.msg('¡No puedes huir de un duelo!'); const [a, b] = this.g.map(g => this.stat(g, 'vel'));
    if (chance(45 + 40 * a / b + 25 * this.runs++)) { this.over = 'flee'; this.emit('sfx', { s: 'run' }); this.msg('¡Escapaste sin problemas!'); } else this.msg('¡No lograste escapar!');
  }
  useItem(g, a) {
    const it = ITEMS[a.id]; if (!(this.bag[a.id] > 0)) return this.msg('No queda ninguno.');
    if (it.cat === 'sello') { const f = this.g[1], w = f.d[a.tg ?? 0] || f.d[1 - (a.tg ?? 0)]; this.bag[a.id]--; return this.seal(w, it, a.id); }
    if (it.pp) { const w = g.belt[a.to], r = w && applyCure(w, it); if (!r) return this.msg('No tuvo efecto.'); this.bag[a.id]--; this.msg(`Usaste ${it.n}.`); return this.msg(r); }
    if (it.heal) { if (g.sta === 'maldicion') return this.msg('¡La maldición no deja sanar!'); if (g.hp >= g.mx) return this.msg('No tuvo efecto.'); this.bag[a.id]--; this.msg(`Usaste ${it.n}.`); return this.heal(g, 0, it.heal); }
    if (it.cure) { if (!g.sta) return this.msg('No tuvo efecto.'); this.bag[a.id]--; g.sta = null; g.staN = 0; this.emit('sta', { u: g, sta: null }); return this.msg(`Usaste ${it.n}. ¡Te sientes como nuevo!`); }
    this.msg('No tuvo efecto.');
  }
  sealChance(w, it) { const f = this.g[1], st = f.sta; return clamp(catchRate(w) * it.mult * (1.25 - f.hp / f.mx) * (st === 'escarcha' || st === 'paralisis' ? 1.8 : st ? 1.5 : 1), .03, 1); }
  seal(w, it, id) {
    const f = this.g[1], p = this.sealChance(w, it), ok = rnd() < p, h = f.d.indexOf(w); let sh = 3; if (!ok) { sh = 0; const q = Math.cbrt(p); while (sh < 2 && rnd() < q) sh++; }
    this.msg(`¡Lanzaste un ${it.n}!`); this.emit('seal', { u: f, h, w, ok, sh, id }); if (!ok) return this.msg(['¡El arma rompió el sello al instante!', '¡Casi! El sello cedió.', '¡Por poco! ¡Solo faltó un latido!'][sh]);
    f.d[h] = null; f.belt.splice(f.belt.indexOf(w), 1); f.ult = -1; this.captured.push(w); w.mv.forEach(m => m.pp = MOVES[m.id].pp); this.msg(`¡${wName(w)} aceptó tu voluntad!`); this.award(w);
    if (!f.belt.length) { this.over = 'win'; return; } if (!f.d[0]) f.d = [f.d[1] || f.belt[0], null]; this.emit('armas', { u: f, d: f.d.slice(), quieto: 1 }); this.msg('Al Errante le queda una sola arma.');
  }

  /* --- inteligencia rival --- */
  think(g, side = g.s) {
    if (side === 1 && g.carga) return { type: 'jefe' };
    if (side === 1 && this.heals > 0 && g.hp < g.mx * .33 && g.sta !== 'maldicion' && chance(60)) return { type: 'heal' };
    const d = this.g[1 - g.s], noise = [.5, .18, .06][side ? this.ai : 2], low = g.hp / g.mx; let best = null, bs = -1;
    const add = (s, o) => { s *= 1 + (rnd() * 2 - 1) * noise; if (s > bs) { bs = s; best = o; } };
    const est = (m, w, h) => { const f = m.fx, n = f.hits ? (f.hits[0] + f.hits[1]) / 2 : 1, x = this.damage(g, d, m, w, h, { r: .94 }).x * n; return (Math.min(1, x / d.hp) * 100 + (x >= d.hp ? 35 : 0) + (f.st && !d.sta && !immuneTo(d, f.st[0]) ? f.st[1] / 8 : 0) + (f.drain && low < .7 ? 8 : 0)) * Math.min(100, this.hitChance(g, d, m)) / 100; };
    if (g.imp >= IMPETU && (side === 0 || this.ai > 0 || chance(50))) { const { w, m } = this.duo(g); add(est(m, w, -1), { type: 'duo' }); }
    g.d.forEach((w, h) => w && w.mv.forEach((sl, mi) => {
      if (sl.pp <= 0) return; const m = MOVES[sl.id], f = m.fx, o = { type: 'move', h, mi };
      if (m.p) return add(est(m, w, h), o);
      if (f.st || f.rst) return add(d.sta || (f.st && immuneTo(d, f.st[0])) ? 1 : 24 * (d.hp / d.mx), o);
      if (f.heal || f.healAll) return add(g.sta === 'maldicion' ? 0 : low < .55 ? 42 : g.sta && f.cureAll ? 20 : 2, o);
      if (f.protect) return add(g.v.protT === this.turnN - 1 ? 0 : d.imp >= IMPETU ? 26 : 6, o);
      if (f.taunt) return add(d.imp >= 2 ? 22 : 5, o);
      if (f.counter) return add(d.d.some(q => q && oficio(q.f) !== 'arte') ? 15 : 1, o);
      const up = f.up || f.upAll, s = Object.keys(up).reduce((x, k) => x + (g.sg[k] || 0), 0); add(s < 2 && low > .6 ? 22 : 3, o);
    }));
    if (this.ai > 0 || side === 0) add(d.imp >= IMPETU && g.v.cubT !== this.turnN - 1 ? 20 : 1, { type: 'cubre' });
    if (!best || this.noPP(g) && best.type === 'move') return { type: 'move', h: g.d[0] ? 0 : 1, mi: -1 }; if (best.type === 'cubre') g.v.cubT = this.turnN; return best;
  }
}
