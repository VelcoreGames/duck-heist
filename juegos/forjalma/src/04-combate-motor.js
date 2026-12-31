/* ============================================================
   MÓDULO 4 · MOTOR DE COMBATE A DOS MANOS
   Cada bando es un Portador con un arma por mano (0 = derecha).
   Lógica pura: resuelve turnos y emite una lista de eventos que
   la interfaz anima después. No dibuja nada (se prueba en Node).
   ============================================================ */
const IMMUNE = { fuego: 'quemadura', natura: 'toxina', rayo: 'paralisis', hielo: 'escarcha', tierra: 'fractura', luz: 'maldicion', sombra: 'maldicion' };
const immuneTo = (w, s) => w.t.some(t => IMMUNE[t] === s);

/* Estilo: lo que da pelear con cierta pareja de armas. Solo cuenta mientras las dos sigan en pie */
const oficio = f => FILO.includes(f) ? 'filo' : PESADO.includes(f) || f === 'guanteletes' ? 'peso' : f === 'escudo' || f === 'lanza' ? 'guardia' : 'arte';
const ESTILOS = {
  'filo+filo': { n: 'Danza de filos', d: 'Más velocidad', k: { vel: 1.15, atq: 1.03 } }, 'peso+peso': { n: 'Doble martillo', d: 'Más ataque', k: { atq: 1.12 } },
  'guardia+guardia': { n: 'Muralla', d: 'Más defensa y resistencia', k: { def: 1.12, res: 1.12 } }, 'arte+arte': { n: 'Tormenta gemela', d: 'Más éter', k: { mag: 1.12, atq: 1.04 } },
  'filo+peso': { n: 'Corte y quiebre', d: 'Más ataque y velocidad', k: { atq: 1.07, vel: 1.06 } }, 'filo+guardia': { n: 'Filo y guardia', d: 'Más defensa y velocidad', k: { def: 1.08, vel: 1.08 } },
  'arte+filo': { n: 'Filo arcano', d: 'Más ataque y éter', k: { atq: 1.06, mag: 1.06 } }, 'guardia+peso': { n: 'Bastión andante', d: 'Más ataque y defensa', k: { atq: 1.06, def: 1.08 } },
  'arte+peso': { n: 'Fuerza rúnica', d: 'Más ataque y éter', k: { atq: 1.06, mag: 1.06 } }, 'arte+guardia': { n: 'Centinela', d: 'Más éter y resistencia', k: { mag: 1.06, res: 1.08 } }
};
const estiloDe = (a, b) => a && b ? ESTILOS[[oficio(a.f), oficio(b.f)].sort().join('+')] : null;

class Battle {
  /* o: {n, wild, mine:[armas], foe:[armas], foeName, ai:0|1|2, heals, bag} */
  constructor(o) {
    this.o = o; this.wild = !!o.wild; this.ai = o.ai ?? (o.wild ? 0 : 1); this.heals = o.heals || 0; this.bag = o.bag || {};
    const side = (ws, s) => ws.map((w, i) => ({ w, s, i, sg: {}, v: {}, seen: new Set() }));
    this.team = [side(o.mine, 0), side(o.foe, 1)];
    this.n = o.n; this.act = [[], []]; this.ev = []; this.over = null; this.turnN = 0; this.runs = 0; this.captured = []; this.beaten = [];
    for (const s of [0, 1]) for (let k = 0; k < this.n; k++) this.act[s][k] = this.bench(s)[0] || null;
    this.mark();
  }
  /* --- consultas --- */
  onField(u) { return this.act[u.s].includes(u); }
  ok(u) { return u && u.w.hp > 0 && !u.gone; }
  bench(s) { return this.team[s].filter(u => this.ok(u) && !this.act[s].includes(u)); }
  field(s) { return this.act[s].filter(u => this.ok(u)); }
  estilo(s) { const [a, b] = this.act[s]; return this.n === 2 && this.ok(a) && this.ok(b) ? estiloDe(a.w, b.w) : null; }
  slot(u) { return this.act[u.s].indexOf(u); }
  nm(u) { return wName(u.w) + (u.s ? (this.wild ? ' salvaje' : ' rival') : ''); }
  mark() { for (const f of this.field(1)) for (const m of this.field(0)) f.seen.add(m); }
  emit(k, d = {}) { this.ev.push({ k, ...d }); }
  msg(text) { this.emit('msg', { text }); }
  flush() { const e = this.ev; this.ev = []; return e; }

