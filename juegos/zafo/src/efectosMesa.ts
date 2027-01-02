import { useLayoutEffect, useRef, type RefObject } from 'react';
import { ESCALONES, tantos, vale } from './baraja';
import { brinca, coloresDe, estalla, gira, grita, llega, sacude, trae, vuela } from './efectos';
import { deDonde, yaCayo } from './sueltas';
import type { Mesa } from './tipos';
import { B } from './textosBaraja';
import { J, castigos, dados } from './textosMesas';

// Lo que se mueve en los juegos de baraja. Las cartas se reconocen por `data-c` ("zona lugar carta"): una que no estaba llega
// del mazo, o de la cara de quien dice `data-de`; una que estaba tapada (-1) se voltea en su lugar.

const dorso = () => { const n = document.createElement('span'); n.className = 'naipe dorso'; n.innerHTML = '<span class="naipe-papel"><span></span></span>'; return n; };
/** Donde no hay mazo a la vista, las cartas salen de en medio de la fila de personas, de su tamaño. */
const arribaDe = (e: Element | null) => { const c = e?.getBoundingClientRect(); return c && { x: c.left + c.width / 2, y: c.top + c.height / 2 }; };

/** Lo que alguien dice en la mesa, para que salga junto a su cara. */
function dice(a: Mesa, m: Mesa, tragos: boolean): { quien: string; t: string; como: string }[] {
  const x = m.ultimo, l: { quien: string; t: string; como: string }[] = [];
  if (m.juego === 'veintiuna' || m.juego === 'siete') {
    for (const s of m.asientos) {
      const era = a.asientos.find(y => y.id === s.id);
      if (s.estado === 'paso' && era?.estado !== 'paso') l.push({ quien: s.id, t: B.mePase, como: 'malo' });
      else if (s.estado === 'natural' && era?.estado !== 'natural') l.push({ quien: s.id, t: B.veintiuna, como: 'feliz' });
      else if (m.juego === 'siete' && m.fase === 'resultado' && a.fase !== 'resultado' && s.cartas.length && vale('siete', s.cartas) === 15) l.push({ quien: s.id, t: B.sieteYMedia, como: 'feliz' });
    }
    return l;
  }
  if (!x?.quien) return l;
  const di = (t: string, como = 'neutro', quien = x.quien!) => l.push({ quien, t, como });
  switch (`${m.juego} ${x.que}`) {
    case 'piramide dio': di(castigos(x.n!, tragos), 'feliz'); return l;
    case 'piramide duda': di(J.dudo, 'malo', x.a!); return l;
    case 'piramide verdad': di(J.eraVerdad, 'feliz'); return l;
    case 'piramide mentira': di(J.eraMentira, 'malo'); return l;
    case 'autobus bus': if (!x.era) di(B.ouch, 'malo'); return l;
    case 'dudo pujo': di(dados(x.n!, x.carta!)); return l;
    case 'dudo dudo': di(J.dudo, 'malo'); return l;
    case 'conquian bajo': di(J.meSirve, 'feliz'); return l;
    case 'rummy bajo': case 'rummy pego': di(`+${x.n}`, 'feliz'); return l;
    case 'rummy levanto': if (x.n! > 1) di(J.tomo(x.n!)); return l;
    case 'rummy tiro': return l;
    case 'loteria falsa': di(J.falsa, 'malo'); return l;
    case 'memorama par': di(J.par, 'feliz'); return l;
    case 'papelitos leyo': if (x.n) di(`+${x.n}`, 'feliz'); return l;
  }
  switch (x.que) {
    case 'pasar': di(B.pasar); break;
    case 'igualar': di(x.todo ? B.conTodo_ : B.igualo, x.todo ? 'malo' : 'neutro'); break;
    case 'subir': di(x.todo ? B.conTodo_ : B.subo(x.n!), x.todo ? 'malo' : 'feliz'); break;
    case 'retirarse': di(B.retirarse); break;
    case 'puso': di(tantos(x.n!, x.dijo!)); break;
    case 'mentira': di(B.mentirosa, 'malo'); break;
    case 'tiro': if (x.salio) di(B.meSalve, 'feliz'); break;
    case 'paso': di(B.pasar); break;
    case 'perdio': if (x.a) di(B.ouch, 'malo', x.a); break;
    case 'rompio': if (x.a) di(B.rompio, 'malo', x.a); break;
  }
  return l;
}

