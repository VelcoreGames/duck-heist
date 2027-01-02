// Lo que los menús tienen que decir y hacer con la sucursal: escogerla en el plan, seguirla, su mapa, su ticket y su lugar en Tu carrera.
// La corre revision.tsx junto con las demás pantallas, en PC y en celular.
import { GameState as S, type GameEngine } from '../game/engine';
import { generateMap } from '../game/mapgen';
import { nuevaFuga } from '../atraco/fuga';
import { CAJON_SUCURSAL } from '../sucursal/marcas';
import { SUCURSAL } from '../tren/tren';
import type { Escena } from './revision';

const PLAN = { heistCheckpointFloor: 0, heistCheckpointFuga: false } as const;
const guardado = (e: GameEngine) => Object.assign(e, { heistCheckpointFloor: SUCURSAL + 2, heistCheckpointFuga: false, heistCheckpointDifficulty: 'hard', heistCheckpointSeed: 'PAN-DULCE-CON-CHOCOLATE-2026' });
const lugar = (caja: HTMLElement) => [...caja.querySelectorAll<HTMLElement>('.mn-lugares [aria-pressed=true]')].map(b => b.dataset.id).join();
const foto = (caja: HTMLElement) => caja.querySelector<HTMLCanvasElement>('.mn-banco canvas')?.toDataURL() ?? '', espera = (ms: number) => new Promise(r => setTimeout(r, ms));
const delBanco = (t: string) => /Pan Dorado|Masa Madre|\bbanco\b|\btren\b/i.test(t) && 'habla del banco o del tren';

