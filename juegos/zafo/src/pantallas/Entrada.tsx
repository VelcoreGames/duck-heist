import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { BorrarSala } from '../piezas/BorrarSala';
import { CampoNombre } from '../piezas/CampoNombre';
import { caraGuardada, guardarCara, guardarNombre, nombreGuardado } from '../gustos';
import { llevarCara } from '../miCara';
import { H } from '../textosNoche';
import { IconoModo } from '../piezas/Trazos';
import { Cuenta } from '../piezas/Cuenta';
import { Fondo } from '../piezas/Fondo';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { Instalar, TengoPase } from '../piezas/Instalar';
import { Logo } from '../piezas/Logo';
import { Renglon, Renglones } from '../piezas/Renglon';
import { Sonidos } from '../piezas/Sonidos';
import { Version } from '../piezas/Version';
import { codigoDe, llamar } from '../nube';
import type { Invitacion, ResumenSala } from '../tipos';
import { T, esCaliente, loQueQueda, mensajeError, modoDe } from '../textos';
import { normalizarCodigo } from '../utiles';
import { Crear, HojaGuias, Portada } from '../pantallas';
import { juegoGuardado } from '../guardar';
import { TuColor } from '../piezas/TuColor';
import { TuDorso } from '../piezas/Dorsos';
import { LetraGrande } from '../piezas/Letra';
import { TuOpinion } from '../piezas/Opinion';
import { Voz } from '../piezas/Voz';
import { A } from '../textosAjustes';
import { Cara } from '../piezas/Persona';
import { acaba, temporadaDe } from '../temporada';
import { G } from '../textosGente';
import { Falla } from '../piezas/Falla';

/** `salas` es null mientras llega la lista. Quien ya tiene salas las ve primero, con los dos botones siempre a la mano. */
export function Entrada({ codigoInicial, salas, invitaciones, responder, aviso, entrarA, crear, otroCodigo, alBorrar, unCelular, historial }: {
  codigoInicial: string; salas: ResumenSala[] | null; aviso: string; invitaciones: Invitacion[]; responder: (i: Invitacion, que: 'si' | 'no' | 'callar') => Promise<void>; historial: () => void;
  entrarA: (id: string, codigo: string) => void; crear: () => void; otroCodigo: () => void; alBorrar: () => void; unCelular: () => void;
}) {
  const invitado = codigoInicial.length === 5;
  const conSalas = !invitado && (!salas || salas.length > 0);
  const [codigo, setCodigo] = useState(codigoInicial);
  const [nombre, setNombre] = useState(nombreGuardado);
  const [cara, setCara] = useState(caraGuardada);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [hoja, setHoja] = useState<'codigo' | 'guia' | null>(null);
  const [borrando, setBorrando] = useState(false);
  const [borrar, setBorrar] = useState<ResumenSala | null>(null);
  const enLinea = useEnLinea(), temporada = temporadaDe();
  // Lo más probable es que siga esto: se baja mientras lee.
  useEffect(() => { const t = setTimeout(() => { Crear.trae(); HojaGuias.trae(); }, 1200); return () => clearTimeout(t); }, []);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    if (codigo.length < 5) return setError(mensajeError('codigo_corto'));
    if (Array.from(nombre.trim()).length < 2) return setError(mensajeError('nombre_invalido'));
    setOcupado(true); setError('');
    try {
      const r = await llamar<{ sala: string; codigo: string }>('unirse', { p_codigo: codigo, p_nombre: nombre });
      guardarNombre(nombre); guardarCara(cara);
      await llevarCara(r.sala, cara);
      entrarA(r.sala, r.codigo);
    } catch (x) { setError(mensajeError(codigoDe(x))); setOcupado(false); }
  };

  const campos = <>
    {!invitado && <label className="etiqueta">{T.codigo}
      <input className="campo codigo" value={codigo} onChange={e => setCodigo(normalizarCodigo(e.target.value))} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
    </label>}
    <CampoNombre t={T.tuNombre} nombre={nombre} setNombre={setNombre} cara={cara} setCara={setCara} />
    {error && <Falla>{error}</Falla>}
    <button type="submit" className={`boton ${conSalas || invitado ? 'amarillo' : 'blanco'}`} disabled={ocupado}>{ocupado ? T.entrando : T.entrar}</button>
  </>;
  const botonCrear = <button type="button" className="boton amarillo con-icono" data-listo onClick={crear}><Icono de="mas" />{T.crearSala}</button>;

  return (
    <main className="pantalla entrada">
      <Fondo />
      <div className="portada" data-chica={conSalas || undefined}>
        <h1><Logo /></h1>
        {!conSalas && <Portada />}
        {!conSalas && <p className="lema">{T.lema}</p>}
        {temporada && <p className="temporada" data-de={temporada}><b>{G.hayCartas(G.temporadas[temporada])}</b><small>{G.hasta(acaba(temporada))}</small></p>}
      </div>
      {!enLinea ? <section className="panel sin-red" aria-label={G.estasSin}><div><strong className="panel-titulo">{G.estasSin}</strong><p className="suave">{G.estasSinSub}</p></div><button type="button" className="boton amarillo con-icono" onClick={unCelular}><Icono de="celular" />{G.jugarUno}</button></section> : aviso && <Falla centrado>{aviso}</Falla>}
      {invitaciones.map(i => <TeInvitan key={i.id} i={i} responder={responder} />)}

      {conSalas && (
        <section className="mis-salas" aria-label={T.tusSalas}>
          <div className="entre"><h2 className="subtitulo">{T.tusSalas}</h2>{salas && <button type="button" className="chico" onClick={() => setBorrando(!borrando)}>{borrando ? T.listo : T.borrarSalas}</button>}</div>
          {!salas && <p className="suave" role="status">{T.abriendoSalas}</p>}
          {salas?.map((s, i) => <FilaSala key={s.id} i={i} s={s} abrir={() => entrarA(s.id, s.codigo)} borrar={borrando ? () => setBorrar(s) : undefined} />)}
        </section>
      )}
      {!conSalas && !invitado && botonCrear}
      {(invitado || (!conSalas && hoja !== 'codigo')) && (
        <form className="panel" onSubmit={entrar} noValidate>
          <div><strong className="panel-titulo">{invitado ? T.teInvitaron(codigoInicial) : T.tienesCodigo}</strong><p className="suave">{T.tienesCodigoSub}</p></div>
          {campos}
          {invitado && <button type="button" className="enlace" onClick={otroCodigo}>{T.otroCodigo}</button>}
        </form>
      )}
      <Cuenta sala={codigoInicial} alSalir={alBorrar} />
      <Renglones>
        <Renglon icono="celular" color="favor" t={H.unoSolo} sub={juegoGuardado() ? G.unoSinInternet : H.unoSoloSub} alTocar={unCelular} />
        <Renglon icono="copa" color="siete" t={G.historial} sub={G.historialSub} alTocar={historial} />
        <Renglon icono="libro" color="juntos" t={T.comoSeJuega} sub={G.enTres} alTocar={() => setHoja('guia')} />
      </Renglones>
      <Renglones nombre={A.ajustes}><TuColor /><Voz /><LetraGrande /><TuDorso /><Sonidos /></Renglones>
      <Renglones>
        <TuOpinion />
        <TengoPase alTraer={alBorrar} />
        <Instalar tengoSalas={!!salas?.length} />
      </Renglones>
      <Version />
      {conSalas && <div className="pie">{botonCrear}<button type="button" className="boton blanco" onClick={() => setHoja('codigo')}>{T.tengoCodigo}</button></div>}

      {hoja === 'codigo' && <Hoja titulo={T.entrarConCodigo} alCerrar={() => { setHoja(null); setError(''); }}><form className="columna" onSubmit={entrar} noValidate>{campos}</form></Hoja>}
      {hoja === 'guia' && <HojaGuias alCerrar={() => setHoja(null)} />}
      {borrar && <BorrarSala id={borrar.id} nombre={borrar.nombre} con={borrar.con} alBorrar={() => { setBorrar(null); alBorrar(); }} alCerrar={() => setBorrar(null)} />}
    </main>
  );
}

