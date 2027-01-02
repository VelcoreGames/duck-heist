// Los logros, jugados con el motor de verdad: cuentan lo que dicen, avisan a media partida, pagan una sola vez y guardan lo ganado.
import { GameState, RoomType } from '../game/constants';
import { WEAPONS } from '../game/data';
import { abandonCurrentRun, cobraPendientes, createEngine, enterRoom, getContentOf, resumeHeistGame, saveHeistCheckpoint, startGame, startEndlessGame, type GameEngine } from '../game/engine';
import { SKINS } from '../game/data';
import { CATALOG } from '../game/catalog';
import { conGuardado, corre, type Prueba } from '../atraco/pruebas';
import { IDS } from '../retos/retos';
import { CAJON_LOGROS, cobraLogros, leeLogros, LOGROS, logros, logrosDelCamino, sanaLogros } from './logros';

/** Un atraco de verdad, de los que se guardan. */
function nuevo(semilla = 'LOGRO1'): GameEngine { const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!); e.seedInput = semilla; e.metaLevels = {}; e.difficulty = 'normal'; startGame(e); e.floorIntroTimer = 0; e.state = GameState.PLAYING; e.run.time = 600; return e; }
const pierde = (e: GameEngine) => { e.player.hp = 0; e.player.iFrames = 0; for (let i = 0; i < 400 && e.state !== GameState.GAME_OVER; i++) corre(e, 1); if (e.state !== GameState.GAME_OVER) throw new Error(`no terminó: ${e.state}`); };
const entra = (e: GameEngine, t: RoomType) => { const k = [...e.map.rooms].find(([, r]) => r.type === t)?.[0]; if (!k) return false; enterRoom(e, k, null); e.transition.active = false; e.state = GameState.PLAYING; e.bossIntroTimer = 0; return true; };
const vacia = (e: GameEngine) => { const c = getContentOf(e); e.player.iFrames = 999; c.enemies.length = 0; c.dangerEventActive = false; c.dangerEventDone = true; c.dangerEventStarted = true; c.alarmTimer = 0; c.refuerzos = { en: 0, puerta: null, hechos: true }; corre(e, 3); };
const cobrado = (id: string) => leeLogros().cobrados.includes(id);

