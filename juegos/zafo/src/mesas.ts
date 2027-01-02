import type { Asiento, Estado, Mesa } from './tipos';
import { R, lista } from './textos.ts';
import { B } from './textosBaraja.ts';
import { J, castigos, conMenos } from './textosMesas.ts';
import { losDemas } from './utiles.ts';
import { PALOS_ES, conFichas, cuanto, manoDePoker, suma, vale } from './baraja.ts';

/** Lo que recibe la pantalla de cada juego de baraja. */
export interface DeMesa {
  estado: Estado; m: Mesa; mio: Asiento | null; ocupado: boolean; ahora: () => number;
  /** Manda una acción; dice si se pudo. */
  hacer: (accion: string, valor?: Record<string, unknown>) => Promise<boolean>;
  /** Dice por qué no se puede, con el código del error, y sacude lo que se tocó. */
  no: (codigo: string, que?: Element | string | null) => void;
  nombre: (id: string | null | undefined) => string; tu: (id: string | null | undefined) => string; indice: (id: string) => number;
}

/** Los nombres de quienes faltan, sin contarme. */
export const faltanDe = ({ m, estado, nombre }: DeMesa) => losDemas(m.faltan, estado.yo.id, estado.jugadores).map(nombre);
/** Las fichas que se enseñan: mientras los caballos corren todavía no se cuenta lo que se ganó. */
export const fichasDe = (m: Mesa, a: Asiento, corre: boolean) => a.fichas - (corre && m.fase === 'correr' && (a.gana ?? 0) > 0 ? a.gana! + a.apuesta : 0);

export interface FilaMesa { id: string; detalle: string; n: string; marca: boolean; cartas: number[]; }
export interface CierreMesa { titulo: string; sub: string; filas: FilaMesa[]; }

const palo = (a: Asiento) => PALOS_ES[Number(a.jugada)]?.t.toLowerCase() ?? '';
const pokerDe = (a: Asiento) => (a.jugada && /^[0-9]/.test(a.jugada) ? manoDePoker(a.jugada.split(',').map(Number)) : '');

