import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { compartir, enlaceSala } from '../compartir';
import { codigoDe } from '../nube';
import { estalla } from '../efectos';
import { AvisameCuandoEntren } from '../piezas/AvisosCel';
import { CambiarJuego } from '../piezas/ListaModos';
import { IconoModo } from '../piezas/Trazos';
import { Fondo } from '../piezas/Fondo';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { MenuSala } from '../piezas/MenuSala';
import { TiraGente } from '../piezas/Invitar';
import { Guia } from '../pantallas';
import { G } from '../textosGente';
import { vioGuia } from '../vistas';
import { NombreSala } from '../piezas/NombreSala';
import { Cara, useColores } from '../piezas/Persona';
import { BotonCara } from '../piezas/Caras';
import { HojaNoche, comoVaNoche } from '../piezas/Noche';
import { HojaPropias } from '../piezas/Propias';
import { miCara } from '../miCara';
import { usaPropias } from '../propias';
import { H } from '../textosNoche';
import { Qr } from '../piezas/Qr';
import { Atras, Renglon, Renglones } from '../piezas/Renglon';
import type { Estado } from '../tipos';
import { PanelNivel } from '../piezas/Niveles';
import { HojaAyuda, HojaEquipos, HojaFamiliar, comoVanEquipos } from '../piezas/Familiar';
import { HojaLargo, comoVaLargo } from '../piezas/Largo';
import { HojaTragos, Vaso } from '../piezas/Tragos';
import { A, CON_AYUDA } from '../textosAjustes';
import { EN_EQUIPOS, R, T, comoVa, esCaliente, esJuntos, maximoDe, mensajeError, minimoDe, modoDe } from '../textos';
import { F } from '../textosFamilia';
import { M } from '../textosNuevos';
import type { Conexion } from '../useSala';

