// Lo que los menús tienen que decir y hacer con el tren: escogerlo en el plan, seguirlo, el mapa en fila y su ticket.
// La corre revision.tsx junto con las demás pantallas, en PC y en celular.
import { GameState as S, type GameEngine } from '../game/engine';
import { generateMap } from '../game/mapgen';
import { TREN } from '../tren/tren';
import type { Escena } from './revision';

const PLAN = { heistCheckpointFloor: 0, heistCheckpointFuga: false } as const;
const guardado = (e: GameEngine) => Object.assign(e, { heistCheckpointFloor: TREN + 3, heistCheckpointFuga: false, heistCheckpointDifficulty: 'hard', heistCheckpointSeed: 'PAN-DULCE-CON-CHOCOLATE-2026' });
const lugar = (caja: HTMLElement) => [...caja.querySelectorAll<HTMLElement>('.mn-lugares [aria-pressed=true]')].map(b => b.dataset.id).join();
const foto = (caja: HTMLElement) => caja.querySelector<HTMLCanvasElement>('.mn-banco canvas')?.toDataURL() ?? '', espera = (ms: number) => new Promise(r => setTimeout(r, ms));

export const trenes = (enAtraco: (e: GameEngine) => void): Escena[] => {
  const enTren = (e: GameEngine, tramo = 1) => { enAtraco(e); e.run.lugar = 'tren'; e.run.floorReached = tramo + 1; e.map = generateMap(TREN + tramo, 'TREN-DE-PRUEBA'); e.currentKey = '1,0'; e.seenRoomKeys = [...e.map.rooms.keys()]; for (const [k, r] of e.map.rooms) { r.revealed = true; if (['0,0', '1,0', '2,0', '3,0'].includes(k)) r.visited = r.cleared = true; } };
  return [
    { nombre: 'plan, escoger el tren', vuelve: S.MENU, pon: (e, a) => { Object.assign(e, PLAN, { lugar: 'banco' }); a.abrir('atraco'); }, comprueba: async ({ e, a, caja, toca, dice, pinta, acomodo }) => {
      const mal: (string | false)[] = [lugar(caja) !== 'lugar-banco' && `empieza en ${lugar(caja)}`, !/Entrar al banco/.test(dice()) && 'el botón no dice Entrar al banco']; await espera(120); const banco = foto(caja);
      toca('lugar-tren'); await espera(120); mal.push(e.lugar !== 'tren' && 'tocarlo no lo escoge', lugar(caja) !== 'lugar-tren' && 'no se ve escogido', !/Subir al tren/.test(dice()) && 'el botón no cambia', foto(caja) === banco && 'el dibujo no cambia', !/Más difícil que el banco/.test(dice()) && 'no avisa que es más difícil');
      for (const t of ['Equipaje', 'Pasajeros', 'Comedor', 'Máquina']) mal.push(!dice().includes(t) && `no sale ${t}`); mal.push(/Bóveda|Almacén/.test(dice()) && 'siguen los pisos del banco', ...await acomodo());
      toca('dificultad-hard'); mal.push(e.difficultyIndex !== 2 && 'la dificultad ya no se escoge', e.lugar !== 'tren' && 'cambiar la dificultad lo regresa al banco');
      toca('entrar'); mal.push(e.state !== S.HEIST_INTRO && `queda en ${e.state}`); a.irA(S.DIFFICULTY); pinta(); toca('lugar-banco'); mal.push(e.lugar !== 'banco' && 'no regresa al banco'); return mal; } },
    { nombre: 'plan del tren de quien ya ganó', vuelve: S.MENU, pon: (e, a) => { Object.assign(e, PLAN, { lugar: 'tren', madUnlocked: true }); e.seBusca = { ganados: ['robber', 'radio'], va: 3, estela: null }; a.abrir('atraco'); }, comprueba: ({ dice, caja }) => [/Más difícil que el banco/.test(dice()) && 'le avisa a quien ya ganó', caja.querySelectorAll('[role=radio]').length !== 5 && 'falta Se busca'] },
    { nombre: 'sin fin con el tren escogido', vuelve: S.MENU, pon: (e, a) => { Object.assign(e, { endlessCheckpointRound: 0, lugar: 'tren' }); a.abrir('sinfin'); }, comprueba: ({ caja, dice }) => [!!caja.querySelector('.mn-lugares') && 'deja escoger el tren', /Subir al tren/.test(dice()) && 'dice Subir al tren'] },
    { nombre: 'guardado en el tren', vuelve: S.MENU, pon: (e, a) => { guardado(e); a.abrir('atraco'); }, comprueba: ({ dice }) => [!/Vas en el tramo/.test(dice()) && 'no dice tramo', !/3 de 4/.test(dice()) && 'no dice 3 de 4', !/Comedor/.test(dice()) && 'no dice Comedor', /piso/i.test(dice()) && 'dice piso'] },
    { nombre: 'empezar otro con el tren guardado', vuelve: S.ENDLESS_RESUME, pon: (e, a) => { guardado(e); a.abrir('atraco'); a.empezarOtro(); }, comprueba: ({ dice }) => [!/tramo 3 del tren/.test(dice()) && 'no dice en qué tramo'] },
    { nombre: 'guarida con el tren a medias', pon: (e, a) => { guardado(e); a.aGuarida(); }, comprueba: ({ dice }) => [!/Vas en el tramo 3 de 4/.test(dice()) && 'no dice el tramo'] },
    { nombre: 'salir del tren', vuelve: S.PAUSED, pon: (e, a) => { enTren(e, 2); guardado(e); e.gameMode = 'heist'; a.irA(S.PAUSED); a.confirmar('quit'); }, comprueba: ({ dice }) => [!/en el tramo 3 del tren/.test(dice()) && 'no dice en qué tramo se guarda'] },
    ...[0, 1, 2, 3].map((n): Escena => ({ nombre: `mapa del tren, tramo ${n + 1}`, vuelve: S.PLAYING, pon: (e, a) => { enTren(e, n); a.irA(S.PLAYING); a.mapa(); }, comprueba: ({ dice, caja, toca }) => {
      const salas = [...caja.querySelectorAll<HTMLElement>('.mn-mapa-salas button')], fila = salas.filter(b => /,0$/.test(b.dataset.id!)).sort((x, y) => x.offsetLeft - y.offsetLeft), tops = new Set(fila.map(b => b.offsetTop)); toca('sala-7,0');
      return [!dice().includes(`Tramo ${n + 1}`) && 'no dice el tramo', salas.length !== 13 && `salen ${salas.length} vagones`, fila.length !== 9 && 'la fila no tiene nueve', tops.size !== 1 && 'la fila no va derecha', fila.map(b => b.dataset.id).join() !== Array.from({ length: 9 }, (_, i) => `sala-${i},0`).join() && 'no va de la cola a la máquina', !/Subjefe/.test(dice()) && 'tocar un vagón no dice qué es', !/vagones? limpio/.test(dice()) && 'no cuenta vagones']; } })),
    { nombre: 'lo que llevo en el tren', vuelve: S.PAUSED, pon: (e, a) => { enTren(e); a.irA(S.PAUSED); a.loQueLlevo(); }, comprueba: ({ caja, dice, pinta }) => { caja.querySelector<HTMLElement>('[role=tab]:nth-child(2)')?.click(); pinta(); return [!/Tramo 2 · Pasajeros/.test(dice()) && 'no dice el tramo']; } },
    { nombre: 'ticket del tren', vuelve: S.MENU, pon: (e, a) => { enTren(e, 2); a.irA(S.GAME_OVER); }, comprueba: ({ dice }) => [!/Llegaste al tramo/.test(dice()) && 'no dice tramo', !/3 de 4/.test(dice()) && 'no dice 3 de 4', !/Te atraparon en el vagón comedor/.test(dice()) && 'el título no dice dónde', !/Tren del Pan/.test(dice()) && 'el recibo es del banco'] },
    { nombre: 'carrera con un tren', vuelve: S.MENU, pon: (e, a) => { e.runHistory = [{ id: `${Date.now()}-X`, mode: 'heist', difficulty: 'normal', outcome: 'death', floor: 2, lugar: 'tren', round: 0, time: 9999, enemies: 40, bosses: 1, damage: 900, damageTaken: 3, items: 4, weapons: 1, golden: 12, seed: 'TREN', weaponIds: [], itemIds: [], activeItemId: null, synergyIds: [], dailyScore: 0 }]; a.abrir('carrera'); e.careerTab = 1; }, comprueba: ({ dice }) => [!/Te atraparon en el tramo 2 del tren/.test(dice()) && 'no dice que fue en el tren'] },
  ];
};