function useEnLinea() {
  const [si, setSi] = useState(() => navigator.onLine);
  useEffect(() => {
    const ver = () => setSi(navigator.onLine);
    window.addEventListener('online', ver); window.addEventListener('offline', ver);
    return () => { window.removeEventListener('online', ver); window.removeEventListener('offline', ver); };
  }, []);
  return si;
}

/** Alguien con quien ya jugó le mandó una invitación: con un toque entra. Si es un juego caliente, no se dice cuál. */
function TeInvitan({ i, responder }: { i: Invitacion; responder: (i: Invitacion, que: 'si' | 'no' | 'callar') => Promise<void> }) {
  const [ocupado, setOcupado] = useState(false), [error, setError] = useState('');
  const tocar = (que: 'si' | 'no' | 'callar') => async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await responder(i, que); } catch (e) { setError(mensajeError(codigoDe(e))); setOcupado(false); }
  };
  const juego = esCaliente(i.tipo) ? '' : modoDe(i.tipo).t;
  return (
    <section className="te-invitan" aria-label={G.teInvita(i.de)}>
      <div className="te-invitan-de"><Cara i={i.id % 10} cual={i.cara ?? undefined} color={i.color ?? undefined} grande /><span><b>{G.teInvita(i.de)}</b><small>{[i.sala, juego, i.estado === 'jugando' ? G.yaJuegan : G.yaSon(i.van)].filter(Boolean).join(' · ')}</small></span></div>
      {error && <Falla>{error}</Falla>}
      <div className="opciones"><button type="button" className="boton amarillo" disabled={ocupado} onClick={tocar('si')}>{ocupado ? T.entrando : G.entrar}</button><button type="button" className="boton oscuro" disabled={ocupado} onClick={tocar('no')}>{G.ahoraNo}</button></div>
      <button type="button" className="callar" disabled={ocupado} onClick={tocar('callar')}>{G.callar(i.de)}</button>
    </section>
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