export function Espera({ estado, conexion, alSalir }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const [mensaje, setMensaje] = useState('');
  const [qr, setQr] = useState(false);
  const [ocupado, setOcupado] = useState(false), [guia, setGuia] = useState<'ver' | 'empezar' | null>(null);
  const pareja = sala.modo === 'pareja';
  const creador = jugadores.find(j => j.creador);
  const caliente = esCaliente(sala.tipo), modo = modoDe(sala.tipo);
  const juntos = esJuntos(sala.tipo), faltan = minimoDe(sala.tipo) - jugadores.length;
  const [hoja, setHoja] = useState<'tragos' | 'noche' | 'propias' | 'familiar' | 'equipos' | 'largo' | 'ayuda' | null>(null), sobran = jugadores.length > maximoDe(sala.tipo);
  const cara = miCara(estado, conexion, setMensaje), cerrar = () => setHoja(null);
  const amigos = sala.modo === 'amigos', conEquipos = amigos && [sala.tipo, ...(estado.noche?.lista ?? [])].some(t => EN_EQUIPOS.includes(t));
  const conAyuda = [sala.tipo, ...(estado.noche?.lista ?? [])].some(t => CON_AYUDA.includes(t));
  const faltaAceptar = caliente && !jugadores.every(j => j.aceptaPicantes);

  // A quien acaba de entrar se le recibe con fiesta.
  const color = useColores();
  const estaban = useRef(new Set(jugadores.map(j => j.id)));
  useEffect(() => {
    const nuevos = jugadores.filter(j => !estaban.current.has(j.id));
    estaban.current = new Set(jugadores.map(j => j.id));
    // Cuando su renglón ya casi termina de crecer, para que salga de su cara y no de a medio camino.
    if (nuevos.length) setTimeout(() => nuevos.forEach(j => estalla(document.querySelector(`[data-j="${j.id}"] .cara`), [color(jugadores.indexOf(j)), '#fff', '#ffc42e'], 24)), 260);
  }, [jugadores]);

  const hacer = async (funcion: string, args: Record<string, unknown> = {}) => {
    if (ocupado) return false;
    setOcupado(true); setMensaje('');
    try { await conexion.accion(funcion, { p_sala: sala.id, ...args }); return true; }
    catch (e) { setMensaje(mensajeError(codigoDe(e))); return false; }
    finally { setOcupado(false); }
  };
  // Si quien creó la sala no conoce el juego, se le explica justo antes de empezar. A los demás ya les salió al entrar.
  const empezar = () => (vioGuia(sala.tipo) ? void hacer('empezar') : setGuia('empezar'));
  const invitar = async () => {
    const r = await compartir(T.invitacion(yo.nombre, sala.nombre), enlaceSala(sala.codigo));
    setMensaje(r === 'copiado' ? T.copiado : r === 'fallo' ? T.noCopio(sala.codigo) : '');
  };

  const niveles = pareja && <PanelNivel estado={estado} conexion={conexion} />, apagado = ocupado || faltan > 0 || sobran || faltaAceptar;

  return (
    <main className="pantalla">
      <Fondo />
      <div className="columna crece cascada">
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={() => alSalir()} /><h1 className="titulo">{T.pasaCodigo}</h1><MenuSala estado={estado} conexion={conexion} alSalir={alSalir} /></header>
        <div className="ficha-codigo">
          <NombreSala sala={sala} conexion={conexion} />
          <div className="codigo-grande" aria-label={Array.from(sala.codigo).join(' ')}>{Array.from(sala.codigo).map((l, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{l}</span>)}</div>
          <div className="opciones">
            <button type="button" className="boton oscuro con-icono" onClick={invitar}><Icono de="compartir" />{T.compartir}</button>
            <button type="button" className="boton oscuro con-icono qr-boton" aria-label={T.verQr} onClick={() => setQr(true)}><Icono de="qr" />{T.qr}</button>
          </div>
        </div>
        <p className="mensaje" role="status">{mensaje}</p>
        {caliente && niveles}
        <div className="modo-sala" role="group" aria-label={T.modoSala}><span className={`modo-icono f-${modo.color}`}><IconoModo tipo={sala.tipo} /></span><span className="crece"><b>{modo.t}</b>{juntos ? modo.sub : comoVa(sala)}</span>{juntos && <CambiarJuego estado={estado} conexion={conexion} corto />}</div>
        <h2 className="subtitulo">{pareja ? (jugadores.length === 2 ? T.yaEstanLosDos : T.faltaPareja) : T.vanDe10(jugadores.length)}</h2>
        <ul className="gente">
          {jugadores.map((j, i) => (
            <li key={j.id} data-j={j.id} data-largo={Array.from(j.nombre).length > 8 || undefined}>
              {j.id === yo.id ? <BotonCara va={cara.va} i={i} mia={estado} ocupadas={cara.ocupadas} escoger={n => void cara.escoger(n)} /> : <Cara i={i} />}
              <span className="nombre">{j.id === yo.id ? T.tu(j.nombre) : j.nombre}</span>
              {sala.soyCreador && j.id !== yo.id && <button type="button" className="equis" aria-label={T.sacar(j.nombre)} onClick={() => hacer('sacar', { p_jugador: j.id })}>
                <Icono de="cerrar" tam={18} />
              </button>}
            </li>
          ))}
          {estado.invitados?.map((q, i) => <li key={`i${i}`} className="por-llegar" data-no={q.no || undefined}><Cara i={jugadores.length + i} cual={q.cara ?? undefined} color={q.color ?? undefined} /><span className="nombre"><b>{q.nombre}</b><small>{q.no ? G.ahoritaNo : G.faltaQue}</small></span></li>)}
          {Array.from({ length: Math.max(faltan, 0) }, (_, i) => <li key={i} className="lugar-vacio" aria-hidden="true"><Icono de="mas" tam={20} />{T.lugarVacio}</li>)}
        </ul>
        <TiraGente estado={estado} conexion={conexion} />
        {sala.soyCreador && faltan > 0 && <AvisameCuandoEntren />}
        {!caliente && niveles}
        {conEquipos && <button type="button" className="panel interruptor" aria-haspopup="dialog" onClick={() => setHoja('equipos')}><span className="con-icono al-lado"><Icono de="equipos" tam={26} /><span><strong>{sala.tipo === 'papelitos' ? F.hacer : F.equipos}</strong><small>{comoVanEquipos(estado)}</small></span></span><b className="estado-llave" data-si={sala.equipos || undefined}>{sala.equipos ? M.prendido : M.apagado}</b></button>}
        {conAyuda && <button type="button" className="panel interruptor" aria-haspopup="dialog" onClick={() => setHoja('ayuda')}><span className="con-icono al-lado"><Icono de="ayuda" tam={26} /><span><strong>{A.ayuda}</strong><small>{sala.ayuda ? A.ayudaSi : A.ayudaNo}</small></span></span><b className="estado-llave" data-si={sala.ayuda || undefined}>{sala.ayuda ? M.prendido : M.apagado}</b></button>}
        {amigos && <button type="button" className="panel interruptor" aria-haspopup="dialog" onClick={() => setHoja('familiar')}><span className="con-icono al-lado"><Icono de="familia" tam={26} /><span><strong>{F.familiar}</strong><small>{sala.familiar ? F.familiarSi : F.familiarSub}</small></span></span><b className="estado-llave" data-si={sala.familiar || undefined}>{sala.familiar ? M.prendido : M.apagado}</b></button>}
        {!caliente && !sala.familiar && <button type="button" className="panel interruptor" aria-haspopup="dialog" onClick={() => setHoja('tragos')}><span className="con-icono al-lado"><Vaso tam={26} /><span><strong>{M.tragos}</strong><small>{sala.tragos ? (yo.sinAlcohol ? M.sinAlcohol : M.tragosSub) : M.soloAdultos}</small></span></span><b className="estado-llave" data-si={sala.tragos || undefined}>{sala.tragos ? M.prendido : M.apagado}</b></button>}
        <Renglones>
          <Renglon icono="libro" color="juntos" t={T.comoSeJuega} sub={G.enTres} alTocar={() => setGuia('ver')} />
          {sala.cuantas && <Renglon icono="reloj" color="caballos" t={A.cuanto} sub={comoVaLargo(estado)} alTocar={() => setHoja('largo')} />}
          {juntos && !caliente && <Renglon icono="luna" color="ultima" t={H.noche} sub={comoVaNoche(estado)} alTocar={() => setHoja('noche')} />}
          {juntos && !caliente && !sala.familiar && usaPropias(sala.tipo) && <Renglon icono="pregunta" color="verde" t={H.propias} sub={H.propiasSub} alTocar={() => setHoja('propias')} />}
        </Renglones>
        <div className="pie">
          {sala.soyCreador
            ? <button type="button" className="boton verde" data-listo={!apagado || undefined} disabled={apagado} onClick={empezar}>{faltan > 0 ? (minimoDe(sala.tipo) > 2 ? R.faltanPersonas(faltan) : T.faltaAlguien) : sobran ? R.sobran : faltaAceptar ? T.faltaAceptar : juntos ? T.empezar : ocupado ? T.repartiendo : T.repartir}</button>
            : <p className="pie-texto">{faltaAceptar && faltan <= 0 ? T.faltaAceptar : (juntos ? T.empiezaA : T.esperaA)(creador?.nombre ?? '')}</p>}
        </div>
      </div>
      {guia === 'ver' && <Guia repaso tipo={sala.tipo} alTerminar={() => setGuia(null)} />}
      {guia === 'empezar' && <Guia tipo={sala.tipo} fin={juntos ? T.empezar : T.repartir} alDejar={() => setGuia(null)} alTerminar={() => { setGuia(null); void hacer('empezar'); }} />}
      {hoja === 'tragos' && <HojaTragos estado={estado} conexion={conexion} alCerrar={cerrar} />}
      {hoja === 'familiar' && <HojaFamiliar estado={estado} conexion={conexion} alCerrar={cerrar} />}
      {hoja === 'equipos' && <HojaEquipos estado={estado} conexion={conexion} alCerrar={cerrar} />}
      {hoja === 'ayuda' && <HojaAyuda estado={estado} conexion={conexion} alCerrar={cerrar} />}
      {hoja === 'largo' && <HojaLargo estado={estado} conexion={conexion} alCerrar={cerrar} />}
      {hoja === 'noche' && <HojaNoche estado={estado} conexion={conexion} alCerrar={cerrar} armar={!estado.noche?.lista.length && !estado.noche?.juegos.length} />}
      {hoja === 'propias' && <HojaPropias estado={estado} conexion={conexion} alCerrar={cerrar} />}
      {qr && <Hoja titulo={sala.codigo} alCerrar={() => setQr(false)}><Qr texto={enlaceSala(sala.codigo)} titulo={T.verQr} /><p className="centrado">{T.qrSub}</p></Hoja>}
    </main>
  );
}