export const sucursales = (enAtraco: (e: GameEngine) => void): Escena[] => {
  const dentro = (e: GameEngine, n = 1) => { enAtraco(e); e.lugar = 'sucursal'; e.run.lugar = 'sucursal'; e.run.floorReached = n + 1; e.map = generateMap(SUCURSAL + n, 'SUCURSAL-DE-PRUEBA'); e.currentKey = e.map.startKey; e.seenRoomKeys = [...e.map.rooms.keys()]; for (const r of e.map.rooms.values()) { r.revealed = true; if (r.distance < 3) r.visited = r.cleared = true; } };
  /** Las marcas viven en su cajón: se ponen para la pantalla y al revisarla se dejan como estaban. */
  let era: string | null = null; const conMarcas = (m: object) => { era = localStorage.getItem(CAJON_SUCURSAL); localStorage.setItem(CAJON_SUCURSAL, JSON.stringify(m)); }, sinMarcas = () => { if (era === null) localStorage.removeItem(CAJON_SUCURSAL); else localStorage.setItem(CAJON_SUCURSAL, era); };
  const viaje = (outcome: 'victory' | 'death', floor: number) => ({ id: `${Date.now()}-X`, mode: 'heist', difficulty: 'normal', outcome, floor, lugar: 'sucursal', round: 0, time: 9999, enemies: 40, bosses: 6, damage: 900, damageTaken: 3, items: 4, weapons: 1, golden: 24, seed: 'CORTO', weaponIds: [], itemIds: [], activeItemId: null, synergyIds: [], dailyScore: 0 }) as GameEngine['runHistory'][number];
  return [
    { nombre: 'plan, escoger la sucursal', vuelve: S.MENU, pon: (e, a) => { Object.assign(e, PLAN, { lugar: 'banco' }); a.abrir('atraco'); }, comprueba: async ({ e, a, caja, toca, dice, pinta, acomodo }) => {
      const mal: (string | false)[] = []; await espera(120); const banco = foto(caja);
      toca('lugar-sucursal'); await espera(120); mal.push(e.lugar !== 'sucursal' && 'tocarla no la escoge', lugar(caja) !== 'lugar-sucursal' && 'no se ve escogida', !/Entrar a la sucursal/.test(dice()) && 'el botón no cambia', foto(caja) === banco && 'el dibujo no cambia', !/Atraco corto: tres pisos/.test(dice()) && 'no dice que es corto');
      for (const t of ['Ventanillas', 'Oficinas', 'Bóveda chica']) mal.push(!dice().includes(t) && `no sale ${t}`); mal.push(/Almacén|Equipaje/.test(dice()) && 'siguen los pisos de otro lugar', ...await acomodo());
      toca('dificultad-hard'); mal.push(e.difficultyIndex !== 2 && 'la dificultad ya no se escoge', e.lugar !== 'sucursal' && 'cambiar la dificultad la regresa al banco');
      toca('entrar'); mal.push(e.state !== S.HEIST_INTRO && `queda en ${e.state}`); a.irA(S.DIFFICULTY); pinta(); toca('lugar-banco'); mal.push(e.lugar !== 'banco' && 'no regresa al banco'); return mal; } },
    { nombre: 'plan de la sucursal de quien ya ganó', vuelve: S.MENU, pon: (e, a) => { Object.assign(e, PLAN, { lugar: 'sucursal', madUnlocked: true }); e.seBusca = { ganados: ['robber', 'radio'], va: 3, estela: null }; a.abrir('atraco'); }, comprueba: ({ caja, toca, pinta }) => { const n = () => caja.querySelectorAll('[role=radio]').length, sin = n(), marcada = caja.querySelectorAll('[role=radio][aria-checked=true]').length; toca('lugar-banco'); pinta(); return [sin !== 4 && `salen ${sin} dificultades`, marcada !== 1 && 'ninguna dificultad sale escogida', n() !== 5 && 'al volver al banco falta Se busca']; } },
    { nombre: 'sin fin con la sucursal escogida', vuelve: S.MENU, pon: (e, a) => { Object.assign(e, { endlessCheckpointRound: 0, lugar: 'sucursal' }); a.abrir('sinfin'); }, comprueba: ({ caja, dice }) => [!!caja.querySelector('.mn-lugares') && 'deja escoger lugar', /sucursal/i.test(dice()) && 'habla de la sucursal'] },
    { nombre: 'guardado en la sucursal', vuelve: S.MENU, pon: (e, a) => { guardado(e); a.abrir('atraco'); }, comprueba: ({ dice }) => [!/Vas en el piso/.test(dice()) && 'no dice piso', !/2 de 3/.test(dice()) && 'no dice 2 de 3', !/Oficinas, en la sucursal/.test(dice()) && 'no dice dónde'] },
    { nombre: 'empezar otro con la sucursal guardada', vuelve: S.ENDLESS_RESUME, pon: (e, a) => { guardado(e); a.abrir('atraco'); a.empezarOtro(); }, comprueba: ({ dice }) => [!/piso 2 de la sucursal/.test(dice()) && 'no dice en qué piso'] },
    { nombre: 'guarida con la sucursal a medias', pon: (e, a) => { guardado(e); a.aGuarida(); }, comprueba: ({ dice }) => [!/Sucursal, piso 2 de 3/.test(dice()) && 'no dice el piso'] },
    { nombre: 'salir de la sucursal', vuelve: S.PAUSED, pon: (e, a) => { dentro(e, 2); guardado(e); e.gameMode = 'heist'; a.irA(S.PAUSED); a.confirmar('quit'); }, comprueba: ({ dice }) => [!/en el piso 3 de la sucursal/.test(dice()) && 'no dice en qué piso se guarda'] },
    ...[0, 1, 2].map((n): Escena => ({ nombre: `mapa de la sucursal, piso ${n + 1}`, vuelve: S.PLAYING, pon: (e, a) => { dentro(e, n); a.irA(S.PLAYING); a.mapa(); }, comprueba: ({ dice, caja }) => [!dice().includes(`Piso ${n + 1}`) && 'no dice el piso', caja.querySelectorAll('.mn-mapa-salas button').length !== 12 && 'no salen los doce cuartos', /vagón|vagones|tramo/i.test(dice()) && 'habla de vagones'] })),
    { nombre: 'lo que llevo en la sucursal', vuelve: S.PAUSED, pon: (e, a) => { dentro(e, 2); a.irA(S.PAUSED); a.loQueLlevo(); }, comprueba: ({ caja, dice, pinta }) => { caja.querySelector<HTMLElement>('[role=tab]:nth-child(2)')?.click(); pinta(); return [!/Piso 3 · Bóveda chica/.test(dice()) && 'no dice el piso']; } },
    { nombre: 'ticket de la sucursal ganada', vuelve: S.MENU, pon: (e, a) => { dentro(e, 2); e.fuga = { ...nuevaFuga('normal'), pagado: true, fuera: true }; Object.assign(e.run, { bosses: 6, goldenEarned: 44, time: 60 * 431 }); a.irA(S.VICTORY); }, comprueba: ({ dice }) => [!/¡Te llevaste los ahorros!/.test(dice()) && 'el título no es suyo', !/Cochinito roto/.test(dice()) && 'falta el sello', !/3 de 3/.test(dice()) && 'no dice 3 de 3', !/Sucursal del Pan/.test(dice()) && 'el recibo es de otro lugar', delBanco(dice())] },
    { nombre: 'ticket de la sucursal', vuelve: S.MENU, pon: (e, a) => { dentro(e, 1); a.irA(S.GAME_OVER); }, comprueba: ({ dice }) => [!/Llegaste al piso/.test(dice()) && 'no dice piso', !/2 de 3/.test(dice()) && 'no dice 2 de 3', !/Te atraparon en las oficinas/.test(dice()) && 'el título no dice dónde', delBanco(dice())] },
    { nombre: 'carrera con la sucursal ganada', vuelve: S.MENU, pon: (e, a) => { conMarcas({ piso: 3, rotos: 2, tiempos: { normal: 431 } }); e.career.wins = 3; e.difficultyIndex = 1; e.runHistory = [viaje('victory', 3), viaje('death', 2)]; a.abrir('carrera'); e.careerTab = 0; }, comprueba: async ({ e, dice, pinta, acomodo }) => {
      const mal: (string | false)[] = [!/Te lo llevaste 3 veces/.test(dice()) && 'cuenta la sucursal como Pan Dorado', !/Cochinitos rotos\s*2/.test(dice()) && 'no dice cuántos cochinitos', ...await acomodo()];
      e.careerTab = 1; pinta(); mal.push(!/¡Te llevaste los ahorros!/.test(dice()) && 'el atraco ganado dice otra cosa', !/Te atraparon en el piso 2 de la sucursal/.test(dice()) && 'no dice que fue en la sucursal', ...await acomodo()); e.careerTab = 2; pinta(); mal.push(!/7:11/.test(dice()) && 'no sale su mejor tiempo', ...await acomodo()); sinMarcas(); return mal; } },
    { nombre: 'carrera con una sucursal sin terminar', vuelve: S.MENU, pon: (e, a) => { conMarcas({ piso: 2 }); a.abrir('carrera'); e.careerTab = 0; }, comprueba: ({ dice }) => { sinMarcas(); return [!/En la sucursal\s*Piso 2 de 3/.test(dice()) && 'no dice hasta dónde llegaste', /ochinito/.test(dice()) && 'cuenta el final a quien no ha llegado']; } },
  ];
};
