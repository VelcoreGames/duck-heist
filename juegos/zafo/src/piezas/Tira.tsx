import { useEffect, useRef, type ReactNode } from 'react';
import { ESPANOLES } from '../dibujos';
import { PALOS_ES, conFichas, cuanto, vale } from '../baraja';
import { fichasDe, type DeMesa } from '../mesas';
import type { Asiento } from '../tipos';
import { T, U } from '../textos';
import { J, castigos, conMenos, dados } from '../textosMesas';
import { B } from '../textosBaraja';
import { Cuantas } from './Baraja';
import { Trazos } from './Trazos';
import { Equipo } from './Equipo';
import { Icono } from './Icono';
import { Cara } from './Persona';

type Tono = 'fichas' | 'listo' | 'mal' | 'una' | 'palo';
/** Lo que trae cada quien junto a su cara, según el juego y el momento. */
function globoDe({ m, ahora, estado: { sala } }: DeMesa, a: Asiento): { t: ReactNode; tono?: Tono; voz: string } | null {
  if (!a.juega) return null;
  const listo = { t: <Icono de="listo" tam={13} />, tono: 'listo' as const, voz: B.listo }, fuera = { t: '✕', tono: 'mal' as const, voz: J.quedoFuera };
  switch (m.juego) {
    case 'mentirosa': case 'burro': return a.n ? { t: a.n, tono: a.n === 1 ? 'una' : undefined, voz: T.cartasMano(a.n) } : null;
    case 'veintiuna': case 'siete': {
      if (m.fase === 'apostar') return a.listo ? { t: a.apuesta, tono: 'fichas', voz: B.apostar(a.apuesta) } : null;
      if (!a.cartas.length) return null;
      const v = vale(m.juego, a.cartas), tapada = a.cartas.includes(-1);
      const t = tapada ? (v ? `?+${cuanto(m.juego, v)}` : '?') : cuanto(m.juego, v);
      return { t, tono: a.estado === 'paso' ? 'mal' : a.estado === 'natural' ? 'fichas' : a.listo ? 'listo' : undefined, voz: a.estado === 'paso' ? B.sePaso : tapada ? T.cartasMano(a.n) : B.vale(t) };
    }
    case 'poker': return m.fase === 'resultado' ? null : a.estado === 'todo' ? { t: B.todoGlobo, tono: 'mal', voz: B.todoGlobo } : a.ronda ? { t: a.ronda, tono: 'fichas', voz: B.apuesta_(a.ronda) } : a.listo ? listo : null;
    case 'mayor': return m.fase === 'apostar' ? (a.listo ? { t: a.apuesta, tono: 'fichas', voz: B.apuesta_(a.apuesta) } : null)
      : a.estado === 'perdio' ? { t: '✕', tono: 'mal', voz: B.fallo } : a.estado === 'planto' ? { t: a.apuesta + (a.gana ?? 0), tono: 'fichas', voz: B.sePlanto(a.apuesta + (a.gana ?? 0)) } : a.listo ? listo : null;
    case 'caballos': return a.jugada === null || (m.fase === 'apostar' && !a.listo) ? null : { t: <span className={`f-${PALOS_ES[Number(a.jugada)].color}`}><Trazos d={ESPANOLES[Number(a.jugada)]} /></span>, tono: 'palo', voz: B.iba(PALOS_ES[Number(a.jugada)].t.toLowerCase()) };
    case 'rey': return a.fiado ? { t: a.fiado, tono: 'mal', voz: B.haPerdido(a.fiado) } : null;
    case 'piramide': case 'autobus': return a.ronda ? { t: a.ronda, tono: 'mal', voz: castigos(a.ronda, sala.tragos) } : m.dato.que === 'adivinar' && a.listo ? listo : null;
    case 'pirinola': return a.estado === 'salio' ? fuera : { t: m.dato.giro && ahora() < new Date(m.desde).getTime() + 1700 ? '…' : a.fichas, tono: 'fichas', voz: J.fichasN(a.fichas) };
    case 'presidente': {
      const lugar = m.dato.salieron?.indexOf(a.id) ?? -1;
      return lugar >= 0 ? { t: `${lugar + 1}.º`, tono: 'listo', voz: J.puesto(lugar, m.asientos.filter(x => x.juega).length) } : { t: a.n, tono: a.n === 1 ? 'una' : a.listo ? 'mal' : undefined, voz: `${T.cartasMano(a.n)}${a.listo ? `, ${J.paso.toLowerCase()}` : ''}` };
    }
    case 'dudo': return a.estado === 'salio' ? fuera : { t: a.n, tono: m.dato.quien === a.id && !m.dato.abierto ? 'fichas' : a.n === 1 ? 'una' : undefined, voz: `${J.dadosN(a.n)}${m.dato.quien === a.id && m.dato.n && m.dato.cara ? `, ${dados(m.dato.n, m.dato.cara)}` : ''}` };
    case 'conquian': return a.ronda ? { t: a.ronda, tono: 'listo', voz: J.llevaBajadas(a.ronda) } : null;
    case 'rummy': return a.n ? { t: a.n, tono: a.n < 3 ? 'una' : undefined, voz: T.cartasMano(a.n) } : null;
    case 'memorama': return a.ronda ? { t: a.ronda, tono: 'fichas', voz: J.pares(a.ronda) } : null;
    case 'papelitos': {
      if (m.dato.que === 'escribir' && a.listo) return listo;
      const e = m.dato.equipos?.findIndex(x => x.includes(a.id)) ?? -1;
      return e < 0 ? null : { t: <Equipo de={e} />, tono: 'palo', voz: J.equipo(e) };
    }
    default: return null;
  }
}

