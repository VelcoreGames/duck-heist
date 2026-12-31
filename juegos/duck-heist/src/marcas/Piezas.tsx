// La tabla del Diario, su podio y los renglones del ticket. Qué dicen se decide en tabla.ts.
import { useEffect } from 'react';
import { useCuenta } from '../cloud/cuenta';
import { medalForScore } from '../game/dailyChallenge';
import { useMenus } from '../menus/contexto';
import { Icono, Pollito } from '../menus/dibujos';
import { Telon } from '../menus/escenario';
import { pintaTelon } from '../menus/escenas/telon';
import { numero } from '../menus/nombres';
import { Boton } from '../menus/piezas';
import { COLOR_MEDALLA } from '../menus/textos';
import { marcas, useMarcas } from './marcas';
import { alTerminar, encabezado, faltanDe, tabla, type Fila } from './tabla';

const Medalla = ({ puntos }: { puntos: number }) => <i className="mq-medalla" style={{ ['--m' as string]: COLOR_MEDALLA[medalForScore(puntos)] }} />;

/** Un renglón. El tuyo no se toca y no se pierde de vista aunque la lista se deslice; los demás abren el cara a cara. */
function Renglon({ q, n, ayer }: { q: Fila; n: number; ayer: boolean }) {
  const { a, amplio } = useMenus(), va = <>
    <em>{n || '–'}</em><Pollito aspecto={q.aspecto} ancho={amplio ? 82 : 48} />
    <span><b><i>{q.yo ? 'Tú' : q.u}</i>{ayer && <small className="mq-ayer"><Icono id="croissant" ancho={amplio ? 24 : 18} />Pan de ayer</small>}</b>{amplio && q.piso && <small>Llegó al piso {q.piso}</small>}</span>
    <strong>{q.puntos === undefined ? <small>Sin jugar</small> : <><Medalla puntos={q.puntos} />{numero(q.puntos)}</>}</strong></>;
  return <li data-yo={q.yo || undefined}>{q.yo ? <div className="mn-fila mq-fila">{va}</div> : <Boton id={'cara-' + q.u} tipo="limpio" className="mn-fila mq-fila" onClick={() => a.ver('cara:' + q.u)}>{va}</Boton>}</li>;
}

/** La tabla de puntos de un día: tú y tus amigos. */
export function TablaDelDia({ dia }: { dia: string }) {
  const { e, a } = useMenus(), m = useMarcas(), cuenta = useCuenta(), t = tabla(e, m, dia), h = encabezado(t);
  useEffect(() => { marcas.fresca(); }, []);
  useEffect(() => { marcas.vi(e); }, [e, m]);
  const sinCuenta = m.estado === 'sin-cuenta' && !!cuenta, invita = sinCuenta || m.estado === 'lista' && !t.amigos;
  const nadie = !t.filas.length, titulo = nadie && !t.amigos ? 'Hoy no has jugado' : h.titulo, nota = nadie && !t.amigos ? '' : h.nota;
  const filas = t.lugar ? t.filas : [...t.filas, t.yo], vacios = Math.max(0, 3 - filas.length);
  const abajo = m.estado === 'sin-senal' && t.amigos ? 'Sin señal. Así iba hace un rato.' : m.estado === 'sin-senal' ? 'Sin señal. Aquí salen tus amigos cuando vuelva.' : m.estado === 'cargando' && !t.amigos ? 'Buscando a tus amigos.' : nadie && t.amigos ? t.ayer ? `El pan de ayer es ${t.ayer === t.yo.u ? 'tuyo' : `de ${t.ayer}`}.` : '' : faltanDe(t.faltan);
  return <div className="mq-tabla" data-sola={invita || undefined}>
    <header role="status"><b>{titulo}</b>{nota && <span>{nota}</span>}</header>
    <ol className={invita ? undefined : 'mn-desliza'} data-desliza={invita ? undefined : ''} aria-label="Tabla de puntos de hoy">
      {filas.map(q => <Renglon key={q.yo ? '' : q.u} q={q} n={q.puntos === undefined ? 0 : t.filas.indexOf(q) + 1} ayer={!!t.ayer && t.ayer === q.u} />)}
      {Array.from({ length: vacios }, (_, i) => <li key={'v' + i} className="mq-lugar" aria-hidden="true">{filas.length + i + 1}</li>)}</ol>
    {invita ? <div className="mq-invita"><p>{sinCuenta ? 'Con una cuenta agregas a tus amigos y aquí ves cómo les va en el mismo banco.' : 'Agrega a tus amigos y aquí ves cómo les va en el mismo banco.'}</p>
      <div>{sinCuenta ? <><Boton id="crear" tipo="oro" onClick={() => cuenta!.crearCuenta()}>Crear cuenta</Boton><Boton id="tengo" onClick={() => cuenta!.entrar()}>Ya tengo cuenta</Boton></> : <Boton id="agregar-amigos" tipo="oro" onClick={() => a.abrir('amigos')}>Agregar amigos</Boton>}</div></div>
      : abajo && <p>{abajo}</p>}
  </div>;
}

