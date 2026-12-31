// Lo que los menús tienen que decir y hacer con la Rosca de Reyes: la charola de la guarida, su ropa en el armario y el ticket.
// La corre revision.tsx junto con las demás pantallas, en PC y en celular. La fecha y el cajón se fingen, y al terminar quedan como estaban.
import { amigos } from '../amigos/amigos';
import { nuevaFuga } from '../atraco/fuga';
import type { Quien } from '../banda/banda';
import { GameState as S, type GameEngine } from '../game/engine';
import { SKINS } from '../game/data';
import { CAJON_ROSCA } from '../rosca/charola';
import { nuevaRosca } from '../rosca/rosca';
import { ponFecha } from '../rosca/revisaRosca';
import type { Escena } from './revision';

let deja: (() => void) | null = null;
/** Quita la fecha y la charola fingidas, y regresa el armario de antes. */
export const sinRosca = () => { deja?.(); deja = null; };
const con = (e: GameEngine, dia: number, van: number, ganada = false) => {
  sinRosca(); const era = localStorage.getItem(CAJON_ROSCA), ropa = [...e.unlockedSkins], trae = e.equippedSkin, monedas = e.totalGoldenCrumbs, quita = ponFecha(1, dia);
  deja = () => { quita(); if (era === null) localStorage.removeItem(CAJON_ROSCA); else localStorage.setItem(CAJON_ROSCA, era); e.unlockedSkins = ropa; e.equippedSkin = trae; e.totalGoldenCrumbs = monedas; };
  localStorage.setItem(CAJON_ROSCA, JSON.stringify({ anio: 2027, van, ganada })); if (ganada && !ropa.includes('rosca')) e.unlockedSkins = [...ropa, 'rosca'];
};
const TODOS: Quien[] = ['radio', 'bolillo', 'tupper', 'ganzua'], LARGO = 'Dani_dani_dani_dani1', VER = SKINS.findIndex(s => s.id === 'rosca');
const tapa = (caja: HTMLElement, que: string, a: string) => { const p = caja.querySelector(que)?.getBoundingClientRect(), q = caja.querySelector(a)?.getBoundingClientRect(); return !p || !q ? `falta ${!p ? que : a}` : Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1 && `${que} tapa ${a}`; };
const dentro = (caja: HTMLElement, que: string) => { const p = caja.querySelector(que)?.getBoundingClientRect(), q = caja.querySelector('.mn-sala')!.getBoundingClientRect(); return !p ? `falta ${que}` : (p.left < q.left - 1 || p.right > q.right + 1 || p.top < q.top - 1 || p.bottom > q.bottom + 1) && `${que} se sale de la sala`; };
const letrero = (caja: HTMLElement) => caja.querySelector('.mn-charola-letrero')?.textContent?.replace(/\u00a0/g, ' ') ?? '';
const enGuarida = (nombre: string, dia: number, van: number, pc: string, cel: string, extra: { ganada?: boolean; antes?: (e: GameEngine) => void; mira?: Escena['comprueba'] } = {}): Escena => ({ nombre: `rosca, guarida ${nombre}`,
  pon: (e, a) => { con(e, dia, van, extra.ganada); extra.antes?.(e); a.aGuarida(); }, comprueba: async x => {
    const { caja } = x, dice = letrero(caja), va = caja.querySelector('[data-acomodo=compacto]') ? cel : pc, mal = [dice !== va && `la charola dice «${dice}» y no «${va}»`, dentro(caja, '.mn-charola-boton'), dentro(caja, '.mn-charola-letrero'), tapa(caja, '.mn-charola-letrero', '.mn-equipo-letrero')];
    return [...mal, ...(await extra.mira?.(x)) ?? []]; } });

