// Escenas de los logros en los menús: el aviso de la guarida, la hoja en Carrera, la ropa en el armario y el ticket.
import { GameState as S } from '../game/constants';
import { SKINS } from '../game/data';
import type { GameEngine } from '../game/engine';
import { CAJON_LOGROS, LOGROS } from '../logros/logros';
import type { Escena } from './revision';

const ROPA = LOGROS.filter(l => l.ropa), LARGO = [...LOGROS].sort((a, b) => b.nombre.length - a.nombre.length)[0];
let era: string | null | undefined;
const con = (m: object) => { era = localStorage.getItem(CAJON_LOGROS); localStorage.setItem(CAJON_LOGROS, JSON.stringify(m)); };
/** Deja el cajón como estaba. */
export const sinLogros = (e: GameEngine) => { delete e.logrosNuevos; if (era === undefined) return; if (era === null) localStorage.removeItem(CAJON_LOGROS); else localStorage.setItem(CAJON_LOGROS, era); era = undefined; };
export function logrosDe(enAtraco: (e: GameEngine) => void): Escena[] {
  const aviso = (nombre: string, ids: string[], dice: RegExp): Escena => ({ nombre: `guarida, ${nombre}`, pon: (e, a) => { e.logrosNuevos = { ids, avisa: true }; a.aGuarida(); }, comprueba: async ({ e, caja, dice: lee, toca, acomodo }) => {
    const mal = [!dice.test(lee()) && `dice: ${caja.querySelector('.am-tarjeta')?.textContent}`]; toca('logros-listo'); await acomodo(); mal.push(!!caja.querySelector('.am-tarjeta') && 'no se cierra', !!e.logrosNuevos?.avisa && 'volvería a salir'); return mal; } });
  const hoja = (nombre: string, cobrados: string[], cual: string, mira: NonNullable<Escena['comprueba']>): Escena => ({ nombre: `carrera, ${nombre}`, vuelve: S.MENU, pon: (e, a) => { con({ cobrados, secretas: 3, retos: 4, tipos: ['limpias', 'jefe'] }); e.logrosNuevos = { ids: cobrados.slice(0, 2), avisa: false }; e.unlockedSkins = ['robber', ...LOGROS.filter(l => l.ropa && cobrados.includes(l.id)).map(l => l.ropa!)]; a.abrir('carrera'); e.careerTab = 5; },
    comprueba: async q => { q.toca('logro-' + LOGROS.findIndex(l => l.id === cual)); await q.acomodo(); return mira(q); } });
  return [
    aviso('muchos logros de antes', LOGROS.slice(0, 11).map(l => l.id), /11 logros[\s\S]*Ya cumplidos: \d+ monedas y 5 aspectos/),
    aviso('un logro con ropa', ['boss_30'], /A dos de tres caídas[\s\S]*Logro cumplido: el Pato Luchador/), aviso('un logro con monedas', [LARGO.id], /Logro cumplido: \d+ monedas/),
    { nombre: 'guarida, del aviso a la hoja de logros', vuelve: S.MENU, pon: (e, a) => { e.logrosNuevos = { ids: ['first_run'], avisa: true }; a.aGuarida(); a.avisoLogros(true); }, comprueba: ({ caja, e }) => [!caja.querySelector('.mn-logros') && 'no abre la hoja de logros', !!e.logrosNuevos?.avisa && 'el aviso sigue ahí'] },
    hoja('logros a medias', [], 'secreta_5', ({ dice }) => [!/Llevas 3 de 5/.test(dice()) && 'no dice cuánto llevas', !/Da el Pato Explorador/.test(dice().replace(/\s+/g, ' ')) && 'no dice qué da', /Ver en el armario/.test(dice()) && 'manda al armario sin tenerlo']),
    hoja('todos los logros', LOGROS.map(l => l.id), 'win_hard', ({ dice, caja, toca, e }) => { const mal = [caja.querySelectorAll('.mn-logro[data-listo]').length !== LOGROS.length && 'falta alguno', caja.querySelectorAll('.mn-logro small').length !== LOGROS.length && 'alguno no dice logrado', !new RegExp(`${LOGROS.length} de ${LOGROS.length}`).test(dice()) && 'no dice cuántos']; toca('al-armario'); mal.push(SKINS[e.wardrobeIndex].id !== 'catrin' && 'no abre su ropa en el armario'); return mal; }),
    ...ROPA.filter(l => l.id !== 'tren_burbujas').slice(0, 2).map((l): Escena => ({ nombre: `armario, ${SKINS.find(s => s.id === l.ropa)!.name.toLowerCase()} sin ganar`, vuelve: S.MENU, pon: (e, a) => { e.unlockedSkins = ['robber']; e.equippedSkin = 'robber'; e.totalGoldenCrumbs = 9999; a.abrir('armario'); a.verAspecto(SKINS.findIndex(s => s.id === l.ropa)); },
      comprueba: ({ e, dice, toca }) => { const mal = [!dice().includes(l.dice) && 'no dice cómo se gana']; toca('usar'); mal.push(e.unlockedSkins.includes(l.ropa!) && 'se pudo comprar'); return mal; } })),
    { nombre: 'ticket perdido con logros', vuelve: S.MENU, pon: (e, a) => { enAtraco(e); Object.assign(e.run, { floorReached: 3, bosses: 7, goldenEarned: 36, time: 60 * 922, logros: ['enemy_1000', 'boss_30', LARGO.id], ropa: 'luchador' }); a.irA(S.GAME_OVER); },
      comprueba: ({ dice }) => [!/Ganaste el Pato Luchador/.test(dice()) && 'no dice qué ropa ganó', !/Logro: terror del banco\s*\+60/.test(dice()) && 'falta el logro de monedas', !/Logro: a dos de tres caídas\s*Luchador/.test(dice()) && 'falta el logro de ropa', !dice().includes(`+${36 + 60 + (LARGO.monedas ?? 0)}`) && 'no suma las monedas'] },
  ];
}
