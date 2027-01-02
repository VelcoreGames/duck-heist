// Los retos de cada piso, jugados con el motor de verdad: salen, se cumplen, se pierden, pagan y se guardan.
import { GameState, RoomType } from '../game/constants';
import { resumeHeistGame, createEngine, damagePlayer, enterRoom, getContentOf, handleActiveItem, saveHeistCheckpoint, startDailyChallenge, startGame, type GameEngine } from '../game/engine';

import { generateMap } from '../game/mapgen';
import { esUltimo, TREN } from '../tren/tren';
import { conGuardado, corre, guardia, motorDe, type Prueba } from '../atraco/pruebas';
import { cuentaReto, dichoReto, IDS, PAGA, ponReto, RETOS, sanaReto, seVeReto, type IdReto } from './retos';

/** Un atraco en ese piso con el reto que se pida. */
function con(id: IdReto, piso = 0, semilla = 'RETO1'): GameEngine {
  const e = motorDe('quack_blaster', [], semilla); e.map = generateMap(piso, semilla); e.contents = new Map(); enterRoom(e, e.map.startKey, null); e.state = GameState.PLAYING; e.tutorialRun = false;
  ponReto(e); const r = e.run.reto!; Object.assign(r, { id, van: 0, de: RETOS[id].de?.(e) ?? 1, estado: 'va' }); return e;
}
const sala = (e: GameEngine, t: RoomType, n = 0) => [...e.map.rooms].filter(([, r]) => r.type === t)[n][0];
/** Entra a esa sala, recibe los golpes que se digan y la limpia. */
function limpia(e: GameEngine, k: string, golpes = 0) {
  enterRoom(e, k, null); e.transition.active = false; e.state = GameState.PLAYING; e.bossIntroTimer = 0; const c = getContentOf(e), s = e.map.rooms.get(k)!; if (s.cleared) return; corre(e, 2);
  for (let i = 0; i < golpes; i++) { e.player.iFrames = 0; damagePlayer(e, 1, 'contact'); corre(e, 1); }
  e.player.iFrames = 999; c.enemies.length = 0; c.dangerEventActive = false; c.dangerEventDone = true; c.dangerEventStarted = true; c.alarmTimer = 0; c.refuerzos = { en: 0, puerta: null, hechos: true }; corre(e, 3); if (!s.cleared) throw new Error('no se limpió ' + s.type);
}
const de = (e: GameEngine) => e.run.reto!.estado;

