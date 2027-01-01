import { useEffect, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from 'react';
import { BorrarSala } from '../piezas/BorrarSala';
import { DIBUJO_SOLO } from '../dibujos/solo';
import { Carta, IconoModo, Trazos } from '../piezas/Carta';
import { Cuenta } from '../piezas/Cuenta';
import { quieto } from '../efectos';
import { Fondo } from '../piezas/Fondo';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { Instalar, TengoPase } from '../piezas/Instalar';
import { Logo } from '../piezas/Logo';
import { Renglon, Renglones } from '../piezas/Renglon';
import { Sonidos } from '../piezas/Sonidos';
import { Version } from '../piezas/Version';
import { codigoDe, llamar } from '../nube';
import type { ResumenSala } from '../tipos';
import { T, loQueQueda, mensajeError, modoDe } from '../textos';
import { normalizarCodigo } from '../utiles';
import { Guia } from './Guia';
import { Falla } from '../piezas/Falla';

const NOMBRE = 'mdu_nombre';
export const nombreGuardado = () => { try { return localStorage.getItem(NOMBRE) ?? ''; } catch { return ''; } };
export const guardarNombre = (n: string) => { try { localStorage.setItem(NOMBRE, n.trim()); } catch { /* opcional */ } };

/** `salas` es null mientras llega la lista. Quien ya tiene salas las ve primero, con los dos botones siempre a la mano. */
/** El celular avisa cuando se va y cuando vuelve el internet. */
const oyeRed = (f: () => void) => { addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f); }; };

export function Entrada({ codigoInicial, salas, aviso, entrarA, crear, solo, otroCodigo, alBorrar }: {
  codigoInicial: string; salas: ResumenSala[] | null; aviso: string;
  entrarA: (id: string, codigo: string) => void; crear: () => void; solo: (juego: string | null) => void; otroCodigo: () => void; alBorrar: () => void;
}) {
  const invitado = codigoInicial.length === 5;
  const conSalas = !invitado && (!salas || salas.length > 0);
  const [codigo, setCodigo] = useState(codigoInicial);
  const [nombre, setNombre] = useState(nombreGuardado);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [hoja, setHoja] = useState<'codigo' | 'guia' | null>(null);
  const [borrando, setBorrando] = useState(false);
  const [borrar, setBorrar] = useState<ResumenSala | null>(null);
  const sinRed = !useSyncExternalStore(oyeRed, () => navigator.onLine);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    if (codigo.length < 5) return setError(mensajeError('codigo_corto'));
    if (Array.from(nombre.trim()).length < 2) return setError(mensajeError('nombre_invalido'));
    setOcupado(true); setError('');
    try {
      const r = await llamar<{ sala: string; codigo: string }>('unirse', { p_codigo: codigo, p_nombre: nombre });
      guardarNombre(nombre);
      entrarA(r.sala, r.codigo);
    } catch (x) { setError(mensajeError(codigoDe(x))); setOcupado(false); }
  };

  const campos = <>
    <div className="dos">
      {!invitado && <label>{T.codigo}
        <input className="campo codigo" value={codigo} onChange={e => setCodigo(normalizarCodigo(e.target.value))} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
      </label>}
      <label>{T.tuNombre}
        <input className="campo" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={16} autoComplete="nickname" enterKeyHint="go" />
      </label>
    </div>
    {error && <Falla>{error}</Falla>}
    <button type="submit" className={`boton ${conSalas || invitado ? 'amarillo' : 'blanco'}`} disabled={ocupado}>{ocupado ? T.entrando : T.entrar}</button>
  </>;
  const botonCrear = <button type="button" className="boton amarillo con-icono" data-listo onClick={crear}><Icono de="mas" />{T.crearSala}</button>;

  const botonSolo = !invitado && <button type="button" className="jugar-solo" data-suena="boton" onClick={() => solo(null)}>
    <span className="jugar-solo-dibujos" aria-hidden="true">{(['ajedrez', 'solitario', 'sudoku'] as const).map((id, i) => <i key={id} className={`f-${['impostor', 'mando', 'memorama'][i]}`}><Trazos d={DIBUJO_SOLO[id]} /></i>)}</span>
    <span><b>{T.jugarSolo}</b><small>{T.jugarSoloSub}</small></span><Icono de="sigue" />
  </button>;

  return (
    <main className="pantalla entrada">
      <Fondo />
      <div className="portada" data-chica={conSalas || undefined}>
        <h1><Logo /></h1>
        {!conSalas && <Portada />}
        {!conSalas && <p className="lema">{T.lema}</p>}
      </div>
      {sinRed ? <p className="sin-red" role="status">{T.sinRed}</p> : aviso && <Falla centrado>{aviso}</Falla>}
      {sinRed && botonSolo}

      {conSalas && (
        <section className="mis-salas" aria-label={T.tusSalas}>
          <div className="entre"><h2 className="subtitulo">{T.tusSalas}</h2>{salas && <button type="button" className="chico" onClick={() => setBorrando(!borrando)}>{borrando ? T.listo : T.borrarSalas}</button>}</div>
          {!salas && <p className="suave" role="status">{T.abriendoSalas}</p>}
          {salas?.map((s, i) => <FilaSala key={s.id} i={i} s={s} abrir={() => entrarA(s.id, s.codigo)} borrar={borrando ? () => setBorrar(s) : undefined} />)}
        </section>
      )}
      {!conSalas && !invitado && botonCrear}
      {!sinRed && botonSolo}
      {(invitado || (!conSalas && hoja !== 'codigo')) && (
        <form className="panel" onSubmit={entrar} noValidate>
          <div><strong className="panel-titulo">{invitado ? T.teInvitaron(codigoInicial) : T.tienesCodigo}</strong><p className="suave">{T.tienesCodigoSub}</p></div>
          {campos}
          {invitado && <button type="button" className="enlace" onClick={otroCodigo}>{T.otroCodigo}</button>}
        </form>
      )}
      <Cuenta sala={codigoInicial} alSalir={alBorrar} />
      <Renglones>
        <Renglon icono="libro" t={T.comoSeJuega} sub={T.guiaSub} alTocar={() => setHoja('guia')} />
        <Sonidos />
        <TengoPase alTraer={alBorrar} />
        <Instalar tengoSalas={!!salas?.length} />
      </Renglones>
      <Version />
      {conSalas && <div className="pie">{botonCrear}<button type="button" className="boton blanco" onClick={() => setHoja('codigo')}>{T.tengoCodigo}</button></div>}

      {hoja === 'codigo' && <Hoja titulo={T.entrarConCodigo} alCerrar={() => { setHoja(null); setError(''); }}><form className="columna" onSubmit={entrar} noValidate>{campos}</form></Hoja>}
      {hoja === 'guia' && <Guia repaso sala={{ tipo: 'clasico', duracion: 'semana' }} rival="Ana" alTerminar={() => setHoja(null)} />}
      {borrar && <BorrarSala id={borrar.id} nombre={borrar.nombre} con={borrar.con} alBorrar={() => { setBorrar(null); alBorrar(); }} alCerrar={() => setBorrar(null)} />}
    </main>
  );
}