  stat(u, k, o = {}) {
    let s = u.sg[k] || 0; if (o.noNeg && s < 0) s = 0; if (o.noPos && s > 0) s = 0;
    let v = baseStat(u.w, k) * (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));
    const st = u.w.sta, es = this.estilo(u.s); if (es && es.k[k] && this.onField(u)) v *= es.k[k];
    if (k === 'vel') v *= st === 'paralisis' ? .5 : st === 'escarcha' ? .3 : 1;
    if (k === 'atq' && st === 'quemadura') v *= .65;
    if (k === 'def' && st === 'fractura') v *= .65;
    return Math.max(1, v);
  }
  moveOf(u, i) { const m = u.w.mv[i]; return m && m.pp > 0 ? MOVES[m.id] : MOVES.embate; }
  noPP(u) { return u.w.mv.every(m => m.pp <= 0); }
  behind(d) { const l = this.act[d.s]; return this.n > 1 && l.indexOf(d) > 0 && this.ok(l[0]); }

  damage(a, d, m, o = {}) {
    const fis = m.c === 'fis', A = m.fx.useDef ? this.stat(a, 'def') : this.stat(a, fis ? 'atq' : 'mag', { noNeg: o.crit });
    const D = this.stat(d, fis ? 'def' : 'res', { noPos: o.crit || m.fx.pierce });
    let x = (2 * a.w.lv / 5 + 2) * m.p * A / D / 50 + 2;
    const eff = typeMult(m.t, d.w.t), tri = fis ? famMult(a.w.f, d.w.f) : 1;
    x *= eff * tri;
    if (a.w.t.includes(m.t)) x *= 1.2;                       // afinidad
    if (fis && a.w.t.includes('forja')) x *= 1.1;            // pasiva de Forja Pura
    if (o.crit) x *= 1.5;
    if (o.spread) x *= .75;
    if (fis && !m.fx.noLine && !o.spread && this.behind(d)) x *= .75;   // la vanguardia cubre
    if (m.fx.vsDef && (d.w.f === 'escudo' || d.w.f === 'lanza')) x *= m.fx.vsDef;
    if (m.fx.agile && (AGIL.includes(d.w.f) || d.w.t.includes('viento'))) x *= m.fx.agile;
    if (m.fx.exec && d.w.hp <= maxHp(d.w) / 2) x *= m.fx.exec;
    if (m.fx.risk && d.w.sta === 'maldicion') x *= m.fx.risk;
    return { x: Math.max(1, Math.floor(x * (o.r ?? 1))), eff, tri };
  }
  hitChance(a, d, m) {
    if (!m.a) return 100;
    const s = clamp((a.sg.pre || 0) - (d.sg.eva || 0), -5, 5);
    return m.a * (s >= 0 ? (3 + s) / 3 : 3 / (3 - s)) - FAM[d.w.f].ev;
  }

  /* --- turno completo --- */
  turn(actions) {
    this.turnN++; const q = [];
    for (const s of [0, 1]) this.act[s].forEach((u, k) => {
      if (!this.ok(u)) return;
      u.v.protect = u.v.taunt = u.v.counter = u.v.flinch = false;
      const a = s ? this.think(u) : actions[k]; if (!a) return;
      let pr = 0; if (a.type === 'run') pr = 12; else if (a.type === 'swap') pr = 10; else if (a.type === 'item') pr = 9;
      else pr = this.moveOf(u, a.mi).fx.prio || 0;
      q.push({ u, a, pr, v: this.stat(u, 'vel') + rnd() });
    });
    q.sort((x, y) => y.pr - x.pr || y.v - x.v);
    for (const { u, a } of q) { if (this.over) break; if (this.ok(u) && this.onField(u)) this.exec(u, a); }
    if (!this.over) this.endTurn();
    return this.flush();
  }
  exec(u, a) {
    if (a.type === 'run') return this.tryRun();
    if (a.type === 'swap') return this.swap(u, a.to);
    if (a.type === 'item') return this.useItem(u, a);
    if (a.type === 'heal') { this.heals--; this.msg(`¡${this.o.foeName} usó un Kit Maestro!`); return this.heal(u, .6); }
    if (u.v.flinch) return this.msg(`¡${this.nm(u)} está en aturdimiento y no pudo actuar!`);
    if (u.w.sta === 'paralisis' && chance(22)) { this.emit('sta', { u, sta: 'paralisis', pulse: 1 }); return this.msg(`¡${this.nm(u)} no puede moverse por la parálisis!`); }
    if (u.w.sta === 'escarcha' && chance(28)) { this.emit('sta', { u, sta: 'escarcha', pulse: 1 }); return this.msg(`¡El hielo inmoviliza a ${this.nm(u)}!`); }
    this.useMove(u, a);
  }
  useMove(u, a) {
    const slot = u.w.mv[a.mi], m = this.moveOf(u, a.mi); if (slot && m.id !== 'embate') slot.pp--;
    const es = 1 - u.s, f = m.fx; let tg = [];
    if (m.p || f.st || f.rst) {
      if (f.all) tg = this.field(es);
      else {
        let t = this.act[es][a.tg ?? 0]; if (!this.ok(t)) t = this.field(es)[0];
        const p = this.field(es).find(x => x.v.taunt); if (p && !f.noLine) t = p;
        if (t) tg = [t];
      }
      if (!tg.length) { this.msg(`${this.nm(u)} usó ${m.n}, pero no hay objetivo.`); return; }
    } else if (f.heal) { let t = this.act[u.s][a.al ?? this.slot(u)]; if (!this.ok(t)) t = u; tg = [t]; }
    else if (f.healAll || f.upAll) tg = this.field(u.s);
    else tg = [u];
    this.msg(`¡${this.nm(u)} usó ${m.n}!`);
    this.emit('move', { u, m, tg: tg.slice() });
    if (m.p) { let tot = 0; for (const t of tg) if (this.ok(t) && this.ok(u)) tot += this.strike(u, t, m, tg.length > 1 && f.all); this.after(u, m, tot); }
    else this.support(u, m, tg);
    this.sweep();
  }
  strike(a, d, m, spread) {
    const f = m.fx;
    if (d.v.protect) {
      if (!f.brk) { this.emit('block', { u: d }); this.msg(`¡${this.nm(d)} bloqueó el golpe!`); return 0; }
      d.v.protect = false; this.msg(`¡La guardia de ${this.nm(d)} se hizo añicos!`);
    }
    if (!chance(this.hitChance(a, d, m))) { this.emit('miss', { u: d }); this.msg(`¡${this.nm(d)} esquivó el ataque!`); return 0; }
    const hits = f.hits ? ri(f.hits[0], f.hits[1]) : 1; let tot = 0, last, n = 0, anyC = false;
    for (let i = 0; i < hits && this.ok(d); i++) {
      const crit = chance(critOf(a.w) + (f.crit || 0) + 12 * (a.sg.crit || 0)); anyC ||= crit;
      last = this.damage(a, d, m, { crit, spread, r: .86 + rnd() * .14 });
      const dm = Math.min(last.x, d.w.hp); d.w.hp -= dm; tot += dm; n++;
      this.emit('hit', { u: d, a, hp: d.w.hp, dm, eff: last.eff, crit, t: m.t, c: m.c });
    }
    if (anyC) this.msg('¡Golpe crítico!');
    if (last.eff > 1) this.msg(spread ? `¡Es súper eficaz contra ${this.nm(d)}!` : '¡Es súper eficaz!');
    else if (last.eff < 1) this.msg(spread ? `No es muy eficaz contra ${this.nm(d)}...` : 'No es muy eficaz...');
    if (hits > 1) this.msg(`¡Golpeó ${n} ${n === 1 ? 'vez' : 'veces'}!`);
    if (this.ok(d)) {
      if (f.st && chance(f.st[1])) this.setSta(d, f.st[0]);
      if (f.dn && chance(f.dnc || 100)) for (const k in f.dn) this.boost(d, k, -f.dn[k]);
      if (f.flinch && chance(f.flinch)) d.v.flinch = true;
    }
    if (d.v.counter && m.c === 'fis' && tot && this.ok(a) && this.ok(d)) {
      const r = Math.min(a.w.hp, Math.floor(tot * 1.5)); a.w.hp -= r;
      this.msg(`¡${this.nm(d)} contraataca!`); this.emit('hit', { u: a, a: d, hp: a.w.hp, dm: r, eff: 1, t: 'forja', c: 'fis' });
    }
    return tot;
  }
  after(u, m, tot) {
    const f = m.fx; if (!tot || !this.ok(u)) return;
    if (f.drain) this.heal(u, 0, Math.max(1, Math.floor(tot * f.drain)), 'drenó energía');
    if (f.recoil) { const r = Math.min(u.w.hp, Math.max(1, Math.floor(tot * f.recoil))); u.w.hp -= r; this.emit('hp', { u, hp: u.w.hp, dm: r }); this.msg(`${this.nm(u)} sufre por el retroceso.`); }
    if (f.selfDn && this.ok(u)) for (const k in f.selfDn) this.boost(u, k, -f.selfDn[k]);
  }
  support(u, m, tg) {
    const f = m.fx;
    if (f.protect) {
      const c = u.v.prot || 0; u.v.prot = this.turnN === u.v.protT + 1 ? c + 1 : 1; u.v.protT = this.turnN;
      if (u.v.prot > 1 && !chance(100 / (1 << (u.v.prot - 1)))) return this.msg('¡Pero falló!');
      u.v.protect = true; this.msg(`${this.nm(u)} se cubre por completo.`);
    }
    if (f.taunt) { u.v.taunt = true; this.msg(`¡${this.nm(u)} atrae todos los ataques!`); }
    if (f.counter) { u.v.counter = true; this.msg(`${this.nm(u)} espera el golpe...`); }
    if (f.up) for (const k in f.up) this.boost(u, k, f.up[k]);
    if (f.upAll) for (const t of tg) for (const k in f.upAll) this.boost(t, k, f.upAll[k]);
    if (f.cureAll) for (const t of tg) if (t.w.sta) { t.w.sta = null; t.w.staN = 0; this.emit('sta', { u: t, sta: null }); this.msg(`${this.nm(t)} quedó sin estados alterados.`); }
    if (f.heal) this.heal(tg[0], f.heal);
    if (f.healAll) for (const t of tg) this.heal(t, f.healAll);
    if (f.st || f.rst) {
      const s = f.rst ? pick(Object.keys(STATUS)) : f.st[0];
      for (const d of tg) {
        if (d.v.protect) { this.emit('block', { u: d }); this.msg(`¡${this.nm(d)} bloqueó el efecto!`); continue; }
        if (!chance(this.hitChance(u, d, m))) { this.emit('miss', { u: d }); this.msg(`¡${this.nm(d)} lo esquivó!`); continue; }
        this.setSta(d, s, true);
      }
    }
  }
  setSta(u, s, loud) {
    if (u.w.sta || immuneTo(u.w, s)) { if (loud) this.msg(u.w.sta ? `${this.nm(u)} ya sufre un estado alterado.` : `¡${this.nm(u)} es inmune a ${STATUS[s].n}!`); return false; }
    u.w.sta = s; u.w.staN = s === 'escarcha' ? ri(2, 4) : 0;
    this.emit('sta', { u, sta: s }); this.msg(`¡${this.nm(u)} ${STATUS[s].on}!`); return true;
  }
  boost(u, k, n) {
    const o = u.sg[k] || 0, v = clamp(o + n, -4, 4);
    if (v === o) return this.msg(`${STAT_N[k]} de ${this.nm(u)} no puede ${n > 0 ? 'subir' : 'bajar'} más.`);
    u.sg[k] = v; this.emit('boost', { u, up: n > 0 });
    this.msg(`${STAT_N[k]} de ${this.nm(u)} ${n > 0 ? 'subió' : 'bajó'}${Math.abs(n) > 1 ? ' mucho' : ''}.`);
  }
  heal(u, frac, abs, why) {
    const mx = maxHp(u.w);
    if (u.w.sta === 'maldicion') return this.msg(`¡La maldición impide reparar a ${this.nm(u)}!`);
    if (u.w.hp >= mx) { if (!abs) this.msg(`${this.nm(u)} ya está al máximo.`); return; }
    const g = Math.min(mx - u.w.hp, abs || Math.floor(mx * frac)); u.w.hp += g;
    this.emit('hp', { u, hp: u.w.hp, heal: g }); this.msg(`${this.nm(u)} ${why || 'recuperó PS'}.`);
  }

  /* --- caídas, EXP y final --- */
  sweep() {
    for (const s of [1, 0]) this.act[s].forEach((u, k) => {
      if (!u || u.gone || u.w.hp > 0) return;
      this.act[s][k] = null; this.emit('faint', { u, s, sl: k }); this.msg(`¡${this.nm(u)} se desgastó!`);
      if (s) { this.beaten.push(u.w); this.award(u); }
    });
    this.check();
  }
  check() {
    if (this.over) return;
    if (!this.team[0].some(u => this.ok(u))) this.over = 'lose';
    else if (!this.team[1].some(u => this.ok(u))) this.over = 'win';
  }
  award(foe) {
    const L = foe.w.lv, base = 15 * STAGE_K[foe.w.st] * L * (this.wild ? this.n > 1 && this.team[1].length > 1 ? .7 : 1 : 1.5);
    const part = [...foe.seen].filter(u => this.ok(u)), div = Math.sqrt(part.length || 1);
    for (const u of this.team[0]) {
      if (!this.ok(u) || u.w.lv >= MAX_LV) continue;
      const k = Math.pow((2 * L + 10) / (L + u.w.lv + 10), 2.4), p = part.includes(u);
      const xp = Math.max(1, Math.floor(base * k * (p ? 1 / div : .45))), from = xpRatio(u.w), ups = gainXp(u.w, xp);
      if (p) this.msg(`${wName(u.w)} ganó ${xp} de EXP.`);
      this.emit('xp', { u, from, to: xpRatio(u.w), ups: ups.length, lv: u.w.lv });
      for (const up of ups) {
        this.emit('lvl', { u, up, hp: u.w.hp }); this.msg(`¡${wName(u.w)} subió al nivel ${up.lv}!`);
        for (const id of up.moves) { if (teach(u.w, id)) { this.emit('sfx', { s: 'learn' }); this.msg(`¡${wName(u.w)} aprendió ${MOVES[id].n}!`); } else this.emit('learn', { w: u.w, id }); }
      }
    }
  }
  endTurn() {
    for (const s of [0, 1]) for (const u of this.field(s)) {
      const mx = maxHp(u.w), st = u.w.sta; let d = 0;
      if (st === 'quemadura') d = mx / 14;
      if (st === 'toxina') { u.w.staN = Math.min(5, u.w.staN + 1); d = mx * u.w.staN / 18; }
      if (st === 'escarcha' && --u.w.staN <= 0) { u.w.sta = null; this.emit('sta', { u, sta: null }); this.msg(`El hielo de ${this.nm(u)} se derritió.`); }
      if (d) {
        d = Math.min(u.w.hp, Math.max(1, Math.floor(d))); u.w.hp -= d;
        this.emit('sta', { u, sta: st, pulse: 1 }); this.emit('hp', { u, hp: u.w.hp, dm: d }); this.msg(`${this.nm(u)} sufre por ${STATUS[st].n}.`);
      }
    }
    this.sweep(); if (this.over) return;
    this.act[1].forEach((u, k) => { if (!u) { const b = this.bench(1); if (b.length) this.sendIn(1, k, this.bestIn(b)); } });
    this.mark();
  }
  /* Huecos de mi bando que puedo rellenar */
  needs() { const b = this.bench(0).length; return this.act[0].map((u, k) => u ? -1 : k).filter(k => k >= 0).slice(0, b); }
  sendIn(s, k, u) {
    u.sg = {}; u.v = {}; this.act[s][k] = u; this.mark();
    this.emit('in', { u, s, sl: k }); this.msg(s ? (this.wild ? `¡Apareció ${this.nm(u)}!` : `¡${this.o.foeName} empuña a ${wName(u.w)}!`) : `¡Adelante, ${wName(u.w)}!`);
  }
  bestIn(list) {
    const foes = this.field(0); if (!foes.length || this.ai < 1) return list[0];
    const val = u => Math.max(...foes.map(f => Math.max(...u.w.mv.map(m => MOVES[m.id].p ? this.damage(u, f, MOVES[m.id], { r: .9 }).x / f.w.hp : 0)))) - Math.max(...foes.map(f => typeMult(f.w.t[0], u.w.t))) * .3;
    return list.slice().sort((a, b) => val(b) - val(a))[0];
  }
  swap(u, to) {
    const k = this.slot(u), n = this.team[u.s][to]; if (!this.ok(n) || this.onField(n)) return;
    this.msg(`¡${wName(u.w)}, a la funda!`); this.emit('out', { u, s: u.s, sl: k }); this.act[u.s][k] = null; this.sendIn(u.s, k, n);
  }
  tryRun() {
    if (!this.wild) return this.msg('¡No puedes huir de un duelo!');
    const mv = Math.max(...this.field(0).map(u => this.stat(u, 'vel'))), fv = Math.max(...this.field(1).map(u => this.stat(u, 'vel')));
    if (chance(45 + 40 * mv / fv + 25 * this.runs++)) { this.over = 'flee'; this.emit('sfx', { s: 'run' }); this.msg('¡Escapaste sin problemas!'); }
    else this.msg('¡No lograste escapar!');
  }
  useItem(u, a) {
    const it = ITEMS[a.id]; if (!(this.bag[a.id] > 0)) return this.msg('No queda ninguno.');
    if (it.cat === 'sello') {
      let f = this.act[1][a.tg ?? 0]; if (!this.ok(f)) f = this.field(1)[0]; if (!f) return this.msg('No hay arma que domar.');
      this.bag[a.id]--; return this.seal(f, it, a.id);
    }
    const t = this.team[0][a.to]; this.bag[a.id]--;
    if (it.heal && t.w.sta === 'maldicion') { this.bag[a.id]++; return this.msg('¡La maldición impide la reparación!'); }
    const r = applyCure(t.w, it); if (!r) { this.bag[a.id]++; return this.msg('No tuvo efecto.'); }
    this.msg(`Usaste ${it.n}.`); this.emit('hp', { u: t, hp: t.w.hp, heal: 1 }); this.emit('sta', { u: t, sta: t.w.sta }); this.msg(r);
  }
  sealChance(f, it) {
    const mx = maxHp(f.w), st = f.w.sta;
    return clamp(catchRate(f.w) * it.mult * (1.25 - f.w.hp / mx) * (st === 'escarcha' || st === 'paralisis' ? 1.8 : st ? 1.5 : 1), .03, 1);
  }
  seal(f, it, id) {
    const p = this.sealChance(f, it), ok = rnd() < p; let sh = 3;
    if (!ok) { sh = 0; const q = Math.cbrt(p); while (sh < 2 && rnd() < q) sh++; }
    this.msg(`¡Lanzaste un ${it.n}!`); this.emit('seal', { u: f, ok, sh, id });
    if (!ok) return this.msg(['¡El arma rompió el sello al instante!', '¡Casi! El sello cedió.', '¡Por poco! ¡Solo faltó un latido!'][sh]);
    const k = this.slot(f); this.act[1][k] = null; f.gone = true; this.captured.push(f.w); f.w.mv.forEach(m => m.pp = MOVES[m.id].pp);
    this.msg(`¡${wName(f.w)} aceptó tu voluntad!`); this.award(f); this.check();
  }

  /* --- inteligencia rival --- */
  think(u, side = u.s) {
    if (side === 1 && this.heals > 0 && u.w.hp < maxHp(u.w) * .33 && u.w.sta !== 'maldicion' && chance(60)) return { type: 'heal' };
    if (this.noPP(u)) return { type: 'move', mi: -1, tg: 0 };
    const foes = this.act[1 - u.s], al = this.field(u.s), noise = [.5, .18, .06][side ? this.ai : 2]; let best = null, bs = -1;
    u.w.mv.forEach((sl, mi) => {
      if (sl.pp <= 0) return; const m = MOVES[sl.id], f = m.fx;
      const add = (s, o) => { s *= 1 + (rnd() * 2 - 1) * noise; if (s > bs) { bs = s; best = { type: 'move', mi, ...o }; } };
      if (m.p) {
        const est = (t, spread) => { const h = f.hits ? (f.hits[0] + f.hits[1]) / 2 : 1, d = this.damage(u, t, m, { r: .92, spread }).x * h; return (Math.min(1, d / t.w.hp) * 100 + (d >= t.w.hp ? 35 : 0) + (f.st && !t.w.sta ? f.st[1] / 5 : 0) + (f.drain && u.w.hp < maxHp(u.w) * .7 ? 12 : 0)) * Math.min(100, this.hitChance(u, t, m)) / 100; };
        if (f.all) { const l = foes.filter(t => this.ok(t)); add(l.reduce((s, t) => s + est(t, l.length > 1), 0), { tg: 0 }); }
        else foes.forEach((t, k) => { if (this.ok(t)) add(est(t), { tg: k }); });
      } else if (f.st || f.rst) foes.forEach((t, k) => { if (this.ok(t)) add(t.w.sta || (f.st && immuneTo(t.w, f.st[0])) ? 1 : 34 * (t.w.hp / maxHp(t.w)), { tg: k }); });
      else if (f.heal) this.act[u.s].forEach((t, k) => { if (this.ok(t)) add(t.w.sta === 'maldicion' ? 0 : t.w.hp < maxHp(t.w) * .5 ? 70 : 2, { al: k }); });
      else if (f.healAll) add(al.reduce((s, t) => s + (1 - t.w.hp / maxHp(t.w)) * 45 + (t.w.sta && f.cureAll ? 16 : 0), 0), {});
      else if (f.protect) add(u.v.protT === this.turnN - 1 ? 0 : 14, {});
      else if (f.taunt) add(al.length > 1 ? 34 : 4, {});
      else if (f.counter) add(foes.some(t => this.ok(t) && t.w.mv.some(x => MOVES[x.id].c === 'fis' && MOVES[x.id].p)) ? 22 : 1, {});
      else { const up = f.up || f.upAll, s = Object.keys(up).reduce((x, k) => x + (u.sg[k] || 0), 0); add(s < 2 && u.w.hp > maxHp(u.w) * .6 ? 36 : 4, {}); }
    });
    return best;
  }
}
