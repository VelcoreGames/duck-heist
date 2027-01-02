import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { CartaEspanola, CartaInglesa, Ficha } from '../piezas/Baraja';
import { Carta } from '../piezas/Carta';
import { Dado } from '../piezas/Dado';
import { Escala } from '../piezas/Escala';
import { Hoja } from '../piezas/Hoja';
import { Icono, type NombreIcono } from '../piezas/Icono';
import { Naipe } from '../piezas/Naipe';
import { Cara } from '../piezas/Persona';
import { IconoModo, Reverso, Trazos } from '../piezas/Trazos';
import { CARTAS } from '../cartas';
import { DIBUJO_PAPEL, FIGURAS_ESPANOLAS, ESPANOLES, FRIJOL } from '../dibujos';
import { DIBUJOS } from '../dibujos/cartas';
import { suena } from '../sonidos';
import type { Sonido } from '../sonidosDe';
import type { Papel, Tipo } from '../tipos';
import { T, modoDe, type Color } from '../textos';
import { guiaVista } from '../vistas';

// Cada juego, explicado en tres pasos con dibujos. Las escenas están hechas con las mismas cartas, dados y caras del juego.

// ---- con qué se arma una escena
/** "AP 10C ·": cartas inglesas. P picas, C corazones, T tréboles, D diamantes; el punto es una tapada. */
const inglesa = (t: string) => (t === '·' ? -1 : 'PCTD'.indexOf(t.at(-1)!) * 13 + ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].indexOf(t.slice(0, -1)));
/** "1O 12E ·": cartas españolas. O oros, C copas, E espadas, B bastos; del 7 se pasa a la sota, que es 10. */
const espanola = (t: string) => { const n = Number(t.slice(0, -1)); return t === '·' ? -1 : 'OCEB'.indexOf(t.at(-1)!) * 10 + (n < 8 ? n - 1 : n - 3); };
/** "5c": cartas de Última carta. c corazón, l luna, h hoja, s sol; X salta, R cambia la dirección, D da dos. Sueltas: * color, 3 me debes una, +6 y +10. */
const SUELTAS: Record<string, number> = { '*': 96, '3': 100, '+6': 136, '+10': 140 }, ESPECIALES: Record<string, number> = { X: 10, R: 11, D: 12 };
const naipe = (t: string) => SUELTAS[t] ?? 'clhs'.indexOf(t.at(-1)!) * 24 + ((ESPECIALES[t[0]] ?? Number(t[0])) - 1) * 2;

/** Cartas en fila. `va`: cuáles se levantan, porque son las que sirven. */
function Fila({ l, ancho = 56, va = [] }: { l: ReactNode[]; ancho?: number; va?: number[] }) {
  return <div className="g-cartas" style={{ '--an': `${ancho}px` } as CSSProperties}>{l.map((c, i) => <span key={i} data-va={va.includes(i) || undefined}>{c}</span>)}</div>;
}
interface DeCartas { l: string; ancho?: number; va?: number[]; }
const I = ({ l, ...o }: DeCartas) => <Fila {...o} l={l.split(' ').map(inglesa).map((n, i) => <CartaInglesa key={i} n={n} />)} />;
const E = ({ l, ...o }: DeCartas) => <Fila {...o} l={l.split(' ').map(espanola).map((n, i) => <CartaEspanola key={i} n={n} />)} />;
const N = ({ l, ...o }: DeCartas) => <Fila {...o} l={l.split(' ').map(naipe).map((n, i) => <Naipe key={i} n={n} />)} />;
const C = ({ l, ancho = 92, va }: { l: number[]; ancho?: number; va?: number[] }) => <Fila ancho={ancho} va={va} l={l.map(n => (n ? <Carta key={n} num={n} mini /> : <span className="g-tapada"><Reverso /></span>))} />;
/** Gente: [cuál cara, qué dice, qué trae abajo, si ya salió]. */
type Alguien = [cara: number, dice?: string, pie?: ReactNode, fuera?: boolean];
const G = ({ l, chica = false }: { l: Alguien[]; chica?: boolean }) => <div className="g-gente">{l.map(([c, dice, pie, fuera], i) => <div key={i} data-fuera={fuera || undefined}>{dice && <b className="g-dice" style={{ '--i': i } as CSSProperties}>{dice}</b>}<Cara i={i} cual={c} grande={!chica} />{pie && <small>{pie}</small>}</div>)}</div>;
/** Un botón del juego con el dedo encima. */
const Toca = ({ t, color = 'favor' }: { t: string; color?: Color }) => <div className={`g-toca f-${color}`}>{t}<Dedo /></div>;
const Dedo = () => <svg className="g-dedo" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 12.500V4.300a1.7 1.7 0 0 1 3.4 0v5.200l5.7 1.300a2.4 2.4 0 0 1 1.9 2.600l-.6 5a3.6 3.6 0 0 1-3.6 3.200h-3.600a3.6 3.6 0 0 1-2.9-1.500l-4-5.500a1.6 1.6 0 0 1 2.3-2.200Z" /></svg>;
/** Una tarjeta con algo escrito. */
const Papel = ({ t, arriba, ancho, children }: { t?: ReactNode; arriba?: string; ancho?: number; children?: ReactNode }) => <div className="g-papel" style={ancho ? { width: ancho } : undefined}>{arriba && <small>{arriba}</small>}{t && <b>{t}</b>}{children}</div>;
const Junto = ({ children }: { children: ReactNode }) => <div className="g-junto">{children}</div>;
const Va = ({ de = 'bajar' }: { de?: NombreIcono }) => <span className="g-va"><Icono de={de} tam={26} /></span>;
const Dice = ({ t }: { t: ReactNode }) => <p className="g-nota">{t}</p>;
const Fichas = ({ l }: { l: number[] }) => <div className="g-fichas">{l.map((n, i) => <Ficha key={i} n={n} />)}</div>;
const Tira = ({ l, cuenta = [] }: { l: number[]; cuenta?: number[] }) => <span className="dados">{l.map((n, i) => <Dado key={i} n={n} i={i} cuenta={cuenta.includes(n)} />)}</span>;
/** Renglones de puntos. El último suele ser quien pierde. */
const COLORES: Color[] = ['favor', 'verde', 'juntos', 'carino'];
const P = ({ l }: { l: [ReactNode, string, Color?][] }) => <div className="g-puntos">{l.map(([n, t, c], i) => <div key={t} className={`f-${c ?? COLORES[i]}`}><b>{n}</b><span>{t}</span></div>)}</div>;
const DEBE = (t = 'Quien pierde le debe un favor a quien ganó'): [ReactNode, string, Color] => [<Icono de="cartas" tam={34} />, t, 'carino'];
const Rol = ({ de, t }: { de: Papel; t: string }) => <div className="g-rol f-lobo"><Trazos d={DIBUJO_PAPEL[de]} /><b>{t}</b></div>;