export function useEfectosMesa(marco: RefObject<HTMLElement | null>, m: Mesa, yo: string, tapado: boolean, tragos = false) {
  const antes = useRef<{ m: Mesa; cartas: Set<string> } | null>(null);
  useLayoutEffect(() => {
    const r = marco.current;
    if (!r) return;
    const cartas = new Set<string>(), a = antes.current, nuevas: HTMLElement[] = [], cara = (id?: string | null) => r.querySelector(`[data-j="${id}"] .cara`), t: ReturnType<typeof setTimeout>[] = [];
    for (const e of r.querySelectorAll<HTMLElement>('[data-c]')) { cartas.add(e.dataset.c!); if (!a?.cartas.has(e.dataset.c!)) nuevas.push(e); }
    antes.current = { m, cartas };
    const otra = !a || a.m.mano !== m.mano, base = !a && document.querySelector('.cortina') ? 500 : 60, mazo = r.querySelector('.mazo .naipe') ?? arribaDe(r.querySelector('.tira')), van: Record<string, number> = {};
    for (const e of nuevas) {
      const [zona, i] = e.dataset.c!.split(' '), c = e.firstElementChild, n = (van[zona] = (van[zona] ?? -1) + 1), de = e.dataset.de;
      // Al abrir el marcador y volver no se reparte otra vez.
      if (tapado || document.querySelector('dialog[open]')) continue;
      if (zona === 'memo' && a && !otra) gira(c, 40);
      else if (zona === 'reclamo' || a?.cartas.has(`${zona} ${i} -1`)) gira(c, 120 + n * 160);
      // Las mías que se tapan ya las tenía enfrente.
      else if (zona === 'mia' && a && !otra && e.dataset.c!.endsWith(' -1')) gira(c, n * 90);
      else if (de) {
        // Las mías salen de donde las solté; las que traje con el dedo ya están casi en su lugar.
        const s = deDonde(Number(e.dataset.c!.split(' ')[2]), de === yo), cae = () => brinca(c, 1.08);
        if (s?.dedo) llega(e, s.r, { dura: 210, alto: 6, giro: 0, espera: n * 25, alLlegar: cae });
        else llega(e, s?.r ?? (de[0] === '.' ? r.querySelector(de) : cara(de)), { dura: 400, alto: 36, giro: 50, espera: n * 40, alLlegar: cae });
      } else { const s = deDonde(-1); trae(e, dorso(), s?.r ?? mazo, s ? 0 : base + Math.min(n, 12) * (zona === 'casa' ? 420 : zona === 'mesa' ? 190 : 75)); }
    }
    if (a && a.m.paso !== m.paso) yaCayo();
    if (a && !otra && a.m.paso !== m.paso && !document.querySelector('dialog[open]')) {
      for (const [i, x] of dice(a.m, m, tragos).slice(0, 4).entries()) t.push(setTimeout(() => { grita(cara(x.quien), x.t, x.como); if (x.como === 'malo') sacude(cara(x.quien), 7); if (x.como === 'feliz') estalla(cara(x.quien), ['#ffc42e', '#fff'], 14); }, (m.fase === 'resultado' && a.m.fase !== 'resultado' ? 700 : 80) + i * 260));
      // Las fichas van de cada quien al centro, y al cerrar regresan a quien ganó.
      const ficha = r.querySelector('.tira .ficha'), bote = r.querySelector('.bote') ?? r.querySelector('.pano') ?? r.querySelector('.cierre h1');
      if (ficha && bote) for (const s of m.asientos) {
        const era = a.m.asientos.find(y => y.id === s.id), puso = s.apuesta - (era?.apuesta ?? 0);
        if (puso > 0) for (let i = 0; i < Math.min(4, Math.ceil(puso / 10)); i++) vuela(ficha, s.id === yo ? r.querySelector('.apuesta-va, .mandos') ?? cara(yo) : cara(s.id), bote, { dura: 420, espera: i * 70, alto: 44, giro: 200, alLlegar: i ? undefined : () => brinca(bote, 1.06) });
        if (m.fase === 'resultado' && a.m.fase !== 'resultado' && (s.gana ?? 0) > 0) for (let i = 0; i < 5; i++) vuela(ficha, bote, cara(s.id), { dura: 560, espera: 700 + i * 80, alto: 60, giro: -240, alLlegar: i < 4 ? undefined : () => brinca(cara(s.id), 1.3) });
      }
      // En Rummy, lo que toma alguien más sale del mazo o del pozo.
      if (m.juego === 'rummy' && m.ultimo?.quien !== yo && (m.ultimo?.que === 'robo' || m.ultimo?.que === 'levanto')) for (let i = 0; i < Math.min(5, m.ultimo.n ?? 1); i++) vuela(dorso(), m.ultimo.que === 'robo' ? mazo : r.querySelector('.ru-pozo'), cara(m.ultimo.quien), { dura: 420, espera: i * 80, giro: 90, alLlegar: i ? undefined : () => brinca(cara(m.ultimo?.quien)) });
      // En Burro cada carta que toma alguien más sale del mazo.
      if (m.juego === 'burro' && m.ultimo?.que === 'tomo' && m.ultimo.quien !== yo) vuela(dorso(), mazo, cara(m.ultimo.quien), { dura: 420, giro: 90, alLlegar: () => brinca(cara(m.ultimo?.quien)) });
      if (m.juego === 'mentirosa' && m.ultimo?.que === 'mentira') {
        const pierde = m.ultimo.era ? m.ultimo.quien : m.ultimo.a, monton = r.querySelector('.reclamo') ?? r.querySelector('.pano');
        t.push(setTimeout(() => { sacude(r.querySelector('.pano'), 9); for (let i = 0; i < Math.min(5, m.ultimo!.n ?? 1); i++) vuela(dorso(), monton, cara(pierde), { dura: 480, espera: 500 + i * 90, giro: 120, alLlegar: i ? undefined : () => brinca(cara(pierde), 1.3) }); }, 500));
      }
      if (m.juego === 'mayor' && m.ultimo?.dijeron?.[yo] && a.m.mesa.length !== m.mesa.length) {
        const mio = m.asientos.find(s => s.id === yo), c = r.querySelector('.mayor-carta');
        t.push(setTimeout(() => { if (mio?.estado === 'perdio') sacude(r.querySelector('.pano'), 10); else { estalla(c, coloresDe(c), 18); if (m.dato.va === ESCALONES.length) grita(c, B.escaleraLlena, 'feliz'); } }, 520));
      }
    }
    return () => t.forEach(clearTimeout);
  }, [m.paso, m.mano, m.fase, tapado]);
}
