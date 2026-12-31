// Lo que Con amigos tiene que decir y hacer en cada situación de la lista, sin cuenta ni servidor (amigos.finge). La corre
// revision.tsx junto con las demás pantallas; las llamadas de verdad las prueba tools/amigos/prueba.cjs.
import { amigos, guardaEnlace, type Amigo, type Lista } from '../amigos/amigos';
import { GameState as S } from '../game/engine';
import type { Escena } from './revision';
/** El punto rojo de "Con amigos", contra las letras del botón. */
const encima = (caja: Element) => { const p = caja.querySelector('[data-id=amigos] .mn-punto-rojo')?.getBoundingClientRect(), b = caja.querySelector('[data-id=amigos] b'); if (!p || !b) return false; const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(); return p.left < t.right && p.right > t.left && p.top < t.bottom && p.bottom > t.top; };

const LARGO = 'Dani_dani_dani_dani1', amigo = (u: string, haciendo: Amigo['haciendo'], aspecto = 'robber'): Amigo => ({ u, haciendo, aspecto, invite: null });
const MUCHOS: Partial<Lista> = { estado: 'lista', yo: LARGO, amigos: [amigo('Beto_99', 'guarida', 'radio'), amigo(LARGO, 'diario', 'king'), amigo('Caro', 'atraco', 'tupper'), amigo('Eli', 'juntos', 'bolillo'), ...Array.from({ length: 12 }, (_, i) => amigo(`Lejos_${i}`, ''))],
  piden: [{ u: 'Nora_pide', aspecto: 'ganzua' }], pedi: ['Memo_no_contesta'], invitan: [{ u: 'Beto_99', aspecto: 'radio', codigo: 'ACDEF' }] };
const con = (nombre: string, l: Partial<Lista>, extra: Partial<Escena> & { enlace?: string } = {}): Escena => ({ nombre: `amigos ${nombre}`, vuelve: S.MENU, pon: (_, a) => { amigos.finge(l); guardaEnlace(extra.enlace ?? ''); a.abrir('amigos'); }, ...extra });
const veces = (t: string, q: string) => t.split(q).length - 1;

/** Deja la lista como si nadie la hubiera fingido. */
export const sinFingir = () => { amigos.finge(null); guardaEnlace(''); };
export const conAmigos: Escena[] = [
  con('con la lista llena', MUCHOS, { comprueba: ({ dice, caja, toca }) => {
    const t = dice(), mal = [!/4 amigos conectados/.test(t) && 'no cuenta a los conectados', veces(t, 'Beto_99') !== 1 && 'quien te invita sale dos veces', !/Te invita a su sala/.test(t) && 'no dice quién te invita', !/Quiere agregarte/.test(t) && 'no dice quién te pide', !/Todavía no te contesta/.test(t) && 'no dice a quién le pediste',
      caja.querySelectorAll('.am-foro .mn-px').length !== 4 && 'no se paran contigo tres amigos', !!caja.querySelector('[data-id=invitar-Lejos_0]') && 'deja invitar desde aquí a quien no está'];
    toca('quitar-Caro'); const p = dice(); toca('cancelar'); return [...mal, !/¿Quitar a Caro\?/.test(p) && 'quitar no pregunta', /¿Quitar a/.test(dice()) && 'la ventana no se cierra']; } }),
  con('al quitar a alguien', MUCHOS, { vuelve: S.FRIENDS, pon: (_, a) => { amigos.finge(MUCHOS); a.abrir('amigos'); a.ver('quitar:' + LARGO); } }),
  con('sin nadie todavía', { estado: 'lista', yo: 'Ana_R' }, { comprueba: ({ dice, toca, a }) => { const t = dice(); toca('entrar'); return [!/Tu usuario es Ana_R/.test(t) && 'no dice tu usuario', !/Aquí van tus amigos/.test(t) && 'no explica la lista vacía', !/5 letras/.test(a.aviso.texto) && `entrar sin código dice «${a.aviso.texto}»`]; } }),
  con('con un enlace abierto', { estado: 'lista', yo: 'Ana_R' }, { enlace: LARGO, comprueba: ({ dice, toca }) => { const t = dice(); toca('no-enlace'); return [!/Abriste su enlace/.test(t) && 'no ofrece agregarla', /Abriste su enlace/.test(dice()) && 'Ahora no la deja ahí']; } }),
  con('sin cuenta', { estado: 'sin-cuenta' }, { comprueba: ({ dice }) => [!/Agrega a tus amigos/.test(dice()) && 'no invita a crear una cuenta'] }),
  con('sin cuenta y con enlace', { estado: 'sin-cuenta' }, { enlace: LARGO, comprueba: ({ dice }) => [!/te quiere en su lista/.test(dice()) && 'no dice de quién es el enlace'] }),
  con('sin señal', { ...MUCHOS, estado: 'sin-senal' }, { comprueba: ({ dice }) => [/En la guarida|En un atraco/.test(dice()) && 'dice dónde andan sin saberlo'] }),
  con('sin las funciones', { estado: 'no-hay', yo: 'Ana_R' }, { comprueba: ({ dice }) => [!/Tu lista no contesta/.test(dice()) && 'no dice qué pasa'] }),
  { nombre: 'guarida con amigos que invitan', pon: (_, a) => { amigos.finge({ ...MUCHOS, invitan: [{ u: LARGO, aspecto: 'king', codigo: 'ACDEF' }] }); a.aGuarida(); }, comprueba: ({ dice, caja, toca, e }) => {
    const mal = [!dice().includes(LARGO) && 'no sale quién invita', encima(caja) && 'el punto rojo tapa las letras de Con amigos', !caja.querySelector('[data-id=amigos] .mn-punto-rojo') && 'falta el punto en el botón', caja.querySelector('[data-id=amigos] em')?.textContent !== '4' && 'no cuenta a los conectados']; toca('amigos'); return [...mal, e.state !== S.FRIENDS && `el botón lleva a ${e.state}`]; } },
];