interface Paso { t: string; d: string; e: ReactNode; s?: Sonido; }
const paso = (t: string, d: string, e: ReactNode, s?: Sonido): Paso => ({ t, d, e, s });
const FIN_FICHAS = (t = 'Gana quien junte más fichas') => paso(t, 'Las fichas son de mentiras. Si alguien se queda sin fichas ahí se acaba, y gana quien tenga más.', <P l={[['5', 'Quien acaba con más fichas'], ['3', 'El segundo lugar'], ['1', 'El tercero'], DEBE('Quien acaba con menos debe un favor')]} />, 'fichas');

const FAVORES = (fin: string, pasar: [ReactNode, string, Color]): Paso[] => [
  paso('Lanza una carta', 'Escoge una de tu mano y lánzasela a alguien. Lo que pide se cumple en la vida real.', <div className="g-lanza"><G l={[[1, undefined, 'Ana']]} /><div><Carta num={1} mini /></div></div>, 'lanza'),
  paso('Responde a tu modo', 'Si te lanzan una, la cumples, pasas o usas una verde para cancelar o cambiar el trato.', <div className="g-encima"><div><Carta num={1} mini /></div><div><Carta num={139} mini /></div></div>, 'verde'),
  paso('Junta puntos', fin, <P l={[['+3', 'Cumples una carta', 'verde'], ['+1', 'Te cumplen una', 'favor'], pasar]} />, 'puntos'),
];
const PASAR: [ReactNode, string, Color] = ['−1', 'Pasas sin responder con verde', 'carino'];

