// La banda, jugada con el motor de verdad: con qué empieza cada quien, qué se guarda, las cuatro habilidades y el rescate.
import { captureLocalGameSave, hasMeaningfulLocalProgress, restoreLocalGameSave } from '../cloud/cloudClient';
import { apunta, conGuardado, corre, mias, motorDe, type Prueba } from '../atraco/pruebas';
import { PLAYER_SPEED } from '../game/constants';
import { dailyModifiers } from '../game/dailyChallenge';
import { cuadroPato, ropaDe, type KawaiiDuckPose } from '../game/kawaiiDuck';
import { kawaiiHandColors } from '../game/sprites';
import { agarrarPan, createEngine, getContentOf, restartCurrentMode, resumeEndlessGame, resumeHeistGame, salirALaCalle, saveHeistCheckpoint, startDailyChallenge, startEndlessGame, startGame, type GameEngine } from '../game/engine';
import { CELDA, RESCATE } from './revisaCelda';
import { MUESTRA } from './revisaMuestra';
import { EMBISTE, INTERFERENCIA, MANO_FINA, PARA_LLEVAR } from './revisaHabilidades';
import { aspectoDe, BANDA_DESDE, compa, delDia, escoge, libera, libre, presoDe, quienEs, quienVa, sanaBanda, type Quien } from './banda';

export const TODOS: Quien[] = ['pollito', 'radio', 'bolillo', 'tupper', 'ganzua'];
export const motor = (): GameEngine => { const l = document.createElement('canvas'); return createEngine(l, l.getContext('2d')!); };
/** Un atraco nuevo con ese compañero, sin guardar nada en el navegador salvo que se pida. */
export function con(quien: Quien, cambios: Partial<GameEngine> = {}): GameEngine {
  const e = motor(); e.testing = true; e.metaLevels = {}; e.seedInput = 'BANDA1'; e.difficulty = 'normal'; Object.assign(e, cambios);
  if (quien !== 'pollito') libera(e, quien); escoge(e, quien); startGame(e); return e;
}
const deVerdad: Partial<GameEngine> = { testing: false };
/** Corre algo como si hoy fuera otra fecha. */
export function enFecha<T>(key: string, f: () => T): T {
  const D = Date, [y, m, d] = key.split('-').map(Number), fijo = new D(y, m - 1, d, 12).getTime();
  class Otro extends D { constructor(...a: unknown[]) { if (a.length) super(...a as [number]); else super(fijo); } static now() { return fijo; } }
  globalThis.Date = Otro as DateConstructor; try { return f(); } finally { globalThis.Date = D; }
}
const fechas = (desde: string, n: number) => { const [y, m, d] = desde.split('-').map(Number); return Array.from({ length: n }, (_, i) => { const q = new Date(y, m - 1, d + i); return `${q.getFullYear()}-${String(q.getMonth() + 1).padStart(2, '0')}-${String(q.getDate()).padStart(2, '0')}`; }); };
const leido = () => JSON.parse(localStorage.getItem('duckheist_banda') ?? 'null');

/** La tabla de la hoja de diseño: corazones, paso, arma, aparato y piso donde está preso. */
const TABLA: Record<Quien, [number, number, string, string, number | null]> = {
  pollito: [5, 1, 'quack_blaster', 'emergency_quack', null], radio: [5, 1, 'homing_crumbs', 'interferencia', 1], bolillo: [6, .95, 'breadcrumb_shotgun', 'emergency_quack', 2],
  tupper: [7, .88, 'bread_boomerang', 'emergency_quack', 3], ganzua: [4, 1.08, 'tactical_toaster', 'emergency_quack', 4],
};