export function revisaRetos(prueba: Prueba) {
  prueba('retos, sale uno en cada piso y en cada tramo, sin repetirse, y siempre el mismo con el mismo código', () => {
    const mal: string[] = []; for (const primero of [0, TREN]) for (const s of ['A1', 'B2', 'C3', 'D4', 'E5']) {
      const saca = () => { const e = motorDe('quack_blaster', [], s), l: string[] = []; delete e.run.retosVistos; for (let p = primero; ; p++) { e.map = generateMap(p, s); e.tutorialRun = false; ponReto(e); l.push(e.run.reto?.id ?? 'ninguno'); if (esUltimo(p)) return l; } };
      const a = saca(), b = saca(); if (a.join() !== b.join()) mal.push(`${s}: cambia`); if (new Set(a).size !== a.length || a.includes('ninguno')) mal.push(`${s} ${primero}: ${a.join()}`); if (RETOS[a[0] as IdReto]?.dureza > 1 && !primero) mal.push(`${s}: empieza con ${a[0]}`);
    } return mal;
  });
  prueba('retos, entre muchos códigos salen todos', () => { const v = new Set<string>(); for (let i = 0; i < 60; i++) { const e = motorDe('quack_blaster', [], 'X' + i); delete e.run.retosVistos; e.tutorialRun = false; for (const p of [1, 3]) { e.map = generateMap(p, 'X' + i); ponReto(e); v.add(e.run.reto!.id); } } return IDS.filter(id => !v.has(id)).map(id => `no salió ${id}`); });
  prueba('retos, el mapa y la suerte del atraco no cambian por el reto', () => {
    const f = (quita: boolean) => { const e = motorDe('quack_blaster', [], 'IGUAL'); if (quita) { delete e.run.reto; } corre(e, 60); return JSON.stringify([...e.map.rooms.values()].map(r => [r.type, r.doors.join()])) + e.player.x; }; return f(false) !== f(true) && 'cambió';
  });
  prueba('retos, limpias: tres salas sin golpes pagan una sola vez', () => {
    const e = con('limpias'), antes = e.player.crumbs; for (let i = 0; i < 3; i++) limpia(e, sala(e, RoomType.COMBAT, i)); const pago = e.run.reto!.paga;
    limpia(e, sala(e, RoomType.COMBAT, 3)); return de(e) !== 'ya' ? `quedó en ${de(e)} con ${e.run.reto!.van}` : e.player.crumbs < antes + pago ? 'no pagó' : e.run.retosYa?.join() !== 'limpias' ? `contó ${e.run.retosYa}` : '';
  });
  prueba('retos, limpias: la sala donde te pegan no cuenta', () => { const e = con('limpias'); limpia(e, sala(e, RoomType.COMBAT, 0), 1); limpia(e, sala(e, RoomType.COMBAT, 1)); return e.run.reto!.van !== 1 && `lleva ${e.run.reto!.van}`; });
  prueba('retos, todas: se cumple al limpiar la última', () => { const e = con('todas'), n = e.run.reto!.de; e.player.hp = 99; [...e.map.rooms].filter(([, r]) => r.type === RoomType.COMBAT || r.type === RoomType.MINIBOSS).forEach(([k], i) => { if (i === n - 1 && de(e) !== 'va') throw new Error('se adelantó'); limpia(e, k); }); return de(e) !== 'ya' && `van ${e.run.reto!.van} de ${n}`; });
  prueba('retos, ráfaga: cuenta a los que caen en seis segundos y olvida a los de antes', () => {
    const cae = (e: GameEngine, cada: number) => { const s = e.map.rooms.get(e.currentKey)!; corre(e, 1); s.cleared = false; for (let i = 0; i < 4; i++) { const g = guardia(e, 300, 176, { hp: 1, maxHp: 1 }); guardia(e, 340, 220); g.hp = 0; e.stats.enemiesDefeated++; getContentOf(e).enemies.splice(getContentOf(e).enemies.indexOf(g), 1); e.player.iFrames = 99; corre(e, cada); } return de(e); };
    const a = cae(con('rafaga'), 60), b = cae(con('rafaga'), 200); return [a !== 'ya' && 'rápido no la cumple', b !== 'va' && 'despacio también'].filter(Boolean) as string[];
  });
  prueba('retos, secreta: basta con entrar', () => { for (let i = 0; i < 40; i++) { const e = con('secreta', 1, 'S' + i), k = [...e.map.rooms].find(([, r]) => r.type === RoomType.SECRET)?.[0]; if (!k) continue; enterRoom(e, k, null); e.transition.active = false; corre(e, 2); return de(e) !== 'ya' && 'no la contó'; } return 'ningún piso la trae'; });
  prueba('retos, cuidado: dos corazones se perdonan y tres no', () => { const f = (n: number) => { const e = con('cuidado', 1); e.player.maxHp = e.player.hp = 20; e.player.firstHitUsed = true; limpia(e, sala(e, RoomType.COMBAT), n); if (de(e) === 'va') limpia(e, sala(e, RoomType.BOSS)); return de(e); }; return f(2) !== 'ya' ? 'con dos la pierde' : f(3) !== 'no' && 'con tres la gana'; });
  prueba('retos, activo: usarlo lo pierde; sin usarlo se cumple con el jefe', () => {
    const a = con('activo'), b = con('activo'); a.player.activeItemCooldown = 0; handleActiveItem(a); limpia(b, sala(b, RoomType.BOSS)); return [de(a) !== 'no' && 'usarlo no lo pierde', de(b) !== 'ya' && 'sin usarlo no paga'].filter(Boolean) as string[];
  });
  prueba('retos, prisa: llegar a tiempo paga y pasarse lo pierde', () => { const a = con('prisa', 1), b = con('prisa', 1); enterRoom(a, sala(a, RoomType.BOSS), null); a.transition.active = false; a.state = GameState.PLAYING; corre(a, 2); b.run.time += b.run.reto!.de; corre(b, 2); return [de(a) !== 'ya' && 'a tiempo no paga', de(b) !== 'no' && 'tarde no lo pierde'].filter(Boolean) as string[]; });
  prueba('retos, sirenas: la del piso nuevo no cuenta y otra sí', () => { const e = con('sirenas', 1); e.alert = 45; e.run.reto!.sirenas = 2; corre(e, 2); const a = de(e); e.alert = 61; corre(e, 2); return a !== 'va' || de(e) !== 'no' ? `${a}, ${de(e)}` : ''; });
  prueba('retos, bolsa: se revisa al entrar con el jefe', () => { const f = (n: number) => { const e = con('bolsa', 1); e.player.crumbs = n; enterRoom(e, sala(e, RoomType.BOSS), null); e.transition.active = false; e.state = GameState.PLAYING; corre(e, 2); return de(e); }; return f(999) !== 'ya' ? 'con muchas no paga' : f(3) !== 'no' && 'con pocas no lo pierde'; });
  prueba('retos, subjefe y jefe: un golpe de más lo pierde', () => {
    const f = (id: IdReto, t: RoomType, n: number) => { const e = con(id, 2); e.player.maxHp = e.player.hp = 20; e.player.firstHitUsed = true; limpia(e, sala(e, t), n); return de(e); };
    return [f('subjefe', RoomType.SUBBOSS, 0) !== 'ya' && 'subjefe limpio no paga', f('subjefe', RoomType.SUBBOSS, 1) !== 'no' && 'subjefe con golpe paga', f('jefe', RoomType.BOSS, 1) !== 'ya' && 'jefe con uno no paga', f('jefe', RoomType.BOSS, 2) !== 'no' && 'jefe con dos paga'].filter(Boolean) as string[];
  });
  prueba('retos, el último piso paga monedas y los demás cada vez más migajas', () => {
    const p = [0, 1, 2, 3, 4, 5].map(k => { const e = con('limpias', k); delete e.run.retosVistos; ponReto(e); return { ...e.run.reto!, d: RETOS[e.run.reto!.id].dureza }; }); return [!p[5].monedas && 'el sexto paga migajas', p.slice(0, 5).some(r => r.monedas) && 'antes paga monedas', p.slice(0, 5).some((r, i) => r.paga !== Math.round(PAGA[r.d] * (1 + i * .15))) && 'la paga no crece'].filter(Boolean) as string[];
  });
  prueba('retos, no hay en el Diario, en el Sin fin ni en la fuga, y el primer piso de tu primer atraco va sin reto', () => conGuardado(() => {
    const e = motorDe(); startDailyChallenge(e); const a = e.run.reto; const b = motorDe(); b.gameMode = 'endless'; delete b.run.reto; ponReto(b); const l = document.createElement('canvas'), c = createEngine(l, l.getContext('2d')!); c.testing = true; c.tutorial.started = false; startGame(c);
    return [a && 'hay en el diario', b.run.reto && 'hay en el Sin fin', c.run.reto && 'hay en el primer piso de la primera vez'].filter(Boolean) as string[];
  }));
  prueba('retos, se guarda a medias y se sigue igual; uno roto se olvida', () => conGuardado(() => {
    const e = con('limpias', 1); e.testing = false; limpia(e, sala(e, RoomType.COMBAT)); saveHeistCheckpoint(e, false); const l = document.createElement('canvas'), o = createEngine(l, l.getContext('2d')!); if (!resumeHeistGame(o)) return 'no siguió';
    const r = o.run.reto; return [r?.id !== 'limpias' && 'perdió el reto', r?.van !== 1 && `lleva ${r?.van}`, sanaReto({ id: 'otro' }) && 'acepta uno que no existe', sanaReto({ ...r, van: 'x' }) && 'acepta una cuenta rota'].filter(Boolean) as string[];
  }));
  prueba('retos, cada texto es corto y cabe', () => IDS.flatMap(id => { const e = con(id, 1), t = dichoReto(e.run.reto!); return t.length > 44 || /undefined|NaN/.test(t + cuentaReto(e.run.reto!)) ? [`${id}: ${t}`] : []; }));
  prueba('retos, peleando solo se asoma cuando cambia', () => { const e = con('todas'); e.run.reto!.avisa = 0; e.run.time = 500; return [seVeReto(e, false) && 'sale peleando', !seVeReto(e, true) && 'no sale con la sala limpia'].filter(Boolean) as string[]; });

}