export const GUIAS: Record<Tipo, Paso[]> = {
  ultima: [
    paso('Iguala la de la mesa', 'En tu turno pon una del mismo color o número: tócala o llévala con el dedo. Si no tienes, toma una.', <><N l="5c" ancho={60} /><Va de="sube" /><N l="5s 2c 9l" va={[0, 1]} ancho={60} /></>, 'carta'),
    paso('Usa las especiales', 'Unas saltan a quien sigue o cambian la dirección. Otras dan 2 cartas o cambian el color.', <><N l="Xl Rs" ancho={66} /><N l="Dh *" ancho={66} /></>, 'carta'),
    paso('¡Última carta!', 'Grítalo cuando te quede una: si se te olvida y te cachan, tomas 2. Gana quien se queda sin cartas.', <><N l="7h" ancho={88} /><Toca t="¡Última carta!" /></>, 'gana'),
  ],
  piedad: [
    paso('Iguala la de la mesa', 'Pon una del mismo color o número: tócala o llévala con el dedo. Si no tienes, tomas hasta que te salga una.', <><N l="5c" ancho={60} /><Va de="sube" /><N l="5s 2c 9l" va={[0, 1]} ancho={60} /></>, 'carta'),
    paso('Los castigos se juntan', 'Si te cae un +6, contesta con otro igual o más fuerte. Si no puedes, te los llevas todos.', <><N l="+6 +10" va={[1]} ancho={82} /><G l={[[3, '¡Toma 16!', 'Quien no contesta']]} chica /></>, 'vencida'),
    paso('Con 25 quedas fuera', 'Gana quien se queda sin cartas. Avisa cuando te quede una, o tomas 2.', <P l={[['3', 'Quien gana la mano'], ['1', 'Quien queda con menos'], ['25', 'Con esas cartas quedas fuera', 'reto'], DEBE('Quien pierde debe un favor')]} />, 'puntos'),
  ],
  mentirosa: [
    paso('Ponlas tapadas', 'Escoge de 1 a 4 y llévalas a la mesa. Van en orden: ases, doses, treses… Di el número que toca, aunque no lo tengas.', <><G l={[[0, '"Dos treses"']]} /><E l="· ·" ancho={62} /></>, 'carta'),
    paso('¿Le crees?', 'Si piensas que miente, toca ¡Mentirosa! antes de que siga alguien más. Se destapan sus cartas.', <><E l="3O 11B" ancho={66} /><Toca t="¡Mentirosa!" color="mentirosa" /></>, 'voltea'),
    paso('Alguien se lleva el montón', 'Quien mentía se lo lleva. Si decía la verdad, es para quien dudó. Gana quien se queda sin cartas.', <P l={[['3', 'Quien se queda sin cartas'], ['1', 'Quien queda con menos'], DEBE('Quien queda con más debe un favor')]} />, 'puntos'),
  ],
  burro: [
    paso('Sigue el palo', 'Quien abre tira la que quiera: la toca o la lleva con el dedo. Los demás tiran una del mismo palo.', <><E l="6O" ancho={60} /><Va de="sube" /><E l="2O 7C 11O" va={[0, 2]} ancho={60} /></>, 'carta'),
    paso('Si no tienes, toma', 'Tomas del montón hasta que te salga una de ese palo. La más alta gana la vuelta y abre la que sigue.', <><E l="6O 2O 11O" va={[2]} ancho={62} /><G l={[[4, 'Yo abro']]} chica /></>, 'saca'),
    paso('Que no te quedes al final', 'Quien se queda sin cartas se salva. La última persona con cartas es el burro.', <P l={[['3', 'Quien se salva primero'], ['1', 'Quien se salva después'], DEBE('El burro debe un favor')]} />, 'puntos'),
  ],
  presidente: [
    paso('Tira más alto', 'Escoge las tuyas y llévalas a la mesa: la misma cantidad, pero más altas. Si no puedes o no quieres, pasas.', <><I l="6C 6T" ancho={56} /><Va de="sube" /><I l="9P 9D" ancho={56} va={[0, 1]} /></>, 'carta'),
    paso('El 2 limpia la mesa', 'El 3 es la más baja y el 2 la más alta. Cuando cae un 2, quien lo tiró empieza otra vez.', <><I l="3P 10C AD 2T" ancho={60} va={[3]} /><Dice t="De la más baja a la más alta" /></>, 'baraja'),
    paso('Sal primero y mandas', 'En la mano que sigue, quien quedó al último le da sus mejores cartas al Presidente.', <P l={[['3', 'Presidente: sale primero'], ['1', 'Sale segundo, desde 4 personas'], DEBE('Quien queda al último debe un favor')]} />, 'gana'),
  ],
  conquian: [
    paso('Arma juegos de tres', 'Sirven tres o más del mismo número, o seguidas del mismo palo. Del 7 se pasa a la sota.', <><E l="5O 5C 5E" ancho={52} /><E l="6B 7B 10B" ancho={52} /></>, 'baraja'),
    paso('Destapa la tuya', 'En tu turno tocas el montón y sale una. Si te completa un juego, escoge las tuyas y llévalas junto a ella. Si no, la dejas pasar. Nadie te avisa, así que fíjate bien.', <><E l="5E" ancho={54} /><Va /><E l="5O 5C 3B 12E" va={[0, 1]} ancho={54} /></>, 'bien'),
    paso('Baja 9 y ganas', 'Cada vez que bajas, tiras una tuya, y a quien sigue le puede servir. Te reparten 8: la novena sale de la mesa.', <P l={[['9', 'Cartas abajo y ganas la mano', 'juntos'], ['3', 'Puntos por ganarla', 'favor'], DEBE('Quien bajó menos debe un favor')]} />, 'gana'),
  ],
  rummy: [
    paso('Toma una', 'En tu turno tomas una del mazo o del pozo. Si quieres una de en medio del pozo, te llevas también todas las de encima.', <><I l="· 4P 9C JD" va={[2, 3]} ancho={62} /><Toca t="Tomar 2 del pozo" /></>, 'saca'),
    paso('Baja juegos', 'Tres o cuatro del mismo número, o tres o más seguidas del mismo palo. Escógelas y llévalas a la mesa. También puedes agregar a los juegos de los demás.', <><I l="5C 5T 5D" ancho={52} /><I l="9P 10P JP QP" ancho={52} va={[3]} /></>, 'bien'),
    paso('Lo que bajas suma', 'Y lo que te queda en la mano se resta. Tiras una para acabar tu turno. Gana quien llegue primero a la meta.', <P l={[['5', 'Cada carta del 2 al 9'], ['10', 'Del 10 al rey'], ['15', 'El as']]} />, 'puntos'),
  ],
  veintiuna: [
    paso('Apuesta tus fichas', 'Todos juegan contra la casa, no entre ustedes. Son fichas de mentiras.', <><Fichas l={[50, 25, 10, 5]} /><Toca t="Apostar 20" /></>, 'ficha'),
    paso('Acércate a 21', 'Pide cartas o plántate. Las figuras valen 10 y el as 11, o 1 si te pasas. Con más de 21 pierdes.', <><I l="KC 9P" ancho={66} /><Dice t={<b>10 + 9 = 19</b>} /><Junto><Toca t="Me planto" /></Junto></>, 'carta'),
    FIN_FICHAS('Gánale a la casa'),
  ],
  siete: [
    paso('Apuesta tus fichas', 'Todos juegan contra la casa, no entre ustedes. Son fichas de mentiras.', <><Fichas l={[50, 25, 10, 5]} /><Toca t="Apostar 20" /></>, 'ficha'),
    paso('Junta siete y media', 'Del as al 7 valen su número. Sota, caballo y rey valen medio. Si te pasas, pierdes.', <><E l="7O 11C" ancho={70} /><Dice t={<b>7 + ½ = 7½</b>} /></>, 'carta'),
    FIN_FICHAS('Gánale a la casa'),
  ],
  poker: [
    paso('Dos tuyas y cinco de todos', 'Recibes 2 cartas que solo tú ves. Al centro salen 5 que usan todos. Cuenta la mejor mano de 5.', <><I l="KC KD" ancho={60} /><I l="4P KT 9C 9P 2D" ancho={48} va={[1, 2, 3]} /></>, 'baraja'),
    paso('Apuesta o vete', 'En tu turno pasas, igualas, subes o te vas. Puedes ganar con nada si haces que los demás se vayan.', <><G l={[[0, 'Subo a 20'], [5, 'Me voy', undefined, true], [7, 'Igualo']]} /><Fichas l={[10, 10, 5]} /></>, 'fichas'),
    FIN_FICHAS(),
  ],
  mayor: [
    paso('¿Mayor o menor?', 'Sale una carta. Di si la que sigue es más alta o más baja. El 2 es la menor y el as la mayor.', <><I l="6C ·" ancho={76} /><Junto><Toca t="Mayor" color="verde" /></Junto></>, 'carta'),
    paso('Plántate a tiempo', 'Cada vez que le atinas ganas más. Cobra cuando quieras: si fallas, pierdes lo apostado.', <div className="g-escalera">{['×1.5', '×2', '×3', '×5', '×8'].map((x, i) => <b key={x} style={{ '--i': i } as CSSProperties}>{x}</b>)}</div>, 'puntos'),
    FIN_FICHAS(),
  ],
  piramide: [
    paso('Apréndete tus cartas', 'Las ves una sola vez. Luego se tapan y ya nada más te queda acordarte.', <><I l="4C QP 9D" ancho={66} /><Va /><I l="· · ·" ancho={44} /></>, 'voltea'),
    paso('Reparte castigos', 'Se voltea la pirámide. Si dices que tienes ese número, le das castigos a quien quieras. Se vale mentir.', <><div className="g-piramide"><I l="·" ancho={34} /><I l="· ·" ancho={34} /><I l="· QC ·" ancho={34} va={[1]} /></div><G l={[[0, '¡Tengo una! 3 para ti'], [6]]} chica /></>, 'leToca'),
    paso('Le crees, o dudas', 'Si dudas y sí la tenía, te toca el doble. Si mentía, el doble es para quien mintió. Gana quien junta menos.', <P l={[['×2', 'Para quien quede mal al dudar', 'reto'], ['3', 'Puntos a quien junta menos', 'favor'], DEBE('Quien junta más debe un favor')]} />, 'revela'),
  ],
  autobus: [
    paso('Adivina cuatro veces', 'Roja o negra, mayor o menor, dentro o fuera, y el palo. Cada falla suma castigos.', <><I l="7C ·" ancho={72} /><Junto><Toca t="¿Roja?" color="carino" /></Junto></>, 'carta'),
    paso('No te subas al autobús', 'Se sube quien juntó más castigos. Para bajarse tiene que atinarle a 5 seguidas.', <><div className="g-icono f-autobus"><IconoModo tipo="autobus" /></div><I l="3P 9D KC · ·" ancho={42} /></>, 'mal'),
    paso('Gana quien junta menos', 'A la sexta falla te bajan del autobús, para que no se haga eterno.', <P l={[['3', 'Quien junta menos castigos'], ['1', 'El segundo lugar'], DEBE('Quien se subió debe un favor')]} />, 'puntos'),
  ],
  pirinola: [
    paso('Pon una al centro', 'Todos empiezan con 9 fichas de mentiras y ponen una para arrancar.', <><G l={[[0, undefined, '8'], [3, undefined, '8'], [6, undefined, '8']]} /><Fichas l={[5, 10, 25]} /></>, 'ficha'),
    paso('Gira y obedece', 'Lo que salga se hace: toma uno, toma dos, toma todo, pon uno, pon dos o todos ponen.', <><div className="g-icono g-gira f-pirinola"><IconoModo tipo="pirinola" /></div><Dice t={<b>¡Toma todo!</b>} /></>, 'fichas'),
    paso('No te quedes sin fichas', 'Si te toca poner y ya no tienes, quedas fuera. Al final gana quien tenga más.', <P l={[['5', 'Quien acaba con más fichas'], ['3', 'El segundo lugar'], ['1', 'El tercero'], DEBE('Quien acaba con menos debe un favor')]} />, 'puntos'),
  ],
  dudo: [
    paso('Solo ves tus dados', 'Cada quien tira los suyos en secreto. Los unos valen por cualquier número.', <><Tira l={[5, 1, 5, 2, 3]} cuenta={[5, 1]} /><Dice t={<>Aquí tú ya tienes <b>tres cincos</b></>} /></>, 'ficha'),
    paso('Di cuántos hay entre todos', 'Por turnos dicen cuántos dados de un número hay en total. Quien sigue sube la cuenta o dice ¡Dudo!', <><G l={[[0, '4 cincos'], [5, '5 cincos'], [2, '¡Dudo!']]} /></>, 'leToca'),
    paso('Se destapan todos', 'Si sí los había, pierde un dado quien dudó. Si no, quien lo dijo. Sin dados, quedas fuera.', <P l={[['5', 'La última persona con dados'], ['3', 'El segundo lugar'], ['1', 'El tercero'], DEBE('Quien sale primero debe un favor')]} />, 'revela'),
  ],
  loteria: [
    paso('Esta es tu tabla', 'Tienes 16 cartas. Van saliendo solas: si sale una tuya, tócala para ponerle su frijolito.', <div className="g-tabla">{[1, 36, 55, 60, 81, 95, 106, 107, 139].map((n, i) => <span key={n} className={`f-${CARTAS[n].familia}`}><Trazos d={DIBUJOS[n]} />{[0, 4, 7].includes(i) && <i style={{ '--i': i } as CSSProperties}><Trazos d={FRIJOL} /></i>}</span>)}</div>, 'ficha'),
    paso('Junta cuatro', 'En fila, en columna, en diagonal, en las esquinas o en el cuadro del centro.', <div className="g-formas">{[[0, 1, 2, 3], [0, 5, 10, 15], [0, 3, 12, 15], [5, 6, 9, 10]].map((f, i) => <div key={i}>{Array.from({ length: 16 }, (_, k) => <i key={k} data-si={f.includes(k) || undefined} />)}</div>)}</div>, 'bien'),
    paso('¡Lotería!', 'Tócalo antes que los demás: la primera persona gana 3 puntos. Si cantas en falso, esperas tres cartas.', <><G l={[[7, '¡Lotería!', '+3']]} /><Toca t="¡Lotería!" color="carino" /></>, 'gana'),
  ],
  caballos: [
    paso('Escoge tu caballo', 'Cada palo de la baraja española es un caballo. Apuéstale al que quieras.', <div className="g-caballos">{[0, 1, 2, 3].map(p => <span key={p} className={`f-${['oros', 'copas', 'espadas', 'bastos'][p]}`} data-va={p === 1 || undefined}><Trazos d={FIGURAS_ESPANOLAS[1]} /><i><Trazos d={ESPANOLES[p]} /></i></span>)}</div>, 'ficha'),
    paso('Cada carta lo mueve', 'Si sale una de copas, avanza el de copas. Hay marcas en la pista que pueden regresar a uno.', <><E l="4C" ancho={62} /><div className="g-pista f-copas"><span><Trazos d={FIGURAS_ESPANOLAS[1]} /></span></div></>, 'galope'),
    paso('Si gana, cobras', 'Te llevas 3 veces lo que apostaste. Si alguien se queda sin fichas ahí se acaba, y gana quien tenga más.', <P l={[['×3', 'Si le atinas al caballo', 'verde'], ['5', 'Quien acaba con más fichas', 'favor'], DEBE('Quien acaba con menos debe un favor')]} />, 'fichas'),
  ],
  rey: [
    paso('Voltea una carta', 'Por turnos sacan una, y cada número es un reto para todo el grupo.', <><E l="· ·" ancho={60} /><Va /><E l="7C" ancho={84} /></>, 'voltea'),
    paso('Hagan el reto', 'La carta dice qué toca. Quien la volteó dice quién perdió, y los demás ganan 1 punto.', <><Papel arriba="Siete" t="Todos levantan la mano" /><G l={[[0, undefined, '+1'], [2, undefined, '+1'], [6, undefined, 'Perdió', true]]} chica /></>, 'revela'),
    paso('El rey pone reglas', 'Quien saca un rey inventa una regla para toda la partida. Si alguien la rompe, pierde 1 punto.', <><Junto><E l="12O" ancho={74} /><G l={[[4, '"Nadie dice sí"']]} /></Junto><Toca t="¡La rompió!" color="reto" /></>, 'empieza'),
  ],
  bomba: [
    paso('Prende la mecha', 'Sale un tema. Di algo que sea de ese tema y pasa ese mismo celular.', <><Papel arriba="Tema" t="Sabores de helado" /><G l={[[0, '¡Limón!'], [3]]} chica /></>, 'tic'),
    paso('Pásala rápido', 'Va de mano en mano sin repetir. Nadie sabe cuánto dura la mecha.', <><div className="g-icono g-late f-bomba"><IconoModo tipo="bomba" /></div><G l={[[1], [4], [7]]} chica /></>, 'tic'),
    paso('Que no te explote', 'Los demás ganan 1 punto. A quien le explotó, nada.', <P l={[['+1', 'Todos los que se salvaron', 'verde'], ['0', 'A quien le explotó', 'carino']]} />, 'bum'),
  ],
  basta: [
    paso('Sale una letra', 'Escribe una palabra con esa letra en cada una de las cinco columnas.', <div className="g-basta"><b>M</b>{['Nombre', 'Animal', 'Comida'].map((c, i) => <span key={c}><small>{c}</small>{['Mónica', 'Mono', 'Mole'][i]}</span>)}</div>, 'escoge'),
    paso('Grita ¡Basta!', 'En cuanto llenes las cinco. Los demás entregan lo que lleven.', <><G l={[[5, '¡Basta!'], [0], [2]]} /><Toca t="¡Basta!" color="basta" /></>, 'leToca'),
    paso('Revisen y sumen', 'Toca las palabras que no te parezcan. Si más de la mitad la tacha, no vale.', <P l={[['10', 'Palabra que nadie más puso', 'verde'], ['5', 'La puso alguien más', 'favor'], ['0', 'No va con la letra', 'carino']]} />, 'puntos'),
  ],
  tres: [
    paso('Te sale un tema', 'Lo ves justo al empezar. Tienes que decir tres cosas de ese tema.', <><Papel arriba="Di tres" t="Frutas rojas" /><Toca t="Empezar" /></>, 'escoge'),
    paso('Tienes 5 segundos', 'Dilas en voz alta, lo que se te ocurra primero.', <><b className="g-cinco">5</b><G l={[[3, '¡Fresa, cereza… sandía!']]} /></>, 'tic'),
    paso('Los demás deciden', 'Dicen si te valen o no. Si empatan, te valen. Lograrlo da 1 punto.', <><G l={[[0, 'Vale'], [1, 'Vale'], [6, 'No']]} /><P l={[['+1', 'Si te valen las tres', 'verde']]} /></>, 'bien'),
  ],
  piensen: [
    paso('Piensa como los demás', 'Sale una idea y escribes lo que crees que van a poner casi todos.', <><Papel arriba="Idea" t="Algo que va en una torta" /><G l={[[0, 'Jamón'], [2, 'Jamón']]} /></>, 'escoge'),
    paso('Junten las iguales', 'Si dos dicen lo mismo de otro modo, júntenlas antes de contar.', <div className="g-juntar"><span>Jamón</span><span>Jamoncito</span></div>, 'copiado'),
    paso('Gana la mayoría', 'La respuesta que más se repite da 1 punto. Si solo una persona pensó distinto a todos, pierde 1.', <P l={[['+1', 'Pusiste lo que más se repite', 'verde'], ['−1', 'Fuiste la única persona distinta', 'carino']]} />, 'puntos'),
  ],
  dibujado: [
    paso('Escribe algo', 'Lo que quieras que dibujen. Entre más raro, mejor. Luego se pasa.', <><Papel arriba="Tu idea" t="Un gato en patines" /><Va /><G l={[[0], [3]]} chica /></>, 'escoge'),
    paso('Dibuja lo que te llegue', 'Quien sigue solo ve tu dibujo y escribe qué cree que es. Y así hasta el final.', <><div className="g-hoja"><svg viewBox="0 0 160 100" aria-hidden="true"><path d="M50 42 L46 24 L60 34 Q72 30 84 34 L98 24 L94 42 Q98 62 72 64 Q46 62 50 42 M62 46 v1 M82 46 v1 M68 54 Q72 58 76 54 M60 63 V80 M84 63 V80 M50 84 H70 M74 84 H94 M55 90 v1 M66 90 v1 M79 90 v1 M90 90 v1 M95 58 Q118 60 112 40" /></svg></div><G l={[[6, '¿Un perro con tacones?']]} chica /></>, 'carta'),
    paso('Vean cómo acabó', 'Se abre cada cuaderno, hoja por hoja. Dale tu estrella a la que más te gustó: es 1 punto.', <><div className="g-cambio"><span>Un gato en patines</span><Icono de="bajar" tam={24} /><span>Un perro con tacones</span></div><P l={[['★', 'Cada estrella es 1 punto', 'favor']]} /></>, 'revela'),
  ],
  papelitos: [
    paso('Escriban sus papelitos', 'Personas, lugares, cosas, lo que sea. Se revuelven todos y se hacen dos equipos.', <><div className="g-juntar"><span>La luna</span><span>Un tamal</span></div><G l={[[0], [1], [2], [3]]} chica /></>, 'baraja'),
    paso('Son tres vueltas', 'Siempre con los mismos papelitos, así que pon atención desde la primera.', <P l={[['1', 'Explícalo con lo que quieras', 'favor'], ['2', 'Solo con mímica', 'mimica'], ['3', 'Con una sola palabra', 'reto']]} />, 'pestana'),
    paso('Que le atine tu equipo', 'Cuando le atinen, toca el botón y sale otro, hasta que se acabe el tiempo. Cada uno es un punto.', <><G l={[[3, '¡La luna!']]} /><Toca t="¡Le atinaron!" color="verde" /></>, 'bien'),
  ],
  impostor: [
    paso('Mira tu carta en secreto', 'Todos reciben la misma palabra, menos el impostor. Él solo sabe de qué tema es.', <Junto><Papel arriba="Comida" t="Pozole" ancho={126} /><Papel arriba="Comida" t="Eres el impostor" ancho={126} /></Junto>, 'voltea'),
    paso('Den una pista', 'Por turnos dicen una palabra que tenga que ver, sin que se note de más ni de menos.', <G l={[[0, 'Maíz'], [2, 'Domingo'], [5, 'Mmm… ¿rico?']]} />, 'leToca'),
    paso('Voten por quien miente', 'Votan en secreto. Si atrapan al impostor, todavía puede salvarse adivinando la palabra.', <P l={[['1', 'Votar por el impostor', 'verde'], ['+1', 'Si lo atrapan y no adivina', 'favor'], ['3', 'El impostor, si se escapa', 'carino']]} />, 'voto'),
  ],
  lobo: [
    paso('Te toca un papel secreto', 'Míralo sin que nadie vea. La bruja sale desde 6 personas.', <div className="g-roles"><Rol de="lobo" t="Lobo" /><Rol de="vidente" t="Vidente" /><Rol de="bruja" t="Bruja" /><Rol de="pueblo" t="Pueblo" /></div>, 'voltea'),
    paso('De noche', 'Los lobos escogen a quién sacar y la vidente ve si alguien es lobo. Todos tocan a alguien, para que nadie se delate.', <><div className="g-luna"><Icono de="luna" tam={44} /></div><G l={[[0], [3], [5, undefined, 'Lo sacan', true], [7]]} chica /></>, 'escapa'),
    paso('De día platican y votan', 'Sale quien tenga más votos. Gana el pueblo si saca a todos los lobos, o los lobos si quedan tantos como los demás.', <><G l={[[0, '¡Fue el gato!'], [3, 'Yo no fui'], [7, 'Mmm…']]} /><P l={[['3', 'Puntos a quienes ganan', 'favor']]} /></>, 'voto'),
  ],
  prohibida: [
    paso('Explica sin decirla', 'Solo tú ves la palabra. No puedes decirla, ni las 4 prohibidas.', <Papel arriba="Explica" t="Playa" ancho={170}><span className="g-tachadas">{['Mar', 'Arena', 'Sol', 'Vacaciones'].map(x => <i key={x}>{x}</i>)}</span></Papel>, 'voltea'),
    paso('Que le atinen', 'Toca el nombre de quien le atine y sale otra. Tienes 1 minuto.', <><G l={[[0, 'Ahí te bronceas'], [4, '¡Playa!']]} /><Toca t="Ana" color="verde" /></>, 'bien'),
    paso('Ganan los dos', 'Si se te sale una prohibida, esa no cuenta y pasas a otra.', <P l={[['+1', 'A quien la explica', 'favor'], ['+1', 'A quien le atina', 'verde'], ['0', 'Si dijiste una prohibida', 'carino']]} />, 'puntos'),
  ],
  mimica: [
    paso('Actúa sin hablar', 'Solo tú ves qué te tocó. Sin palabras y sin sonidos.', <><Papel arriba="Actúa" t="Perseguir un camión" /><div className="g-icono g-baila f-mimica"><IconoModo tipo="mimica" /></div></>, 'voltea'),
    paso('Que le atinen', 'Toca el nombre de quien le atine y sale otra. Tienes 1 minuto.', <><G l={[[2, '¿Corres?'], [4, '¡Se te va el camión!']]} /><Toca t="Beto" color="verde" /></>, 'bien'),
    paso('Ganan los dos', 'Se vale decir de qué tipo es: película, objeto, acción…', <P l={[['+1', 'A quien actúa', 'favor'], ['+1', 'A quien le atina', 'verde']]} />, 'puntos'),
  ],
  sintonia: [
    paso('Una persona ve la marca', 'Está entre dos extremos. Tiene que dar una pista corta que caiga justo ahí.', <><div className="g-escala f-sintonia"><Escala extremos={['Frío', 'Caliente']} meta={72} /></div><G l={[[0, '"Una sopa"']]} /></>, 'voltea'),
    paso('Mueve la tuya', 'Ponla donde creas que va la pista. Los demás hacen lo mismo en su celular.', <><div className="g-escala f-sintonia"><Escala extremos={['Frío', 'Caliente']} marcas={[{ id: 'a', nombre: 'Ana', valor: 66, color: '#ffc42e' }, { id: 'b', nombre: 'Beto', valor: 40, color: '#ff8fc4' }]} /></div><Toca t="Aquí va" /></>, 'pestana'),
    paso('Entre más cerca, mejor', 'Quien dio la pista gana lo mismo que quien quedó más cerca.', <P l={[['3', 'Casi encima de la marca', 'verde'], ['2', 'Cerca', 'favor'], ['1', 'Por ahí', 'reto']]} />, 'puntos'),
  ],
  cuento: [
    paso('¿Verdad o cuento?', 'Sale un tema y escoges en secreto: algo que sí te pasó o algo inventado.', <><Papel arriba="Tema" t="Una vez que te perdiste" /><Junto><Toca t="Cuento" color="cuento" /></Junto></>, 'escoge'),
    paso('Cuéntalo con cara seria', 'Los demás te pueden hacer preguntas. Luego cada quien dice si te cree.', <><G l={[[3, 'Me perdí en mi casa']]} /><G l={[[0, 'Te creo'], [6, 'Puro cuento']]} chica /></>, 'leToca'),
    paso('Engañar da puntos', 'Si cuentas tú, ganas 1 por cada persona que se equivoque contigo.', <P l={[['+1', 'Le atinas a si era verdad', 'verde'], ['+1', 'Por cada persona que engañaste', 'favor']]} />, 'revela'),
  ],
  conoces: [
    paso('Una persona contesta', 'Le toca una pregunta sobre sí misma y escoge en secreto.', <><Papel arriba="Ana" t="¿Mar o montaña?" /><Junto><Toca t="Montaña" color="conoces" /></Junto></>, 'escoge'),
    paso('Los demás le adivinan', 'Escoge lo que crees que puso. Aquí se ve quién pone atención.', <G l={[[1, undefined, 'Ana'], [3, 'Montaña'], [5, 'Mar']]} />, 'voto'),
    paso('Atinarle da puntos', 'Se van turnando, para que a todos les toque igual.', <P l={[['+1', 'Si le atinaste', 'verde'], ['0', 'Si no', 'carino']]} />, 'bien'),
  ],
  nunca: [
    paso('Sale una frase', 'Alguien la lee en voz alta para que todos la oigan.', <Papel arriba="Yo nunca" t="me he dormido en una junta" />, 'carta'),
    paso('Contesta en secreto', 'Nadie ve lo que pusiste hasta que contesten todos.', <><Junto><Toca t="Yo sí" color="verde" /></Junto><Junto><span className="g-toca f-carino">Yo nunca</span></Junto></>, 'voto'),
    paso('Se destapan todos', 'Cada "Yo sí" suma 1 punto. Y a quien dijo que sí, le toca contar la historia.', <><G l={[[0, 'Yo sí', '+1'], [2, 'Yo nunca'], [5, 'Yo sí', '+1']]} /></>, 'revela'),
  ],
  verdad: [
    paso('Escoge: pregunta o reto', 'Cuando te toca, escoges una y la carta le sale a todos.', <><Junto><Toca t="Pregunta" color="pregunta" /></Junto><Junto><span className="g-toca f-reto">Reto</span></Junto></>, 'teToca'),
    paso('Contesta o cumple', 'Si no te late, pasas y ya. Pasar no quita nada.', <><Papel arriba="Pregunta" t="¿Qué es lo más raro que has comido?" /><G l={[[4, 'Chapulines']]} chica /></>, 'voltea'),
    paso('Junta puntos', 'Si alguien se distrae, los demás pueden saltar su turno.', <P l={[['+1', 'Contestas una pregunta', 'pregunta'], ['+2', 'Cumples un reto', 'reto'], ['0', 'Pasas', 'favor']]} />, 'puntos'),
  ],
  probable: [
    paso('Sale una pregunta', 'Piensa en quién de los que están lo haría.', <Papel arriba="¿Quién es más probable que…" t="llegue tarde a su boda?" />, 'carta'),
    paso('Vota en secreto', 'Toca a alguien. Se vale votar por ti.', <><G l={[[0], [3, undefined, 'Tu voto'], [6]]} /><Dedo /></>, 'voto'),
    paso('Gana la mayoría', 'Suma quien votó igual que casi todos. Si cada quien votó por alguien distinto, nadie suma.', <><G l={[[0], [3, '3 votos'], [6, '1 voto']]} /><P l={[['+1', 'Si votaste con la mayoría', 'verde']]} /></>, 'revela'),
  ],
  paranoia: [
    paso('Solo tú ves la pregunta', 'Contéstala en voz alta con el nombre de alguien, sin decir qué preguntaba.', <><Papel arriba="Solo tú la ves" t="¿Quién ronca más fuerte?" /><G l={[[0, '¡Beto!']]} chica /></>, 'voltea'),
    paso('Esa persona pide', 'Si te nombran, pides águila o sol para saber qué decía la pregunta.', <><G l={[[3, '¿Por qué yo?', 'Beto']]} /><Junto><Toca t="Águila" /></Junto></>, 'moneda'),
    paso('Se sabe, o no', 'Si le atina a la moneda, todos ven la pregunta. Si no, se queda en secreto.', <P l={[['+1', 'Atinas y se ve la pregunta', 'verde'], ['+1', 'No atina: es de quien la leyó', 'paranoia']]} />, 'revela'),
  ],
  telepatia: [
    paso('Piensen lo mismo', 'Sale una idea. Escribe lo primero que se te venga, sin hablar.', <><Papel arriba="Idea" t="Una fruta" /><G l={[[0, '…'], [2, '…']]} /></>, 'carta'),
    paso('Se ve al mismo tiempo', 'Si pusieron lo mismo dicho de otro modo, júntenlas y cuenta.', <><G l={[[0, 'Mango'], [2, 'Mango']]} /><Va de="listo" /></>, 'revela'),
    paso('Sale otra carta', 'A ver cuántas veces piensan igual.', <P l={[['+1', 'A cada quien si coinciden', 'verde'], ['0', 'Si no', 'carino']]} />, 'puntos'),
  ],
  fondo: [
    paso('Preguntas para platicar', 'Van de menos a más. Contesten todos en voz alta, sin prisa.', <P l={[['1', 'Para romper el hielo', 'favor'], ['2', 'Para conocerse', 'pregunta'], ['3', 'A corazón abierto', 'fondo']]} />, 'carta'),
    paso('Escuchen también', 'Aquí no se trata de ganar. Dejen que cada quien acabe.', <><Papel t="¿Qué te hace sentir en casa?" /><G l={[[1, 'El café en la mañana'], [4]]} chica /></>, 'voltea'),
    paso('Pasar no cuesta', 'Si una no les late, pidan otra. Nadie tiene que explicar por qué.', <P l={[['+1', 'Por contestar', 'verde'], ['0', 'Por pasar', 'favor']]} />, 'puntos'),
  ],
  // De las subidas de tono se explica cómo se juegan, nunca qué dicen.
  ardientes: [
    paso('Cada quien escoge su nivel', 'En secreto. Se juega con el más bajo de los dos, y le pueden bajar cuando quieran.', <><div className="g-niveles"><b>1</b><b data-si>2</b><b>3</b></div><G l={[[0], [2]]} /></>, 'escoge'),
    paso('Contesten los dos', 'En voz alta. Las preguntas van subiendo.', <><div className="g-icono g-late f-ardientes"><IconoModo tipo="ardientes" /></div><Dice t="Una carta a la vez" /></>, 'voltea'),
    paso('Pasar no cuesta nada', 'No hay que explicar por qué. También pueden pedir otra.', <P l={[['+1', 'Por contestar', 'verde'], ['0', 'Por pasar', 'favor']]} />, 'puntos'),
  ],
  antojos: [
    paso('Cada quien escoge su nivel', 'En secreto. Se juega con el más bajo de los dos, y le pueden bajar cuando quieran.', <><div className="g-niveles"><b>1</b><b data-si>2</b><b>3</b></div><G l={[[0], [2]]} /></>, 'escoge'),
    paso('Contesta en secreto', 'Sale una idea y cada quien dice sí, tal vez o no.', <><Junto><Toca t="Sí" color="verde" /></Junto><Junto><span className="g-toca f-favor">Tal vez</span><span className="g-toca f-carino">No</span></Junto></>, 'voto'),
    paso('Solo se ve si coinciden', 'Si los dos quieren, se va a su lista. Si no, sale otra y nadie se entera.', <><G l={[[0, 'Sí'], [2, 'Sí']]} /><Va /><Dice t={<b>A su lista</b>} /></>, 'bien'),
  ],
  memorama: [
    paso('Voltea dos', 'Hay 20 cartas tapadas: 10 favores, cada uno dos veces.', <><C l={[0, 0, 0]} ancho={58} /><C l={[1, 0, 1]} ancho={58} va={[0, 2]} /></>, 'voltea'),
    paso('¿Son iguales? Son tuyas', 'Te las quedas y sigues tú. Si no, se tapan y le toca a alguien más.', <><C l={[36, 36]} ancho={92} va={[0, 1]} /></>, 'bien'),
    paso('Cada par es un favor', 'Te lo debe la otra persona. En grupo, quien iba después de ti.', <P l={[['+1', 'Por cada par', 'verde'], ['+2', 'Extra a quien encuentra más', 'favor'], DEBE('Cada par se cobra de verdad')]} />, 'puntos'),
  ],
  frase: [
    paso('Completa la frase', 'Tienes 5 cartas. Escoge la que quede mejor, o la que dé más risa.', <><Papel t={<>Me corrieron por <i className="g-hueco">llevar a mi abuelita</i></>} /><Junto><Toca t="Mandar la mía" /></Junto></>, 'escoge'),
    paso('Voten por la mejor', 'Salen todas sin decir de quién son. No puedes votar por la tuya.', <><div className="g-juntar"><span>llevar a mi abuelita</span></div><div className="g-juntar"><span data-va>vender tamales</span></div><Dedo /></>, 'voto'),
    paso('Cada voto es un punto', 'Al final se ve de quién era cada una.', <P l={[['+1', 'Por cada voto a tu carta', 'favor']]} />, 'puntos'),
  ],
  clasico: FAVORES('Gana quien tenga más puntos cuando se acabe el tiempo que escogieron.', PASAR),
  turbo: FAVORES('La partida se acaba en cuanto alguien llega a 20 puntos.', PASAR),
  infinito: FAVORES('Aquí no hay final: va ganando quien tenga más puntos, hasta que ustedes digan.', PASAR),
  caliente: [
    paso('Lanza una carta', 'Son para los dos. Escoge una de tu mano y lánzasela.', <div className="g-lanza"><G l={[[1]]} /><div><Carta num={1} mini /></div></div>, 'lanza'),
    paso('Responde a tu modo', 'La cumples, pasas o usas una verde para cambiar el trato. Siempre se puede decir que no.', <div className="g-encima"><div><Carta num={1} mini /></div><div><Carta num={139} mini /></div></div>, 'verde'),
    paso('Junta puntos', 'Decir que no nunca cuesta. Gana quien tenga más puntos cuando se acabe el tiempo.', <P l={[['+3', 'Cumples una carta', 'verde'], ['+1', 'Te cumplen una', 'favor'], ['0', 'Pasas', 'carino']]} />, 'puntos'),
  ],
};