/** Las cartas de la portada. Cada tanto una se voltea y enseña otra, para que se vea de todo lo que hay. */
const MUESTRA = [[81, 36, 107, 60], [1, 55, 95, 106], [139, 28, 29, 146]];
function Portada() {
  const [van, setVan] = useState(0);
  useEffect(() => {
    if (quieto()) return;
    const t = setInterval(() => { if (!document.hidden) setVan(n => n + 1); }, 2600);
    return () => clearInterval(t);
  }, []);
  // La del centro, la izquierda y la derecha se van turnando.
  const vueltas = (lugar: number) => Math.floor((van + 2 - lugar) / 3);
  return (
    <div className="abanico-portada" aria-hidden="true">{([['p1', 0, 1], ['p3', 2, 2], ['p2', 1, 0]] as const).map(([clase, cual, lugar]) => {
      const n = vueltas(lugar);
      return <div key={clase} className={clase}><div><div key={n} className={n ? 'otra' : undefined}><Carta num={MUESTRA[cual][n % 4]} mini /></div></div></div>;
    })}</div>
  );
}

/** Una de mis salas: a qué juegan, con quién y si me toca algo. */
function FilaSala({ s, i, abrir, borrar }: { s: ResumenSala; i: number; abrir: () => void; borrar?: () => void }) {
  const modo = modoDe(s.tipo), con = s.con.length ? T.modoCon(modo.t, s.con.join(', ')) : '';
  const toca = s.estado === 'jugando' ? s.porResponder : 0;
  return (
    <div className="fila-sala-y-borrar" style={{ '--i': Math.min(i, 9) } as CSSProperties}>
      <button type="button" className="fila-sala" onClick={abrir}>
        <span className={`modo-icono f-${modo.color}`}><IconoModo tipo={s.tipo} /></span>
        <span className="fila-sala-con">
          <b>{s.nombre ?? (con || T.salaSola)}</b>
          {(s.nombre || !con) && <small>{con || modo.t}</small>}
          {toca > 0 ? <strong>{T.porResponder(toca)}</strong> : <small>{s.estado === 'espera' ? T.esperando : s.estado === 'terminada' ? T.terminada : loQueQueda(s, Date.now())}</small>}
        </span>
        {!borrar && <Icono de="sigue" />}
      </button>
      {borrar && <button type="button" className="redondo peligro" aria-label={T.borrarEsta(s.con, s.nombre)} onClick={borrar}><Icono de="basura" /></button>}
    </div>
  );
}