export type Casos = Record<string, () => string | null | undefined | false | (string | null | undefined | false)[]>;
const QUIEN: Casos = {
  'cada quien empieza con lo suyo': () => conGuardado(() => TODOS.flatMap(id => {
    const [vida, paso, arma, aparato, piso] = TABLA[id], e = con(id), p = e.player, c = compa(id);
    return [c.id !== id && `falta ${id}`, quienEs(p) !== id && `${id}: juega ${quienEs(p)}`, (p.hp !== vida || p.maxHp !== vida) && `${id}: ${p.hp}/${p.maxHp} corazones y deben ser ${vida}`, Math.abs(p.speed - PLAYER_SPEED * paso) > 1e-6 && `${id}: paso ${p.speed / PLAYER_SPEED}`,
      p.weapons[0]?.id !== arma && `${id}: arma ${p.weapons[0]?.id}`, p.activeItem !== aparato && `${id}: aparato ${p.activeItem}`, e.run.weaponIds.join() !== arma && `${id}: la cuenta de armas dice ${e.run.weaponIds}`, c.piso !== piso && `${id}: preso en ${c.piso}`, id !== 'pollito' && !c.suyo && `${id}: sin habilidad`].filter(Boolean) as string[];
  })),
  'lo que pega su arma de inicio está en la tabla, y con otra pega como todos': () => {
    const golpe = (id: Quien, arma: string) => { const e = motorDe(arma); e.player.quien = id; apunta(e, e.player.x + 200, e.player.y + 8); corre(e, 3, () => mias(e).length > 0); return mias(e)[0]?.damage ?? 0; };
    return TODOS.flatMap(id => { const c = compa(id), suya = golpe(id, c.arma) / golpe('pollito', c.arma === 'quack_blaster' ? 'quack_blaster' : c.arma), otra = golpe(id, 'rubber_duck_cannon') / golpe('pollito', 'rubber_duck_cannon');
      return [!(c.pega > .4 && c.pega < 2) && `${id}: la tabla dice ${c.pega}`, Math.abs(suya - c.pega) > 1e-6 && `${id}: con lo suyo pega ${suya} y la tabla dice ${c.pega}`, Math.abs(otra - 1) > 1e-6 && `${id}: con otra arma pega ${otra}`, id === 'pollito' && c.pega !== 1 && 'el pollito cambió'].filter(Boolean) as string[]; });
  },
  'la escopeta de Bolillo abre menos que en otras manos': () => {
    const abre = (id: Quien) => { const e = motorDe('breadcrumb_shotgun'); e.player.quien = id; apunta(e, e.player.x + 200, e.player.y + 8); corre(e, 3, () => mias(e).length > 0); const a = mias(e).map(b => Math.atan2(b.vy, b.vx)); return [Math.max(...a) - Math.min(...a), a.length]; };
    const [suya, n] = abre('bolillo'), [otra, m] = abre('pollito'); return [n !== m && `salen ${n} migajas y deben ser ${m}`, !(suya < otra * .6 && suya > otra * .3) && `abre ${suya.toFixed(2)} contra ${otra.toFixed(2)}`];
  },
  'las mejoras y la dificultad se suman encima': () => conGuardado(() => TODOS.flatMap(id => {
    const e = con(id, { metaLevels: { hp: 2, damage: 1 }, difficulty: 'easy' }), base = con('pollito', { metaLevels: { hp: 2, damage: 1 }, difficulty: 'easy' }), va = e.player.maxHp - TABLA[id][0], debe = base.player.maxHp - 5;
    return [va !== debe && `${id}: ${va} corazones de más y deben ser ${debe}`, e.player.damageMultiplier !== base.player.damageMultiplier && `${id}: otra fuerza`].filter(Boolean) as string[];
  })),
  'un cajón dañado no tumba el juego': () => conGuardado(() => {
    const mal: string[] = [];
    for (const raw of ['null', '{', '"hola"', '[]', '7', '{"liberados":"radio"}', '{"liberados":["nadie","radio","radio",3],"escogido":"nadie","marcas":{}}', '{"liberados":[],"escogido":"tupper"}', '{"liberados":["pollito"],"escogido":null,"marcas":["bolillo","x"]}']) {
      localStorage.setItem('duckheist_banda', raw); const b = motor().banda;
      if (b.escogido !== 'pollito') mal.push(`${raw}: escogió ${b.escogido}`);
      if (!Array.isArray(b.liberados) || !Array.isArray(b.marcas) || new Set(b.liberados).size !== b.liberados.length || b.liberados.some(q => !TODOS.includes(q) || q === 'pollito') || b.marcas.some(q => !TODOS.includes(q))) mal.push(`${raw}: ${JSON.stringify(b)}`);
    }
    localStorage.setItem('duckheist_banda', '{"liberados":["ganzua","radio"],"escogido":"radio","marcas":["radio"]}'); const b = motor().banda;
    if (b.escogido !== 'radio' || b.liberados.length !== 2 || b.marcas.join() !== 'radio') mal.push(`el bueno se leyó ${JSON.stringify(b)}`);
    return mal;
  }),
  'liberar guarda al momento y no repite': () => conGuardado(() => {
    const e = motor(); const una = libera(e, 'radio'), dos = libera(e, 'radio'), nada = libera(e, 'pollito'), g = leido();
    return [!una && 'no liberó', dos && 'liberó dos veces', nada && 'liberó al pollito', g?.liberados?.join() !== 'radio' && `guardó ${JSON.stringify(g)}`, !libre(motor(), 'radio') && 'al abrir otra vez sigue preso', !libre(e, 'pollito') && 'el pollito no está libre'];
  }),
  'dos ventanas abiertas no se borran compañeros': () => conGuardado(() => {
    const a = motor(), b = motor(); libera(a, 'radio'); libera(b, 'ganzua'); escoge(a, 'radio'); const g = motor().banda;
    return (!g.liberados.includes('radio') || !g.liberados.includes('ganzua')) && `quedaron ${g.liberados}`;
  }),
  'solo se escoge a quien está libre': () => conGuardado(() => {
    const e = motor(), no = escoge(e, 'bolillo'); libera(e, 'bolillo'); const si = escoge(e, 'bolillo');
    return [no && 'escogió a un preso', !si && 'no lo dejó escoger', quienVa(e) !== 'bolillo' && `va ${quienVa(e)}`, motor().banda.escogido !== 'bolillo' && 'no lo recuerda'];
  }),
  'la marca de pan es de quien escapa en un atraco normal': () => conGuardado(() => {
    const escapa = (quien: Quien, diario = false) => { const e = con(quien, deVerdad); if (diario) { e.gameMode = 'daily'; } e.map.floorIndex = 5; getContentOf(e).pan = { x: 200, y: 100, luz: 1 }; e.run.time = 60; agarrarPan(e); salirALaCalle(e); return e.banda.marcas.join(); };
    const d = escapa('radio', true), r = escapa('radio'), t = escapa('tupper'); return [d !== '' && `en el diario marcó a ${d}`, r !== 'radio' && `marcó a ${r}`, t !== 'radio,tupper' && `luego quedaron ${t}`];
  }),
  'quien ya había ganado trae la marca del pollito': () => conGuardado(() => {
    const nuevo = motor().banda.marcas.length; localStorage.setItem('duckheist_career', JSON.stringify({ runs: 3, wins: 1, difficulty: { normal: { runs: 3, wins: 1 } } })); const e = motor(), ya = e.banda.marcas.join(); libera(e, 'radio');
    return [nuevo > 0 && 'un jugador nuevo trae marca', ya !== 'pollito' && `quien ganó trae ${ya || 'nada'}`, motor().banda.marcas.join() !== 'pollito' && 'se perdió al guardar', sanaBanda({ liberados: ['radio'], marcas: [] }, true).marcas.length > 0 && 'con cajón propio ya no se regala'];
  }),
  'el atraco guardado sigue con quien lo empezó': () => conGuardado(() => {
    const e = con('radio', deVerdad); saveHeistCheckpoint(e); libera(e, 'bolillo'); escoge(e, 'bolillo'); const o = motor(), dice = o.heistCheckpointQuien, va = resumeHeistGame(o), sigue = quienEs(o.player), dibujo = aspectoDe(o); restartCurrentMode(o);
    return [dice !== 'radio' && `la guarida dice que va ${dice}`, !va && 'no retoma', sigue !== 'radio' && `sigue ${sigue}`, dibujo !== 'radio' && `se dibuja ${dibujo}`, o.player.activeItem !== 'interferencia' && 'perdió su aparato', quienEs(o.player) !== 'radio' && `al reiniciar entró ${quienEs(o.player)}`, o.banda.escogido !== 'bolillo' && 'cambió al escogido'];
  }),
  'un atraco guardado de antes es del pollito': () => conGuardado(() => {
    const e = con('pollito', deVerdad); saveHeistCheckpoint(e); const cp = JSON.parse(localStorage.getItem('duckheist_heist_checkpoint')!); delete cp.player.quien; delete cp.player.tupper; delete cp.player.manoFina;
    const mal: string[] = []; for (const quien of [undefined, 'nadie', 7, null]) { cp.player.quien = quien; localStorage.setItem('duckheist_heist_checkpoint', JSON.stringify(cp)); const o = motor(); libera(o, 'tupper'); escoge(o, 'tupper'); if (!resumeHeistGame(o) || quienEs(o.player) !== 'pollito' || o.heistCheckpointQuien !== 'pollito') mal.push(`${quien}: ${quienEs(o.player)}`); }
    return mal;
  }),
  'el sin fin también recuerda con quién vas': () => conGuardado(() => {
    const e = motor(); libera(e, 'ganzua'); escoge(e, 'ganzua'); startEndlessGame(e); const va = quienEs(e.player), vida = e.player.maxHp; e.endless.round = 4;
    localStorage.setItem('duckheist_endless_checkpoint', JSON.stringify({ version: 1, difficulty: 'normal', player: e.player, endless: e.endless, run: e.run, stats: e.stats })); escoge(e, 'pollito'); const o = motor(), dice = o.endlessCheckpointQuien; resumeEndlessGame(o); const sigue = quienEs(o.player);
    const viejo = JSON.parse(localStorage.getItem('duckheist_endless_checkpoint')!); delete viejo.player.quien; localStorage.setItem('duckheist_endless_checkpoint', JSON.stringify(viejo)); const v = motor(); resumeEndlessGame(v);
    return [va !== 'ganzua' && `entró ${va}`, vida < 4 && 'sin vida', dice !== 'ganzua' && `el guardado dice ${dice}`, sigue !== 'ganzua' && `sigue ${sigue}`, quienEs(v.player) !== 'pollito' && `el de antes es de ${quienEs(v.player)}`];
  }),
  'el diario le toca a alguien, igual para todos': () => {
    const antes = fechas('2026-11-20', 30).filter(k => k < BANDA_DESDE && delDia(k) !== 'pollito'), l = fechas(BANDA_DESDE, 60).map(delDia), mal: string[] = [];
    for (let i = 0; i < 60; i += 5) if (new Set(l.slice(i, i + 5)).size !== 5) mal.push(`tanda ${i / 5}: ${l.slice(i, i + 5)}`);
    return [antes.length > 0 && `antes de empezar ya prestaba: ${antes[0]}`, ...mal.slice(0, 3), l.join() !== fechas(BANDA_DESDE, 60).map(delDia).join() && 'cambia solo', new Set(Array.from({ length: 12 }, (_, i) => l.slice(i * 5, i * 5 + 5).join())).size < 4 && 'siempre el mismo orden', l.some((q, i) => i > 0 && q === l[i - 1]) && 'repite dos días seguidos'];
  },
  'el diario presta a quien sigue preso y no lo libera': () => conGuardado(() => fechas(BANDA_DESDE, 5).flatMap(k => enFecha(k, () => {
    const e = motor(); e.testing = true; e.pendingMode = 'daily'; const va = quienVa(e); startDailyChallenge(e); const id = delDia(k), fragil = dailyModifiers(k).includes('GLASS_BEAK');
    return [quienEs(e.player) !== id && `${k}: entró ${quienEs(e.player)} y le toca a ${id}`, va !== id && `${k}: anuncia a ${va}`, e.player.maxHp !== (fragil ? 3 : TABLA[id][0]) && `${k}: ${e.player.maxHp} corazones`, e.banda.liberados.length > 0 && `${k}: liberó`, e.player.weapons[0]?.id !== TABLA[id][2] && `${k}: arma ${e.player.weapons[0]?.id}`].filter(Boolean) as string[];
  }))),
  'pico de cristal deja tres corazones a los cinco': () => conGuardado(() => {
    const vistos = new Map<Quien, number>(); for (const k of fechas(BANDA_DESDE, 120)) if (dailyModifiers(k).includes('GLASS_BEAK') && !vistos.has(delDia(k))) enFecha(k, () => { const e = motor(); e.testing = true; startDailyChallenge(e); vistos.set(delDia(k), e.player.maxHp + e.player.hp / 10); });
    return [vistos.size < 5 && `solo salieron ${[...vistos.keys()]}`, ...[...vistos].filter(([, v]) => v !== 3.3).map(([q, v]) => `${q}: ${v}`)];
  }),
  'la nube lleva y trae a la banda': () => conGuardado(() => {
    const vacio = hasMeaningfulLocalProgress(), e = motor(); libera(e, 'tupper'); escoge(e, 'tupper'); const cuenta = hasMeaningfulLocalProgress({ ...captureLocalGameSave(), storage: { duckheist_banda: localStorage.getItem('duckheist_banda')! } }), copia = captureLocalGameSave(); localStorage.clear(); restoreLocalGameSave(copia); const b = motor().banda;
    const roto = hasMeaningfulLocalProgress({ ...copia, storage: { duckheist_banda: '{"liberados":7}' } });
    return [vacio && 'sin jugar ya cuenta como avance', !cuenta && 'un compañero liberado no cuenta como avance', roto && 'un cajón dañado cuenta como avance', b.escogido !== 'tupper' && `volvió ${JSON.stringify(b)}`];
  }),
  'cada piso tiene su preso hasta que lo liberas': () => conGuardado(() => {
    const e = motor(), l = [0, 1, 2, 3, 4, 5].map(i => presoDe(e, i) ?? '-').join(); libera(e, 'bolillo'); e.gameMode = 'daily'; const d = [1, 2, 3, 4].some(i => presoDe(e, i)); e.gameMode = 'endless'; const s = [1, 2, 3, 4].some(i => presoDe(e, i)); e.gameMode = 'heist';
    return [l !== '-,radio,bolillo,tupper,ganzua,-' && `presos: ${l}`, presoDe(e, 2) !== null && 'Bolillo sigue preso', d && 'hay presos en el diario', s && 'hay presos en el sin fin'];
  }),
  'nadie más usa disfraz': () => conGuardado(() => { const e = con('pollito', { equippedSkin: 'pirate' }), r = con('radio', { equippedSkin: 'pirate' }); return [aspectoDe(e) !== 'pirate' && `el pollito sale de ${aspectoDe(e)}`, aspectoDe(r) !== 'radio' && `Radio sale de ${aspectoDe(r)}`]; }),
};