/** La explicación de un juego. Sale sola la primera vez (`repaso` en falso) y después se abre cuando se quiera. `fin`: lo que dice el último botón. */
/** `alDejar`: si se puede cerrar sin que cuente como terminada. `fin`: lo que dice el último botón. */
export function Guia({ tipo, alTerminar, repaso = false, fin, alDejar }: { tipo: Tipo; alTerminar: () => void; repaso?: boolean; fin?: string; alDejar?: () => void }) {
  const [va, setVa] = useState(0), pasos = GUIAS[tipo], g = T.guia, m = modoDe(tipo);
  const { t, d, e, s } = pasos[va], ultimo = va === pasos.length - 1;
  const terminar = () => { guiaVista(tipo); alTerminar(); };
  useEffect(() => { if (s) suena(s, { cuando: 0.45, db: -4 }); }, [va]);
  return (
    <Hoja titulo={m.t} completa sinCerrar={!repaso && !alDejar} alCerrar={alDejar ?? terminar}>
      <div className={`guia f-${m.color}`}>
        <div key={va} className="guia-escena" aria-hidden="true"><div className="g">{e}</div></div>
        <div className="guia-dice" aria-live="polite"><h3>{t}</h3><p>{d}</p></div>
        <div className="guia-avance" role="img" aria-label={g.avance(va + 1, pasos.length)}>{pasos.map((p, i) => <i key={p.t} data-aqui={i === va || undefined} />)}</div>
        <div className="opciones">
          {va > 0 && <button type="button" className="boton oscuro guia-antes" aria-label={g.antes} onClick={() => setVa(va - 1)}><Icono de="atras" /></button>}
          <button type="button" className="boton amarillo" onClick={() => (ultimo ? terminar() : setVa(va + 1))}>{ultimo ? fin ?? g.listo : g.siguiente}</button>
        </div>
        {/* El espacio se queda para que el botón de arriba no brinque en el último paso. */}
        {!repaso && <button type="button" className="enlace" style={ultimo ? { visibility: 'hidden' } : undefined} onClick={terminar}>{g.saltar}</button>}
      </div>
    </Hoja>
  );
}