export function revisaLogros(prueba: Prueba) {
  prueba('logros, cada uno da algo, se entiende y no se repite', () => LOGROS.flatMap(l => [!l.monedas === !l.ropa && `${l.id}: da ${l.monedas} y ${l.ropa}`, l.dice.length > 52 && `${l.id}: texto largo`, l.nombre.length > 24 && `${l.id}: nombre largo`, LOGROS.filter(x => x.id === l.id || x.nombre === l.nombre).length > 1 && `${l.id}: repetido`, l.de < 1 && `${l.id}: pide ${l.de}`].filter((x): x is string => !!x)));
  prueba('logros, toda la ropa que se gana con ellos existe, no se vende y dice lo mismo en el armario', () => {
    const mal = LOGROS.filter(l => l.ropa).flatMap(l => { const s = SKINS.find(k => k.id === l.ropa); return !s ? [`${l.id}: no existe ${l.ropa}`] : [s.cost > 0 && `${s.id} se vende`, l.id !== 'tren_burbujas' && s.gana !== l.dice && `${s.id}: «${s.gana}» y «${l.dice}»`].filter((x): x is string => !!x); });
    return [...mal, ...SKINS.filter(s => s.gana && !s.temporada && !LOGROS.some(l => l.ropa === s.id)).map(s => `${s.id} no se puede ganar`)];
  });
  prueba('logros, se pueden juntar las cosas y combinaciones que piden', () => { const n = CATALOG.filter(c => c.category !== 'skins').length, m = CATALOG.filter(c => c.category === 'synergies').length; return [n < 130 && `solo hay ${n} cosas`, m < 14 && `solo hay ${m} combinaciones`].filter((x): x is string => !!x); });
  prueba('logros, terminar un atraco paga el primero una sola vez', () => conGuardado(() => {
    const e = nuevo(), antes = e.totalGoldenCrumbs; pierde(e); const a = e.totalGoldenCrumbs - antes, guardado = Number(localStorage.getItem('duckheist_golden') ?? NaN), o = nuevo('LOGRO2'), b0 = o.totalGoldenCrumbs; pierde(o);
    return [!e.run.logros?.includes('first_run') && `dio ${e.run.logros}`, a < 10 && `pagó ${a}`, !cobrado('first_run') && 'no queda apuntado', b0 !== e.totalGoldenCrumbs && `no se guardaron las monedas: ${b0} y ${e.totalGoldenCrumbs} (${guardado})`, o.run.logros?.includes('first_run') && 'lo paga otra vez'].filter((x): x is string => !!x);
  }));
  prueba('logros, la ropa se queda aunque te atrapen y el ticket dice cuál', () => conGuardado(() => {
    const e = nuevo(); e.career.totalBosses = 29; e.run.bosses = 1; pierde(e); const o = nuevo('OTRO');
    return [!e.unlockedSkins.includes('luchador') && 'no la dio', e.run.ropa !== 'luchador' && `el ticket dice ${e.run.ropa}`, !o.unlockedSkins.includes('luchador') && 'no se guardó'].filter((x): x is string => !!x);
  }));
  prueba('logros, a media partida avisa una sola vez y cobra hasta el final', () => conGuardado(() => {
    const e = nuevo(); e.career.totalEnemies = 99; const antes = e.totalGoldenCrumbs; corre(e, 100); if (e.run.logrosDichos?.length) return 'avisó antes de tiempo'; e.stats.enemiesDefeated = 1; corre(e, 100); const a = e.run.avisoLogro?.ids.join(), m = e.totalGoldenCrumbs - antes; e.run.avisoLogro = undefined; corre(e, 200);
    const otra = e.run.avisoLogro as unknown; pierde(e); return [a !== 'enemy_100' && `avisó ${a}`, m !== 0 && 'pagó antes de terminar', !!otra && 'avisó otra vez', !e.run.logros?.includes('enemy_100') && 'no lo cobró al final'].filter((x): x is string => !!x);
  }));
  prueba('logros, guardias con armas de cerca: cuentan solo esas', () => { const e = nuevo(); e.career.weapons = { rolling_bat: { runs: 1, wins: 0, shots: 0, damage: 0, kills: 150 }, quack_blaster: { runs: 1, wins: 0, shots: 0, damage: 0, kills: 900 } }; const a = logros(e).find(l => l.id === 'cerca_200')!; e.run.weaponStats = { bread_sword: { shots: 0, damage: 0, kills: 60 } }; return [!WEAPONS.rolling_bat?.cerca && 'el rodillo no es de cerca', !WEAPONS.bread_sword?.cerca && 'la espada no es de cerca', a.lleva !== 150 && `lleva ${a.lleva}`, !logrosDelCamino(e).includes('cerca_200') && 'no junta los de este atraco'].filter((x): x is string => !!x); });
  prueba('logros, sala secreta: cuenta la primera vez que entras', () => conGuardado(() => { for (let i = 0; i < 40; i++) { const e = nuevo('SEC' + i); if (!entra(e, RoomType.SECRET)) continue; entra(e, RoomType.START); entra(e, RoomType.SECRET); const n = e.run.secretas; pierde(e); return n !== 1 ? `contó ${n}` : leeLogros().secretas !== 1 && `quedó en ${leeLogros().secretas}`; } return 'ningún piso la trae'; }));
  prueba('logros, piso sin que te toquen: un golpe lo quita', () => conGuardado(() => { const f = (golpe: number) => { const e = nuevo('INT'); e.run.dmgTaken = golpe; entra(e, RoomType.BOSS); vacia(e); return e.run.intactos ?? 0; }; return f(0) !== 1 ? `sin golpes cuenta ${f(0)}` : f(.5) !== 0 && 'con golpe también'; }));
  prueba('logros, los retos se apuntan con su tipo al terminar', () => conGuardado(() => { const e = nuevo(); e.run.retosYa = ['limpias', 'jefe']; pierde(e); const o = nuevo('B'); o.run.retosYa = ['limpias']; pierde(o); const l = leeLogros(); return [l.retos !== 3 && `retos ${l.retos}`, l.tipos.join() !== IDS.filter(id => id === 'limpias' || id === 'jefe').join() && `tipos ${l.tipos}`, !cobrado('reto_1') && 'no cobró el primero'].filter((x): x is string => !!x); }));
  prueba('logros, el arma del taller cuenta su nivel', () => conGuardado(() => { const e = nuevo(); e.player.weapons[0] = { ...WEAPONS.quack_blaster, nivel: 4 }; pierde(e); return leeLogros().arma !== 4 ? `quedó ${leeLogros().arma}` : !cobrado('taller_4') && 'no lo cobró'; }));
  prueba('logros, lo de antes se cobra en la guarida y se dice ahí', () => conGuardado(() => {
    const e = nuevo(); e.career.runs = 30; e.career.wins = 6; e.career.totalEnemies = 1500; const antes = e.totalGoldenCrumbs; cobraPendientes(e); const a = e.logrosNuevos?.ids ?? [], m = e.totalGoldenCrumbs - antes; cobraPendientes(e);
    return [!['first_run', 'first_win', 'win_5', 'enemy_100', 'enemy_1000', 'runs_25'].every(id => a.includes(id)) && `dio ${a}`, m !== 10 + 40 + 15 + 60 + 40 && `pagó ${m}`, e.totalGoldenCrumbs !== antes + m && 'paga otra vez', !e.unlockedSkins.includes('mariachi') && 'falta su ropa', !e.logrosNuevos?.avisa && 'no lo dice'].filter((x): x is string => !!x);
  }));
  prueba('logros, guardar y salir no los pierde ni los repite', () => conGuardado(() => {
    const e = nuevo(); e.run.secretas = 2; e.run.retosYa = ['bolsa']; e.run.logrosDichos = ['enemy_100']; saveHeistCheckpoint(e, false); abandonCurrentRun(e); if (leeLogros().secretas) return 'apuntó sin terminar'; const l = document.createElement('canvas'), o = createEngine(l, l.getContext('2d')!); if (!resumeHeistGame(o)) return 'no siguió';
    return [o.run.secretas !== 2 && `secretas ${o.run.secretas}`, o.run.retosYa?.join() !== 'bolsa' && `retos ${o.run.retosYa}`, o.run.logrosDichos?.join() !== 'enemy_100' && 'volvería a avisar'].filter((x): x is string => !!x);
  }));
  prueba('logros, en Sin fin la ronda cuenta en el momento', () => conGuardado(() => { const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!); startEndlessGame(e); e.endless.round = 10; return !logrosDelCamino(e).includes('endless_10') && 'no avisa'; }));
  prueba('logros, un cajón roto no rompe nada ni da premios', () => conGuardado(() => {
    const m = [null, 5, [], 'x', { secretas: -3, retos: 'x', tipos: [1, 'raro', 'jefe'], arma: 99, cobrados: ['raro', 'first_run', 'first_run'] }].map(sanaLogros), u = m[4]; localStorage.setItem(CAJON_LOGROS, '{roto'); const e = nuevo(), n = cobraLogros(e);
    return [m.slice(0, 4).some(x => x.secretas || x.retos || x.tipos.length || x.cobrados.length) && 'inventa cuentas', u.secretas !== 0 && `secretas ${u.secretas}`, u.tipos.join() !== 'jefe' && `tipos ${u.tipos}`, u.arma > 4 && `arma ${u.arma}`, u.cobrados.join() !== 'first_run' && `cobrados ${u.cobrados}`, n.length > 0 && `dio ${n}`].filter((x): x is string => !!x);
  }));
}
