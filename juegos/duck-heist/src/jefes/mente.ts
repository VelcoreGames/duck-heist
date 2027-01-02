// Cómo pelea un jefe: qué ataques se sabe, en qué orden los hace y cuándo se transforma. Cada estilo tiene los suyos en `ataques/`.
// Lo corre solo quien abrió la sala. Lo que pega va por `golpes.ts`, para que cada quien revise a su pollito.
import type { BossPartState, Enemy, RoomContent } from '../game/types';
import { formaDe, medidaDe, type Estilo } from './estilos';
import { avisaCae } from './caidas';
import { sinSusGolpes } from './golpes';
import { MEDIDA } from './estilos';
import { abanico, anda, bala, corona, entre, hacia, haz, lejos, medio, ve, type ManosPelea, type Repertorio, type Turno } from './manos';
import { PESADOS } from './ataques/pesados';
import { ACERO } from './ataques/acero';
import { MAQUINAS } from './ataques/maquinas';
import { MALDICION } from './ataques/maldicion';
import { LUCHA } from './ataques/lucha';
import { ALCANCIA } from './ataques/alcancia';

export const REPERTORIO: Record<Estilo, Repertorio> = { pesados: PESADOS, acero: ACERO, maquinas: MAQUINAS, maldicion: MALDICION, lucha: LUCHA, alcancia: ALCANCIA };
const viva = (q: Enemy, pieza?: string) => !pieza || !q.bossParts?.length || q.bossParts.some(p => p.id === pieza && !p.destroyed);
/** Con la interferencia de Radio, a una máquina se le apaga el cañón. */
const sinCanon = (q: Pick<Enemy, 'sinCorriente'>, pieza?: string) => !!q.sinCorriente && pieza === 'canon';
/** Lo que se sabe en esa fase, ya en su orden. A cada quien le toca empezar por uno distinto; los chicos se saben tres. */
export function planDe(q: Pick<Enemy, 'bossType' | 'bossPhase' | 'bossParts' | 'sinCorriente'>): string[] {
  const { f, fase } = formaDe(q.bossType, q.bossPhase), n = f.nivel === 'mini' ? 0 : f.nivel === 'sub' ? 1 : 2, r = REPERTORIO[f.estilo], l = r.plan[n][Math.min(r.plan[n].length - 1, f.nivel === 'final' ? q.bossPhase : fase)], g = f.orden % l.length, gira = [...l.slice(g), ...l.slice(0, g)];
  const mio = n ? gira : gira.slice(0, 3 + Math.min(1, fase)), puede = mio.filter(h => viva(q as Enemy, r.usa?.[h]) && !sinCanon(q, r.usa?.[h])); return puede.length ? puede : ['misiles'];
}
/** Lo que descansa entre un ataque y otro, según su tamaño y la fase. */
export const PAUSA = [[24, 16], [24, 18, 14], [22, 16, 12]];
/** Cada cuánto avienta algo mientras tanto, según su tamaño. */
export const FONDO = [74, 62, 52];
const empieza = (q: Enemy, hace: string) => { q.hace = hace; q.turno = 0; q.telegraph = 0; q.cubre = undefined; };
/** Un cuadro de su pelea. */
export function peleaJefe(q: Enemy, c: RoomContent, m: ManosPelea) {
  const { f: ficha } = formaDe(q.bossType, q.bossPhase), n = ficha.nivel === 'mini' ? 0 : ficha.nivel === 'sub' ? 1 : ficha.nivel === 'boss' ? 2 : 3, p = medio(q), o: Turno = { q, c, m, t: 0, f: Math.min(2, q.bossPhase), n, ficha, x: p.x, y: p.y };
  // Nueva fase: suelta lo que traía a medias, se transforma y arranca con lo nuevo.
  if (q.burst !== q.bossPhase) { q.burst = q.bossPhase; if (c.acto) c.acto.golpes = undefined; q.abierto = 0; q.alto = 0; q.flying = false; q.recover = 0; q.veces = 0; q.bossAttackIndex = -1; empieza(q, 'cambia'); }
  if (q.abierto) {
    q.abierto--; const k = 1 - q.abierto / Math.max(1, q.turnoAbierto ?? q.abierto); haz(o, q.gesto === 'tirado' ? 'tirado' : 'mareo', k); q.telegraph = 0; if (!q.abierto) { empieza(q, 'pasea'); haz(o, undefined); } return;
  }
  if (!q.hace) empieza(q, 'pasea'); const t = o.t = q.turno = (q.turno ?? 0) + 1, cuanto = Math.min(n, 2);
  if (q.hace === 'cambia') { if (t === 1) m.ruido('ruge'); haz(o, 'cambia', t / 46); if (t >= 46) { haz(o, undefined); empieza(q, 'pasea'); } return; }
  const r = REPERTORIO[ficha.estilo]; if (sinCanon(q, r.usa?.[q.hace!])) { sinSusGolpes(c, q); haz(o, undefined); empieza(q, 'pasea'); return; }
  if (!(q.sinCorriente && ficha.estilo === 'maquinas')) fondo(o, cuanto, r.calla.includes(q.hace!) ? m.piso > 1 ? .5 : 0 : 1);
  if (q.hace === 'pasea') {
    haz(o, undefined); ve(o); ronda(o, [96, 112, 128][cuanto]); const e = PAUSA[cuanto][Math.min(PAUSA[cuanto].length - 1, o.f)] * m.ritmo; if (t < e) return;
    const l = planDe(q); q.bossAttackIndex = ((q.bossAttackIndex ?? -1) + 1) % l.length; empieza(q, l[q.bossAttackIndex]); return;
  }
  const h = r.hace[q.hace!]; if (!h || h(o)) { if (!q.abierto) haz(o, undefined); q.alto = 0; q.flying = false; empieza(q, 'pasea'); m.acabo(); }
}
/** Lo que avienta entre ataque y ataque. Entre más abajo del banco, más seguido y de a más. */
function fondo(o: Turno, n: number, deja: number) {
  const a = o.c.acto ??= {}, p = o.m.piso, duro = Math.max(0, o.m.prisa - 1), cada = FONDO[n] * Math.max(.4, 1 / Math.max(.5, o.m.prisa) - duro * .5) * (1.25 - p * .12); a.fondo = (a.fondo ?? 0) + deja; if (!deja || a.fondo < cada) return; a.fondo = 0; a.van = (a.van ?? 0) + 1; const van = a.van, mas = Math.floor(p / 2) + Math.round(duro * 4);
  if (n > 1 && p > 2 && van % 4 === 0) corona(o, 8 + p + mas, 2.3 + duro, bala(o)); else abanico(o, (n > 1 ? 2 + (o.f > 1 ? 1 : 0) : n ? 2 : 1) + mas, .2, 2.7 + p * .12 + duro * 1.4, bala(o), van); o.m.ruido('avienta', o.x);
}
/** Da la vuelta alrededor de ti, a esa distancia. */
function ronda(o: Turno, aqui: number) {
  const { q, m } = o, a = hacia(o), r = entre((lejos(o) - aqui) / 50, -1, 1); if (Math.abs(q.burstDelay) !== 1) q.burstDelay = q.id % 2 ? 1 : -1;
  if (q.moveTimer > 0) q.moveTimer--; const lado = Math.abs(r) > .8 ? .3 : .7, v = m.paso * 1.1, libre = anda(o, (Math.cos(a) * r - Math.sin(a) * q.burstDelay * lado) * v, (Math.sin(a) * r + Math.cos(a) * q.burstDelay * lado) * v); if (!libre && q.moveTimer <= 0) { q.burstDelay *= -1; q.moveTimer = 50; }
}
/** Un tiro le duele de más: se quedó abierto o trae el pecho ardiendo. */
export const blando = (q: Enemy) => (q.abierto ?? 0) > 0 || (q.hace === 'absorbe' || q.hace === 'traga') && (q.turno ?? 0) > 20;
/** Se le rompió una pieza: se queda viendo estrellas y se le olvida lo que hacía. */
export function rompioPieza(q: Enemy, c: RoomContent) { q.abierto = Math.max(q.abierto ?? 0, 84); q.turnoAbierto = q.abierto; q.telegraph = 0; q.gesto = 'mareo'; q.gestoK = 0; q.alto = 0; q.cubre = undefined; sinSusGolpes(c, q); q.hace = 'pasea'; q.turno = 0; }
/** Las piezas que se le pueden romper a una máquina grande: cuánto aguantan y dónde quedan, viendo a la izquierda y contando desde los pies. */
const PIEZAS = [{ id: 'canon', kind: 'cannon' as const, x: -.9, y: -.4, w: .66, h: .22, vida: .085 }, { id: 'garra', kind: 'arm' as const, x: .74, y: -.3, w: .42, h: .4, vida: .075 }, { id: 'motor', kind: 'reactor' as const, x: 0, y: -.84, w: .9, h: .2, vida: .085 }];
/** Lo que le quita romperle una. */
export const PIEZA_ROTA = .05;
const traePiezas = (q: Pick<Enemy, 'bossType' | 'bossPhase'>) => { const { f } = formaDe(q.bossType, q.bossPhase); return f.estilo === 'maquinas' && f.nivel !== 'mini' ? f : null; };
/** A las que vuelan el cañón les cuelga debajo. */
const cuelga = (f: { cuerpo: string }, id: string) => f.cuerpo === 'vuela' && id === 'canon';
export function piezasDe(tipo: string, vida: number, fase = 0): BossPartState[] {
  const f = traePiezas({ bossType: tipo, bossPhase: fase }); if (!f) return []; const m = MEDIDA[f.nivel]; return PIEZAS.filter(p => f.cuerpo !== 'vuela' || p.id !== 'garra').map(p => { const hp = Math.max(20, Math.round(vida * p.vida)); return { id: p.id, kind: p.kind, offsetX: Math.round((cuelga(f, p.id) ? -.3 : p.x) * m.ancho), offsetY: Math.round((cuelga(f, p.id) ? -.27 : p.y) * m.alto + m.pisa * .3), w: Math.round(p.w * m.ancho), h: Math.round(p.h * m.alto), hp, maxHp: hp, destroyed: false }; });
}
/** Lo deja con el tamaño y las piezas de la forma en la que va. Sirve también para un atraco guardado de antes. */
export function acomoda(q: Enemy) {
  const z = medidaDe(q.bossType, q.bossPhase).pisa; if (q.size !== z) { q.x += (q.size - z) / 2; q.y += (q.size - z) * .8; q.size = z; } q.hitboxW = q.hitboxH = undefined;
  if (!traePiezas(q)) q.bossParts = undefined; else if (q.bossParts?.[0]?.id !== 'canon') q.bossParts = piezasDe(q.bossType, q.maxHp, q.bossPhase);
}
/** Cambió de fase: se le cae lo suyo y queda en su nueva forma. */
export function cambiaCuerpo(q: Enemy, antes: number) { avisaCae(q, antes); acomoda(q); }
export const rompeCuerpo = (q: Enemy, pieza: string) => avisaCae(q, q.bossPhase, pieza);
/** Va por el aire o bajo el piso: no se choca con él. */
export const volando = (q: Enemy) => (q.alto ?? 0) > 16 || q.gesto === 'hunde' && (q.gestoK ?? 0) > .5 || q.gesto === 'muere';