const VISTAS: KawaiiDuckPose[] = ['down', 'down-right', 'right', 'up-right', 'up', 'left', 'down-left', 'up-left'], NUEVOS = TODOS.slice(1);
const pixeles = (id: string, v: KawaiiDuckPose, n: number) => { const q = cuadroPato(id, v, n)!; return { q, d: q.lienzo.getContext('2d')!.getImageData(0, 0, q.lienzo.width, q.lienzo.height).data, w: q.lienzo.width }; };
const DIBUJO: Casos = {
  'los cuatro tienen su dibujo en las ocho vistas': () => NUEVOS.flatMap(id => ropaDe(id) === ropaDe('robber') ? [`${id} se dibuja como el pollito`] : VISTAS.flatMap(v => [0, 1, 2, 3].map(n => { const { d } = pixeles(id, v, n); let t = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) t++; return t < 260 && `${id} ${v} ${n}: ${t} pixeles`; }))),
  'nadie se confunde con otro': () => TODOS.flatMap((a, i) => TODOS.slice(i + 1).map(b => { const A = pixeles(a === 'pollito' ? 'robber' : a, 'down', 0).d, B = pixeles(b, 'down', 0).d; let t = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) + Math.abs(A[k + 3] - B[k + 3]) > 90) t++; return t < 300 && `${a} y ${b} se parecen: ${t} pixeles distintos`; })),
  'caminan: los pasos cambian': () => NUEVOS.flatMap(id => VISTAS.map(v => { const A = pixeles(id, v, 0).d, B = pixeles(id, v, 1).d; return A.every((x, i) => x === B[i]) && `${id} ${v} no mueve las patas`; })),
  'los ojos van aparte para parpadear': () => NUEVOS.flatMap(id => VISTAS.map(v => { const { q, d, w } = pixeles(id, v, 0), debe = /^up/.test(v) ? 0 : /^(right|left)$/.test(v) ? 1 : 2; if (q.ojos.length !== debe) return `${id} ${v}: ${q.ojos.length} ojos`; return q.ojos.map(([x, y]) => { let claro = 0; for (let j = -1; j < 4; j++) for (let i = -1; i < 3; i++) { const k = ((y + q.dy + j) * w + x + q.dx + i) * 4; if (d[k + 3] && d[k] + d[k + 1] + d[k + 2] > 290) claro++; } return claro < 12 && `${id} ${v}: ojo sobre algo oscuro (${claro})`; }).filter(Boolean).join(); })),
  'las alas que cargan el arma son de su color': () => NUEVOS.map(id => kawaiiHandColors(id).hand === kawaiiHandColors('robber').hand && `${id} trae alas amarillas`),
};

export function revisaBanda(prueba: Prueba) {
  for (const [n, f] of Object.entries({ ...QUIEN, ...DIBUJO, ...INTERFERENCIA, ...EMBISTE, ...PARA_LLEVAR, ...MANO_FINA, ...CELDA, ...RESCATE, ...MUESTRA })) prueba(`banda: ${n}`, () => { const r = f(); return Array.isArray(r) ? r.filter(Boolean) as string[] : r; });
}
