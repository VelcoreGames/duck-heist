import { useEffect, useState, type CSSProperties } from 'react';
import { amigos, delEnlace, useAmigos } from '../../amigos/amigos';
import { Tarjeta } from '../../amigos/Piezas';
import { BANDA, compa, escogido, libre } from '../../banda/banda';
import { dailyKey } from '../../game/dailyChallenge';
import { useCuenta } from '../../cloud/cuenta';
import { marcas, useMarcas } from '../../marcas/marcas';
import { enInicio, tabla } from '../../marcas/tabla';
import { useMenus } from '../contexto';
import { Arte, Icono, Pollito } from '../dibujos';
import { pintaAzotea } from '../escenas/azotea';
import { Telon } from '../escenario';
import { Signo } from '../iconos';
import { Boton, Monedas, Tecla } from '../piezas';
import { cuenta as cuantos, numero } from '../nombres';
import { nivelVa, nombreNivel } from '../../sebusca/sebusca';
import { dureza, MEDALLA } from '../textos';
import { donde } from '../../tren/tren';
import { Riel } from '../Riel';
import { cobraPendientes } from '../../game/engine';
import type { GameEngine } from '../../game/types';
import { ROJO } from '../../puros/dichos';
import { AvisoLogros } from '../../logros/Piezas';
import { Charola } from '../../rosca/Charola';
import { hayRosca } from '../../rosca/fecha';

/** Dónde se para cada quien junto a quien va a entrar: a los lados y un paso atrás. */
const LADO = [-1, 1, -2, 2];

/** Inicio: quién entra, y a un lado los tres modos con cómo vas en cada uno. */
/** "Vas en el piso 3 de 6" o "Vas en el tramo 2 de 4". */
const dichoDonde = (piso: number) => { const d = donde(piso); return d.lugar === 'sucursal' ? `Sucursal, piso ${d.n} de ${d.de}` : `Vas en el ${d.palabra.toLowerCase()} ${d.n} de ${d.de}`; };