export const roscas = (enAtraco: (e: GameEngine) => void): Escena[] => {
  /** Un atraco del 6 de enero que ya acabó: `van` rebanadas de ocho. */
  const acaba = (e: GameEngine, van: number, corona: boolean, completa: boolean) => { con(e, 6, completa ? 12 : 4, completa); enAtraco(e); e.run.rosca = { ...nuevaRosca(), van, ...(corona ? { corona: 0 } : {}), ...(completa ? { completa: true } : {}) }; e.player.corona = corona || undefined; Object.assign(e.run, { floorReached: 6, bosses: 12, goldenEarned: 1336, time: 60 * 7322 }); };
  return [
    enGuarida('el primer día', 2, 0, '0 de 12quedan 8 días', '0 de 128 días', { mira: async ({ caja, toca, acomodo, dice, pinta }) => {
      if (caja.querySelector('.mn-charola-dice')) return ['la explicación sale sin pedirla']; toca('rosca'); await acomodo(); const t = dice(), p = caja.querySelectorAll('.mn-charola-dice p').length;
      const mal = [p !== 3 && `explica en ${p} líneas`, !/ocho rebanadas/.test(t) && 'no dice cuántas hay', !/aunque pierdas/.test(t) && 'no dice que se quedan', !/Con doce te ganas el Pato rosca/.test(t) && 'no dice qué ganas', dentro(caja, '.mn-charola-dice'), tapa(caja, '.mn-charola-dice', '.mn-charola-letrero'), caja.querySelector('[data-id=rosca]')?.getAttribute('aria-expanded') !== 'true' && 'el botón no dice que está abierta', ...await acomodo()];
      toca('rosca'); mal.push(!!caja.querySelector('.mn-charola-dice') && 'no se cierra al tocarla otra vez'); toca('rosca'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); pinta(); await acomodo(); mal.push(!!caja.querySelector('.mn-charola-dice') && 'Esc no la cierra'); return mal; } }),
    enGuarida('con toda la banda y una invitación', 6, 5, '5 de 12quedan 4 días', '5 de 124 días', { antes: e => { e.banda = { liberados: [...TODOS], escogido: 'radio', marcas: [] }; amigos.finge({ estado: 'lista', yo: 'Ana_R', invitan: [{ u: LARGO, aspecto: 'king', codigo: 'ACDEF' }] }); }, mira: ({ caja, dice }) => [!dice().includes(LARGO) && 'no sale quién invita', tapa(caja, '.mn-charola-boton', '.am-tarjeta'), caja.querySelectorAll('.mn-compi').length !== 5 && 'falta alguien de la banda'] }),
    enGuarida('a un día de acabar', 9, 11, '11 de 12queda 1 día', '11 de 121 día'),
    enGuarida('completa el último día', 10, 12, 'Completa', 'Completa', { ganada: true, mira: ({ dice, toca }) => { toca('rosca'); return [!/ya es tuyo: está en el armario/.test(dice()) && 'no dice que ya tienes la ropa']; } }),
    { nombre: 'rosca, guarida cuando ya pasó', pon: (e, a) => { con(e, 11, 5); a.aGuarida(); }, comprueba: ({ caja, dice }) => [!!caja.querySelector('.mn-charola') && 'la charola sigue ahí', /rosca/i.test(dice()) && 'todavía habla de la rosca'] },
    { nombre: 'rosca, armario por ganar', vuelve: S.MENU, pon: (e, a) => { con(e, 8, 5); e.totalGoldenCrumbs = 99999; a.abrir('armario'); a.verAspecto(VER); }, comprueba: ({ e, dice, toca, caja }) => { const t = dice(); toca('usar'); return [!/doce rebanadas de rosca, del 2 al 10 de enero\. Llevas 5 de 12\./.test(t) && 'no dice cómo se gana', !/No se compra/.test(t) && 'deja comprarla', e.unlockedSkins.includes('rosca') && 'se la lleva sin ganarla', caja.querySelectorAll('.mn-percha').length !== SKINS.length && 'no salen todas']; } },
    { nombre: 'rosca, armario cuando ya pasó', vuelve: S.MENU, pon: (e, a) => { con(e, 11, 5); a.abrir('armario'); }, comprueba: ({ caja }) => [!!caja.querySelector('[data-id=aspecto-rosca]') && 'sigue saliendo a quien no la ganó', caja.querySelectorAll('.mn-percha').length !== SKINS.length - 1 && 'falta otro aspecto'] },
    { nombre: 'rosca, armario de quien la ganó', vuelve: S.MENU, pon: (e, a) => { con(e, 11, 12, true); a.abrir('armario'); a.verAspecto(VER); }, comprueba: ({ e, toca, dice }) => { const t = dice(); toca('usar'); return [/Llevas|Se gana juntando/.test(t) && 'le pide ganarla otra vez', e.equippedSkin !== 'rosca' && 'no se la pudo poner', !/Lo traes puesto/.test(dice()) && 'no dice que la trae puesta']; } },
    { nombre: 'rosca, colección sin ella', vuelve: S.MENU, pon: (e, a) => { con(e, 6, 12, true); a.abrir('coleccion'); e.collectionTab = 'skins'; e.collectionIndex = 0; }, comprueba: ({ dice }) => [/Pato rosca/i.test(dice()) && 'la cuenta la colección'] },
    { nombre: 'rosca, ticket perdido', vuelve: S.MENU, pon: (e, a) => { acaba(e, 3, false, false); a.irA(S.GAME_OVER); }, comprueba: ({ dice }) => [!/Rebanadas de rosca3 de 8/.test(dice()) && 'no cuenta las rebanadas', /tamales/.test(dice()) && 'dice que puso los tamales', /Completaste/.test(dice()) && 'dice que la completaste'] },
    { nombre: 'rosca, ticket perdido con tamales y completa', vuelve: S.MENU, pon: (e, a) => { acaba(e, 7, true, true); e.run.liberados = [...TODOS]; e.paidContracts = [{ name: 'LIMPIEZA GENERAL', reward: 8 }, { name: 'SIN HORA DE SALIDA', reward: 25 }] as GameEngine['paidContracts']; a.irA(S.GAME_OVER); }, comprueba: ({ dice }) => [!/Puso los tamales/.test(dice()) && 'falta el sello', !/Completaste la rosca\. El Pato rosca te espera en el armario\./.test(dice()) && 'no dice qué ganaste'] },
    { nombre: 'rosca, ticket ganado con todo', vuelve: S.MENU, pon: (e, a) => { acaba(e, 8, true, true); e.run.lugar = 'tren'; e.run.floorReached = 4; e.run.ropa = 'masa_madre'; e.fuga = { ...nuevaFuga('normal'), tiempo: 2400, trozos: 5, pagado: true, fuera: true }; e.run.liberados = [...TODOS]; a.irA(S.VICTORY); }, comprueba: ({ dice, caja }) => [!/Ganaste el Pato Masa Madre.*Y completaste la rosca/i.test(dice()) && 'no dice las dos ropas', caja.querySelectorAll('.mn-sello').length !== 2 && 'no salen los dos sellos'] },
    { nombre: 'rosca, ticket de un día cualquiera', vuelve: S.MENU, pon: (e, a) => { con(e, 20, 0); enAtraco(e); delete e.run.rosca; a.irA(S.GAME_OVER); }, comprueba: ({ dice }) => [/rosca|tamales/i.test(dice()) && 'habla de la rosca'] },
  ];
};