/** Quién está en la mesa, a quién le toca y cómo va. */
export function Tira({ d, corre }: { d: DeMesa; corre: boolean }) {
  const { m, estado: { yo, jugadores } } = d, ref = useRef<HTMLOListElement>(null), casino = conFichas(m.juego);
  // Con mucha gente se recorre sola para que se vea a quién le toca.
  useEffect(() => { ref.current?.querySelector('[data-turno]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [m.turno]);
  return (
    <ol ref={ref} className="tira" aria-label={U.jugadores}>{m.asientos.filter(a => jugadores.some(j => j.id === a.id && j.activo)).map(a => {
      const g = globoDe(d, a), i = d.indice(a.id), espera = m.fase !== 'resultado' && m.fase !== 'correr' && m.turno === null && m.juego !== 'loteria' && m.faltan.includes(a.id);
      return (
        <li key={a.id} data-j={a.id} data-turno={m.turno === a.id || undefined} data-fuera={!a.juega || a.estado === 'perdio' || undefined} data-falta={espera || undefined}>
          <span className="tira-cara"><Cara i={i} />{g && <span key={typeof g.t === 'object' ? g.voz : `${g.t}`} className="tira-n" data-tono={g.tono} role="img" aria-label={g.voz}>{g.t}</span>}{m.juego === 'presidente' && m.dato.puestos?.[0] === a.id && <span className="tira-corona" role="img" aria-label={J.puesto(0, 9)}><Icono de="corona" tam={18} /></span>}{m.dato.boton === a.id && <span className="tira-boton" role="img" aria-label={B.boton}>R</span>}</span>
          <span className="tira-nombre">{a.id === yo.id ? 'Tú' : d.nombre(a.id)}</span>
          {casino && <small className="tira-sub"><Cuantas n={fichasDe(m, a, corre)} /></small>}
          {m.juego === 'rummy' && a.juega && <small className="tira-sub" role="img" aria-label={J.llevaPts(a.fichas, a.ronda)}>{conMenos(a.fichas)}{a.ronda > 0 && <b> +{a.ronda}</b>}</small>}
          {m.juego === 'burro' && a.estado === 'salio' && <small className="tira-sub">{B.salvado}</small>}
        </li>
      );
    })}</ol>
  );
}