export default function Guarida() {
  const [, pinta] = useState(0);
  const { e, a, amplio } = useMenus(), cuenta = useCuenta(), sinCaja = hayRosca();
  const l = useAmigos(), estan = l.amigos.filter(q => q.haciendo).length, contesta = l.piden.length + l.invitan.length > 0 || !!delEnlace();
  const m = useMarcas(), pasaron = marcas.pasaron(e), entreAmigos = enInicio(tabla(e, m), pasaron, amplio);
  useEffect(() => { amigos.fresca(); marcas.fresca(); cobraPendientes(e); if (e.logrosNuevos?.avisa) pinta(n => n + 1); }, []);
  const guardado = e.heistCheckpointFloor > 0, dif = e.heistCheckpointDifficulty, va = compa(escogido(e));
  const hoy = e.dailyProfile.current, jugadoHoy = hoy.key === dailyKey() && hoy.attempts > 0;
  const mejorDe = (l: GameEngine['endlessRecords']) => Math.max(0, ...Object.values(l).map(r => r?.round ?? 0)), mejor = mejorDe(e.endlessRecords), pelea = mejorDe(e.jefesRecords);
  /** Por dónde vas o hasta dónde has llegado. Donde hay poco lugar, corto: el nombre del modo ya dice de qué es la cuenta. */
  const comoVas = (que: 'ronda' | 'pelea', va: number, record: number, corto = !amplio) => va ? `Vas en la ${corto ? '' : `${que} `}${numero(va)}` : record ? `${corto ? 'Récord:' : `Tu récord: ${que}`} ${numero(record)}` : 'Sin récord';
  const aspecto = (id: string) => id === 'pollito' ? e.equippedSkin : id, detras = BANDA.filter(q => q.id !== va.id && libre(e, q.id));
  const grande = amplio ? 270 : 146, chico = amplio ? 178 : 98;
  return <div className="mn-capa mn-pantalla mn-guarida" data-capa data-riel="inicio" tabIndex={-1} style={{ ['--acento' as string]: '#ffc23a' }}>
    <Riel activa="inicio" />
    <div className="mn-sala" data-invita={l.invitan.length || e.logrosNuevos?.avisa ? '' : undefined}>
      <div className="mn-sala-fondo"><Telon clave={String(sinCaja)} desde={.4} pinta={(c, w, h, t) => pintaAzotea(c, w, h, t, sinCaja)} /></div>
      <h1 className="mn-logo"><Arte de="logo" ancho={amplio ? 564 : 282} alto={amplio ? 84 : 42} texto="Duck Heist" /></h1>
      <Boton id="equipo" tipo="limpio" className="mn-equipo" aria-label={`Entra ${va.nombre}. Cambiar`} onClick={() => a.abrir('banda')}>
        {detras.map((q, i) => <Pollito key={q.id} aspecto={aspecto(q.id)} ancho={chico} vida className="mn-compi" style={{ ['--d' as string]: LADO[i] } as CSSProperties} />)}
        <Pollito aspecto={aspecto(va.id)} ancho={grande} vida className="mn-compi es-va" />
        <span className="mn-equipo-letrero"><small>Entra</small>{va.nombre}</span>
      </Boton>
      <Charola />
      {l.invitan.length ? <Tarjeta /> : <AvisoLogros />}
    </div>
    <div className="mn-esquina">
      {cuenta && <Boton id="cuenta" tipo="limpio" className={`mn-quien${cuenta.estado === 'invitado' ? '' : ' es-dentro'}`} aria-label={cuenta.estado === 'invitado' ? 'Sin sesión. Entrar a tu cuenta' : `Tu perfil: ${cuenta.nombre}. Sesión iniciada`} onClick={() => { a.abrir('ajustes'); a.verAjustes('cuenta'); }}>{cuenta.estado === 'invitado' ? <Signo de="cuenta" ancho={amplio ? 20 : 16} /> : <i className="mn-inicial" aria-hidden="true">{cuenta.nombre.slice(0, 1).toUpperCase()}</i>}<span><b>{cuenta.estado === 'invitado' ? 'Entrar' : cuenta.nombre}</b><small>{cuenta.estado === 'invitado' ? 'Sin sesión' : 'Sesión iniciada'}</small></span></Boton>}
      <Boton id="como" tipo="limpio" className="mn-quien mn-ayuda" aria-label="Cómo jugar" onClick={() => a.abrir('como')}><Signo de="ayuda" ancho={amplio ? 20 : 16} color="#ffc23a" />{amplio && <b>Cómo jugar</b>}</Boton>
      <Monedas n={e.totalGoldenCrumbs} />
    </div>
    <div className="mn-modos">
      <Boton id="atraco" tipo="limpio" principal className="mn-modo es-atraco" onClick={() => a.abrir('atraco')}>
        <Icono id="el_pan_dorado" ancho={amplio ? 144 : 84} />
        <b>{guardado ? 'Seguir el atraco' : 'Planear el atraco'}</b>
        <small>{guardado ? `${e.heistCheckpointFuga ? donde(e.heistCheckpointFloor - 1).tren ? 'Vas en la salida del tren' : 'Vas en la fuga' : dichoDonde(e.heistCheckpointFloor - 1)}${dif ? ` · ${dureza(dif, e.heistCheckpointNivel)}` : ''}` : nivelVa(e) ? nombreNivel(nivelVa(e)) : 'El banco, el tren o la sucursal'}</small>
        <Tecla t="Enter" control="A" />
      </Boton>
      <Boton id="diario" tipo="limpio" className="mn-modo es-diario" onClick={() => a.abrir('diario')} aria-label={`Desafío diario${jugadoHoy ? '' : ', no lo has jugado hoy'}${entreAmigos ? `. ${enInicio(tabla(e, m), pasaron, true)}` : ''}`}>
        <span className="mn-modo-icono"><Signo de="diario" ancho={amplio ? 40 : 28} color="#ff7d74" hueco="#2b1939" /></span>
        <b>{amplio ? 'Desafío diario' : 'Diario'}</b><small>{entreAmigos || (jugadoHoy ? hoy.bestMedal === 'NONE' ? `${numero(hoy.bestScore)} puntos hoy` : `${MEDALLA[hoy.bestMedal]} hoy` : 'Hoy sin jugar')}</small>{(!jugadoHoy || pasaron.length > 0) && <i className="mn-punto-rojo" />}
      </Boton>
      <Boton id="sinfin" tipo="limpio" className="mn-modo es-sinfin" aria-label={`Atraco sin fin. ${comoVas('ronda', e.endlessCheckpointRound, mejor, false)}`} onClick={() => a.abrir('sinfin')}>
        <span className="mn-modo-icono"><Signo de="sinfin" ancho={amplio ? 40 : 28} color="#c7a6ff" /></span>
        <b>{amplio ? 'Atraco sin fin' : 'Sin fin'}</b><small>{comoVas('ronda', e.endlessCheckpointRound, mejor)}</small>
      </Boton>
      <Boton id="jefes" tipo="limpio" className="mn-modo es-jefes" aria-label={`Puros jefes. ${comoVas('pelea', e.jefesGuardado?.ronda ?? 0, pelea, false)}`} onClick={() => a.abrir('jefes')}><Signo de="jefes" ancho={amplio ? 40 : 24} color={ROJO} hueco="#2b1939" /><span><b>Puros jefes</b><small>{comoVas('pelea', e.jefesGuardado?.ronda ?? 0, pelea, true)}</small></span></Boton>
      <Boton id="amigos" tipo="limpio" className="mn-modo es-como es-amigos" aria-label={`Jugar con amigos${estan ? `, ${cuantos(estan, 'conectado', 'conectados')}` : ''}${contesta ? ', alguien espera tu respuesta' : ''}`} onClick={() => a.abrir('amigos')}><span className="am-cuantos">{estan > 0 ? <em>{estan}</em> : <Signo de="banda" ancho={amplio ? 26 : 16} color="#1d1026" />}{contesta && <i className="mn-punto-rojo" />}</span><b>Con amigos</b></Boton>
    </div>
  </div>;
}