/** Lo que se lee cuando se cierra una mano: qué pasó, y cómo le fue a cada quien. */
export function cierre(m: Mesa, yo: string, tu: (id: string | null) => string, tragos = false): CierreMesa {
  const mio = m.asientos.find(a => a.id === yo), jugaron = m.asientos.filter(a => a.gana !== null), Q = (id: string | null) => { const t = tu(id); return t === 'tú' ? 'Tú' : t; };
  if (conFichas(m.juego)) {
    const g = mio?.gana ?? null, casa = vale(m.juego, m.mesa), v = cuanto(m.juego, casa), ganan = jugaron.filter(a => a.gana! > 0);
    const que = !jugaron.length ? B.nadieAposto
      : m.juego === 'veintiuna' || m.juego === 'siete' ? (casa > (m.juego === 'siete' ? 15 : 21) ? B.casaPaso(v) : m.juego === 'veintiuna' && casa === 21 && m.mesa.length === 2 ? B.casaVeintiuna : B.casaTiene(v))
      : m.juego === 'caballos' ? B.ganoCaballo(PALOS_ES[m.dato.primero ?? 0].t.toLowerCase())
      : m.juego === 'poker' ? (m.dato.muestra ? ganan.map(a => `${Q(a.id)}: ${pokerDe(a)}`).join('. ') : B.nadieMas) : '';
    const detalle = (a: Asiento) => {
      switch (m.juego) {
        case 'poker': return a.estado === 'fuera' ? B.seFue : m.dato.muestra ? pokerDe(a) : B.nadieMas;
        case 'caballos': return B.iba(palo(a));
        case 'mayor': return a.estado === 'planto' ? B.sePlanto(a.apuesta + a.gana!) : B.fallo;
        default: { const t = cuanto(m.juego, vale(m.juego, a.cartas)); return a.estado === 'natural' ? B.veintiuna : a.estado === 'paso' ? `${B.sePaso} (${t})` : B.vale(t); }
      }
    };
    return {
      titulo: g === null || !jugaron.length ? que || B.fin : g > 0 ? B.ganaste(g) : g < 0 ? B.perdiste(-g) : B.igual,
      sub: g === null || !jugaron.length ? '' : que,
      filas: [...jugaron].sort((a, b) => b.gana! - a.gana!).map(a => ({ id: a.id, detalle: detalle(a), n: B.mas(a.gana!), marca: a.gana! > 0, cartas: ['poker', 'veintiuna', 'siete'].includes(m.juego) ? a.cartas : [] })),
    };
  }
  const puntos = (id: string) => (m.puntos[id] ? B.mas(m.puntos[id]) : ''), van = m.asientos.filter(a => a.juega || m.puntos[a.id]);
  const fila = (a: Asiento, detalle: string, marca = a.id === m.gano): FilaMesa => ({ id: a.id, detalle, n: puntos(a.id), marca, cartas: [] });
  const por = (de: (a: Asiento) => number) => [...van].sort((a, b) => de(a) - de(b));
  switch (m.juego) {
    case 'piramide': case 'autobus': {
      // Si empatan con menos castigos ganan todos. `gano` es solo a quien le deben, y nunca es quien va en el autobús.
      const orden = por(a => a.ronda), empatan = m.gano ? orden.filter(a => a.ronda === orden[0].ronda) : [];
      return {
        titulo: !m.gano ? J.parejos : empatan.length > 1 ? R.empatan(empatan.map(a => tu(a.id))) : J.menosCastigos(tu(orden[0].id)), sub: '',
        filas: orden.map(a => fila(a, m.juego === 'autobus' && m.dato.bus?.quien === a.id ? `${J.elAutobus}, ${castigos(a.ronda, tragos)}` : castigos(a.ronda, tragos), empatan.includes(a))),
      };
    }
    case 'pirinola': return { titulo: J.masFichas(tu(m.gano)), sub: '', filas: por(a => -a.fichas).map(a => fila(a, J.quedoCon(a.fichas))) };
    case 'presidente': case 'dudo': {
      const salio = m.dato.salieron ?? [], orden = m.juego === 'presidente' ? salio : [...van.filter(a => !salio.includes(a.id)).map(a => a.id), ...[...salio].reverse()], l = orden.map(id => van.find(a => a.id === id)).filter(a => !!a);
      return m.juego === 'presidente'
        ? { titulo: m.gano === yo ? J.eresPresidente : J.esPresidente(tu(m.gano)), sub: '', filas: l.map((a, i) => fila(a, J.puesto(i, l.length))) }
        : { titulo: J.ultimoEnPie(tu(m.gano)), sub: '', filas: l.map((a, i) => fila(a, a.n ? J.quedaron(a.n, a.id === yo) : J.salioEn(i, l.length))) };
    }
    case 'conquian': return { titulo: m.gano ? J.ganoConquian(tu(m.gano)) : J.tablas, sub: '', filas: por(a => -a.ronda).map(a => fila(a, J.llevaBajadas(a.ronda))) };
    case 'rummy': {
      const fin = m.mano >= m.de;
      return {
        titulo: fin ? J.ganoRummy(tu(m.gano)) : m.dato.cerro ? J.cerro(tu(m.dato.cerro)) : J.sinMazo, sub: fin ? '' : J.hastaMeta(m.dato.meta ?? 0),
        filas: por(a => -a.fichas).map(a => ({ ...fila(a, J.bajoQuedo(a.ronda, suma(a.cartas), a.id === yo)), n: conMenos(a.fichas), cartas: a.cartas })),
      };
    }
    case 'memorama': return { titulo: m.gano ? J.masPares(tu(m.gano)) : J.empatePares, sub: '', filas: por(a => -a.ronda).map(a => fila(a, J.pares(a.ronda))) };
    case 'papelitos': {
      const [a, b] = m.dato.puntos ?? [0, 0], equipos = m.dato.equipos ?? [], cual = (x: Asiento) => equipos.findIndex(e => e.includes(x.id)), mas = a === b ? -1 : a > b ? 0 : 1, fin = m.mano >= m.de;
      return {
        titulo: !fin ? J.finVuelta(m.mano) : mas < 0 ? J.empate : J.ganoEquipo(J.equipo(mas)), sub: `${J.equipo(0)}: ${a}. ${J.equipo(1)}: ${b}.${fin ? '' : ` ${J.sigueVuelta(J.vueltas[m.mano].t)}.`}`,
        filas: fin ? por(x => (cual(x) === mas ? 0 : 1 + cual(x))).map(x => fila(x, J.equipo(cual(x)), cual(x) === mas)) : [],
      };
    }
    case 'loteria': return { titulo: m.gano ? B.loteriaDe(tu(m.gano)) : B.nadieLoteria, sub: m.gano ? B.ganoCon : '', filas: [] };
    case 'rey': return { titulo: m.debe ? B.masPerdio(tu(m.debe)) : B.nadiePerdio, sub: '', filas: [...van].sort((a, b) => a.fiado - b.fiado).map(a => fila(a, B.haPerdido(a.fiado))) };
    case 'burro': {
      const salio = m.dato.salieron ?? [], lugar = (a: Asiento) => (salio.includes(a.id) ? salio.indexOf(a.id) : 99);
      return { titulo: B.burro(tu(m.debe)), sub: '', filas: [...van].sort((a, b) => lugar(a) - lugar(b)).map(a => fila(a, lugar(a) < 99 ? B.salio(lugar(a)) : B.seQuedo(a.n))) };
    }
    default: return { titulo: m.gano === yo ? B.ganasteMano : B.ganoMano(tu(m.gano)), sub: '', filas: [...van].sort((a, b) => a.n - b.n).map(a => fila(a, a.n ? B.seQuedo(a.n) : B.sinCartas)) };
  }
}

/** Si ya no hay otra mano: era la última o, con fichas, alguien se quedó sin nada. */
export const ultimaMano = (m: Mesa) => m.mano >= m.de || !!m.dato.sin;
/** Quién se quedó sin fichas y quién gana por tener más: "Ana se quedó sin fichas. Gana Lupe." */
export const porFichas = (m: Mesa, tu: (id: string) => string) => {
  const n = (m.dato.sin ?? []).map(tu).sort((a, b) => Number(a === 'tú') - Number(b === 'tú'));
  return n.length ? `${B.sinFichas(lista(n), n.length > 1)} ${m.gano ? B.ganaMesa(tu(m.gano)) : `${B.empatados}.`}` : '';
};
/** Con cuántas fichas acabó cada quien. */
export const quedaron = (m: Mesa): { id: string; n: number; puntos: number }[] => m.asientos.map(a => ({ id: a.id, n: a.fichas, puntos: m.puntos[a.id] ?? 0 })).sort((a, b) => b.n - a.n);