const caja = (c: CanvasRenderingContext2D, x: number, y: number, ancho: number, alto: number) => {
  const r = (X: number, Y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(Math.round(X), Math.round(Y), w, h); };
  r(x - 1, y - alto - 1, ancho + 2, alto + 6, '#25203a'); r(x, y - alto, ancho, alto + 4, '#a8642f'); r(x, y - alto, ancho, 4, '#e2a35a'); r(x, y - alto + 4, ancho, 1, '#7c431f');
  for (let q = y - alto + 12; q < y + 2; q += 9) { r(x, q, ancho, 1, '#7c431f'); r(x, q + 1, ancho, 1, '#c07a3d'); }
  r(x, y - alto, 2, alto + 4, '#c98544'); r(x + ancho - 2, y - alto, 2, alto + 4, '#7c431f');
};
/** Cajas de pan con alguien parado en cada una. `pie`: qué tan abajo queda el suelo. */
function Cajas({ cajas, clave, escena, pie }: { cajas: { q?: Fila; alto: number; n?: number; grande?: boolean }[]; clave: string; escena: 'diario' | 'carrera'; pie: number }) {
  const { amplio } = useMenus(), k = amplio ? 3 : 2, ancho = cajas.length > 2 ? 34 : 46, paso = ancho + (cajas.length > 2 ? 2 : 6), lado = (j: number) => (j - (cajas.length - 1) / 2) * paso;
  return <div className="mn-foro"><Telon clave={clave} pinta={(c, w, h, t) => { const cx = Math.round(w / 2 + 4), y = pintaTelon(c, w, h, t, escena, cx, Math.round(h * (1 - pie))); cajas.forEach((q, j) => caja(c, cx + lado(j) - ancho / 2, y, ancho, q.alto)); }} />
    <div className="mq-podio" style={{ ['--pie' as string]: `${pie * 100}%` }}>{cajas.map((x, j) => { const mide = cajas.length < 3 ? amplio ? 160 : 100 : x.grande ? amplio ? 150 : 96 : amplio ? 118 : 78;
      return <span key={j} style={{ bottom: `calc(var(--pie) + ${(x.alto - 1) * k}px)`, translate: `calc(-50% + ${lado(j) * k}px) 0` }}>{x.q && <Pollito aspecto={x.q.aspecto} ancho={mide} vida style={{ marginBottom: -Math.round(mide * .29) }} />}{x.n && <b>{x.n}</b>}</span>; })}</div></div>;
}
/** Los tres primeros del día. */
export function Podio({ dia }: { dia: string }) {
  const { e, amplio } = useMenus(), f = tabla(e, useMarcas(), dia).filas;
  return <Cajas clave="podio" escena="diario" pie={amplio ? .26 : .28} cajas={[{ q: f[1], alto: 30, n: 2 }, { q: f[0], alto: 44, n: 1, grande: true }, { q: f[2], alto: 20, n: 3 }]} />;
}
/** Tú y la otra persona. Quien va ganando está más arriba. */
export function DosCajas({ yo, otra, gana }: { yo: Fila; otra: Fila; gana: number }) {
  const { amplio } = useMenus(); return <Cajas clave={`dos${gana}`} escena="carrera" pie={amplio ? .46 : .5} cajas={[{ q: yo, alto: gana > 0 ? 26 : 16 }, { q: otra, alto: gana < 0 ? 26 : 16 }]} />;
}

/** En el ticket del Diario: quien va arriba, tú y quien va abajo. */
export function TablaTicket() {
  const { e } = useMenus(), m = useMarcas(), d = e.dailyResult, r = d && alTerminar(tabla(e, m, e.daily.key), d.score, d.before);
  useEffect(() => { marcas.fresca(); }, []);
  useEffect(() => { marcas.vi(e); }, [e, m]);
  return r && <section className="mq-ticket"><h3>{r.titulo}</h3><ol>{r.cerca.map(({ n, q }) => <li key={n} data-yo={q.yo || undefined}><em>{n}</em><b>{q.yo ? 'Tú' : q.u}</b><span>{numero(q.puntos!)}</span></li>)}</ol></section>;
}

/** Sin fin: el amigo al que acabas de pasar. Usa el mismo lugar que el letrero de las invitaciones. */
export function Pasaste() {
  const { pasaste: p } = useMarcas(); if (!p) return null; const l = p.quienes;
  return <div className="am-letrero" data-pieza="pasaste" role="status"><b>Pasaste a {l.length > 2 ? `${l.length} amigos` : l.join(' y ')}</b><span>{p.dice}</span></div>;
}
