import { useEffect, useRef, useState } from 'react';
import { CARTAS } from '../cartas';
import { codigoDe } from '../nube';
import { Carta } from '../piezas/Carta';
import { Reverso } from '../piezas/Trazos';
import { Hoja } from '../piezas/Hoja';
import { aro, coloresDe, estalla, inclinable, sacude } from '../efectos';
import { suena } from '../sonidos';
import type { Estado, Jugada } from '../tipos';
import { T, mensajeError } from '../textos';
import type { Conexion } from '../useSala';
import { esVerde, impedimento, suplentes, tiempoRestante, verdesUtiles } from '../utiles';
import { Falla } from '../piezas/Falla';

type Resultado = { tipo: 'va' } | { tipo: 'no' } | { tipo: 'verde'; num: number; volado: 'gana' | 'pierde' | null };

/** Pantalla completa: te cayó una carta. Se acepta, se responde con una verde o se pasa. */
export function Recibe({ jugada: g, estado, conexion, alCerrar }: { jugada: Jugada; estado: Estado; conexion: Conexion; alCerrar: (g: Jugada, aviso?: string) => void }) {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const [elegida, setElegida] = useState('');
  const [trato, setTrato] = useState('');
  const [para, setPara] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const enviada = useRef(false);
  const volteada = useRef(false);
  const escena = useRef<HTMLDivElement>(null);

  const de = estado.jugadores.find(j => j.id === g.de)?.nombre ?? '';
  const verdes = verdesUtiles(estado, g);
  const tengoVerdes = estado.mano.some(m => esVerde(m.carta));
  const verde = verdes.find(m => m.id === elegida) ?? (verdes.length === 1 ? verdes[0] : undefined);

  // Si se venció o la cancelaron mientras la veía, se cierra sola.
  const sigue = estado.jugadas.find(x => x.id === g.id)?.estado === 'lanzada';
  useEffect(() => { if (!sigue && !enviada.current && !resultado) alCerrar(g, T.yaNoEsta); }, [sigue, resultado, alCerrar, g]);

  useEffect(() => {
    if (!resultado) return;
    const golpe = (ms: number, bien: boolean) => { const t = setTimeout(() => { sacude(escena.current, bien ? 7 : 12); if (bien) estalla(escena.current?.querySelector('.sello, .golpe, .moneda'), ['#36cc80', '#fff', '#ffc42e'], 26); }, ms); return () => clearTimeout(t); };
    if (resultado.tipo === 'no') return suena('paso');
    if (resultado.tipo === 'va') { suena('va', { cuando: 0.22 }); return golpe(300, true); }
    if (!resultado.volado) { suena('verde', { cuando: 0.2 }); return golpe(300, true); }
    suena('moneda');
    suena(resultado.volado === 'gana' ? 'bien' : 'mal', { cuando: 1.5 });
    return golpe(1400, resultado.volado === 'gana');
  }, [resultado]);

  const responder = async (accion: 'acepto' | 'no' | 'verde') => {
    if (ocupado) return;
    setOcupado(true); setError(''); enviada.current = true;
    try {
      const r = await conexion.accion<{ volado?: 'gana' | 'pierde' | null }>('responder', {
        p_jugada: g.id, p_accion: accion, p_mano: accion === 'verde' ? verde!.id : null, p_datos: accion === 'verde' ? { trato, para } : null,
      });
      setResultado(accion === 'verde' ? { tipo: 'verde', num: verde!.carta, volado: r.volado ?? null } : { tipo: accion === 'acepto' ? 'va' : 'no' });
      setEligiendo(false);
    } catch (e) {
      enviada.current = false;
      const c = codigoDe(e);
      if (c === 'ya_respondida') return alCerrar(g, mensajeError(c));
      setError(mensajeError(c));
    } finally { setOcupado(false); }
  };

  const faltaDato = verde?.carta === 144 ? !trato.trim() : verde?.carta === 145 ? !para : false;

  if (eligiendo && !resultado) return (
    <Hoja key="verdes" titulo={T.escogeVerde} completa alCerrar={() => setEligiendo(false)}>
      <div className="lista-verdes">
        {verdes.map(m => (
          <div key={m.id} className="verde-opcion" data-elegida={verde?.id === m.id || undefined}>
            <button type="button" className="verde-boton" data-suena="escoge" aria-pressed={verde?.id === m.id} onClick={() => { setElegida(m.id); setError(''); }}>
              <span className="mini-carta" aria-hidden="true"><Carta num={m.carta} mini /></span>
              <span><b>{CARTAS[m.carta].nombre}</b>{CARTAS[m.carta].texto}</span>
            </button>
            {verde?.id === m.id && m.carta === 144 && <label className="etiqueta">{T.queCambias}<input className="campo" value={trato} onChange={e => setTrato(e.target.value)} maxLength={120} placeholder={T.queCambiasEj} /></label>}
            {verde?.id === m.id && m.carta === 145 && <div className="etiqueta">{T.aQuien}<div className="rivales">{suplentes(estado, g).map(j => <button key={j.id} type="button" className="opcion" aria-pressed={para === j.id} disabled={!!impedimento(j)} onClick={() => setPara(j.id)}>{j.nombre}</button>)}</div></div>}
          </div>
        ))}
      </div>
      {error && <Falla>{error}</Falla>}
      <button type="button" className="boton verde" disabled={!verde || faltaDato || ocupado} onClick={() => responder('verde')}>{verde ? T.usar(CARTAS[verde.carta].nombre) : T.escogeVerde}</button>
    </Hoja>
  );

  // Ya contestada, la carta se apaga y sus rayos también: si no, se ven a través de ella.
  const apagada = (resultado && resultado.tipo !== 'va') || undefined;
  return (
    <Hoja key="carta" titulo={T.teLanzo(de)} completa alAbrir={volteada.current ? null : 'llega'} sinCerrar={!!resultado} alCerrar={() => alCerrar(g)}>
      <div ref={escena} className="escena">
        <i className={`rayos f-${CARTAS[g.carta].familia}`} data-apagados={apagada} aria-hidden="true" />
        <div className="tapete" data-apagada={apagada} data-cae={resultado?.tipo === 'no' || undefined} {...(resultado ? {} : inclinable)}>
          <div className={volteada.current ? 'voltea' : 'voltea nueva'} onAnimationEnd={e => {
            if (e.animationName !== 'voltea') return;
            volteada.current = true;
            const c = e.currentTarget.querySelector('.carta');
            aro(c, coloresDe(c)[0], 190); estalla(c, coloresDe(c), 18);
          }}><div className="cara-carta"><Carta num={g.carta} /></div><div className="cara-reverso"><Reverso /></div></div>
        </div>
        {resultado?.tipo === 'va' && <div className="sello">{T.va}</div>}
        {resultado?.tipo === 'verde' && resultado.num !== 146 && <div className="golpe"><Carta num={resultado.num} mini /></div>}
        {resultado?.tipo === 'verde' && resultado.volado && <Moneda gana={resultado.volado === 'gana'} />}
      </div>
      {g.nota && <p className="globo-nota">{g.nota}</p>}
      {!resultado ? (
        <div className="columna">
          {error && <Falla>{error}</Falla>}
          <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => responder('acepto')}>{T.vaLaCumplo}</button>
          {verdes.length > 0
            ? <button type="button" className="boton verde" disabled={ocupado} onClick={() => { volteada.current = true; setEligiendo(true); }}>{verdes.length === 1 ? T.respCon(CARTAS[verdes[0].carta].nombre) : T.respVerde}</button>
            : <p className="suave centrado">{g.sinVerde && tengoVerdes ? T.noAceptaVerde : T.sinVerdes}</p>}
          <button type="button" className="enlace" disabled={ocupado} onClick={() => responder('no')}>{estado.yo.puntos > 0 && !CARTAS[g.carta].picante ? T.estaNo : T.estaNoGratis}</button>
          <p className="suave centrado">{T.contestaEn(tiempoRestante(g.vence, conexion.ahora()))}</p>
        </div>
      ) : (
        <div className="columna entra tarde" data-volado={resultado.tipo === 'verde' && resultado.volado ? true : undefined}>
          <p className="resultado" role="status">
            {resultado.tipo === 'va' ? T.resVa(de) : resultado.tipo === 'no' ? T.resNo(de) : resultado.volado ? (resultado.volado === 'gana' ? T.voladoGana : T.voladoPierde) : T.resVerde[resultado.num]?.(de)}
          </p>
          <button type="button" className="boton amarillo" onClick={() => alCerrar(g)}>{T.volverMano}</button>
        </div>
      )}
    </Hoja>
  );
}

function Moneda({ gana }: { gana: boolean }) {
  return (
    <div className="moneda-aire" aria-hidden="true"><div className={gana ? 'moneda' : 'moneda cruz'}>
      <span className="lado">{'Sí'}</span><span className="lado atras">{'No'}</span>
    </div></div>
  );
}
