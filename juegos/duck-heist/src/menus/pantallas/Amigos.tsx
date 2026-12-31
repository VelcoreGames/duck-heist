import { useEffect, useState } from 'react';
import { amigos, andaEn, delEnlace, mismo, useAmigos } from '../../amigos/amigos';
import { Renglon } from '../../amigos/Piezas';
import { miAspecto } from '../../banda/banda';
import { useCuenta } from '../../cloud/cuenta';
import { useMarcas } from '../../marcas/marcas';
import { useMenus } from '../contexto';
import { Pollito } from '../dibujos';
import { Escenario, Foro } from '../escenario';
import { cuenta as cuantos } from '../nombres';
import { Boton, Pantalla, Tecla } from '../piezas';

const PIDE_TODO = 'Con una cuenta puedes agregar amigos, ver quién está jugando e invitarlos desde aquí.';

/** Con amigos: abrir una sala o entrar con un código, y tu lista para invitar sin dictar nada. */
export default function Amigos() {
  const { e, a, amplio } = useMenus(), l = useAmigos(), m = useMarcas(), cuenta = useCuenta(), [codigo, setCodigo] = useState(''), [quien, setQuien] = useState('');
  useEffect(() => { amigos.fresca(); }, []);
  const hay = l.estado === 'lista' || l.estado === 'sin-senal' && l.amigos.length > 0, estan = l.amigos.filter(q => q.haciendo), yo = miAspecto(e);
  const enlace = delEnlace(), nuevo = enlace && !mismo(enlace, l.yo) && !l.amigos.some(q => mismo(q.u, enlace)) ? enlace : '';
  // Los que están conectados se paran contigo; si no hay nadie, se ve tu lugar y tres vacíos.
  const lados = [-1, 1, -2].map((d, i) => ({ d, q: estan[i] })), grande = amplio ? 210 : 104, chico = amplio ? 140 : 72;
  const nada = l.amigos.length + l.piden.length + l.pedi.length + l.invitan.length === 0 && !nuevo;
  const manda = async () => { if (await a.agregar(quien)) setQuien(''); };
  return <Pantalla clase="amigos" acento="#6cc8ff" titulo="Con amigos" nota={hay ? estan.length ? cuantos(estan.length, 'amigo conectado', 'amigos conectados') : `Tu usuario es ${l.yo}` : undefined}
    escenario={<Escenario fondo={<Foro tono="carrera" color="#6cc8ff" alto={amplio ? .5 : .46} clave={yo}><div className="am-foro">
      {lados.map(({ d, q }) => <span key={d} data-vacio={q ? undefined : ''} style={{ ['--d' as string]: d }}>{q ? <Pollito aspecto={q.aspecto} ancho={chico} vida /> : <i>+</i>}</span>)}
      <Pollito aspecto={yo} ancho={grande} vida /></div></Foro>}>
      <p className="am-dice">{amplio ? 'De dos a cuatro en el mismo atraco, cada quien en su pantalla.' : 'De dos a cuatro, cada quien en su pantalla.'}</p>
      <Boton id="abrir" tipo="primario" principal onClick={() => a.abrirSala()}>Abrir una sala<Tecla t="Enter" control="A" /></Boton>
      <div className="am-codigo"><label className="mn-fila mn-codigo"><small>Entrar con un código</small>
        <input data-id="codigo" data-enter="entrar" value={codigo} placeholder="Código" maxLength={7} spellCheck={false} autoComplete="off" autoCapitalize="characters" enterKeyHint="go" onChange={ev => setCodigo(ev.target.value.toUpperCase())} /></label>
        <Boton id="entrar" onClick={() => a.entrarSala(codigo)}>Entrar</Boton></div>
    </Escenario>}>
    {hay ? <>
      <div className="am-agregar"><label className="mn-fila mn-codigo"><small>Agregar por su usuario</small>
        <input data-id="usuario" data-enter="agregar" value={quien} placeholder="Usuario" maxLength={21} spellCheck={false} autoComplete="off" autoCapitalize="none" enterKeyHint="send" onChange={ev => setQuien(ev.target.value)} /></label>
        <Boton id="agregar" onClick={() => void manda()}>Agregar</Boton><Boton id="mi-enlace" onClick={() => void a.mandarMiEnlace(l.yo)}>{amplio ? 'Mandar mi enlace' : 'Mi enlace'}</Boton></div>
      {nada ? <div className="am-vacia"><h2>Aquí van tus amigos</h2><p>Escribe el usuario de alguien o mándale tu enlace. Cuando te acepte, se invitan desde aquí y cada quien ve por dónde anda y las marcas del otro.</p></div>
        : <ul className="am-lista mn-desliza" data-desliza aria-label="Tus amigos">
          {l.invitan.map(i => <Renglon key={'i' + i.u} tono="invita" aspecto={i.aspecto} nombre={i.u} texto="Te invita a su sala"><Boton id={'entrar-' + i.u} tipo="oro" onClick={() => void a.contestarInvitacion(i.u, true)}>Entrar</Boton><Boton id={'no-' + i.u} onClick={() => void a.contestarInvitacion(i.u, false)}>Ahora no</Boton></Renglon>)}
          {nuevo && <Renglon tono="pide" aspecto="robber" nombre={nuevo} texto="Abriste su enlace"><Boton id="agregar-enlace" tipo="oro" onClick={() => void a.agregar(nuevo)}>Agregar</Boton><Boton id="no-enlace" onClick={() => a.noAgregar()}>Ahora no</Boton></Renglon>}
          {l.piden.map(q => <Renglon key={'p' + q.u} tono="pide" aspecto={q.aspecto} nombre={q.u} texto="Quiere agregarte"><Boton id={'si-' + q.u} tipo="oro" aria-label={`Aceptar a ${q.u}`} onClick={() => void a.contestar(q.u, true)}>Aceptar</Boton><Boton id={'nop-' + q.u} aria-label={`No aceptar a ${q.u}`} onClick={() => void a.contestar(q.u, false)}>No</Boton></Renglon>)}
          {l.amigos.filter(q => !l.invitan.some(i => i.u === q.u)).map(q => <Renglon key={q.u} aspecto={q.aspecto} nombre={q.u} texto={l.estado === 'lista' ? andaEn(q.haciendo) : 'Sin conexión'} lejos={!q.haciendo} abre={m.gente.some(x => x.u === q.u) ? () => a.ver('cara:' + q.u) : undefined}>
            {q.haciendo && <Boton id={'invitar-' + q.u} tipo="oro" aria-label={`Abrir una sala e invitar a ${q.u}`} onClick={() => a.abrirSala(q.u)}>Invitar</Boton>}
            <Boton id={'quitar-' + q.u} aria-label={`Quitar a ${q.u}`} onClick={() => a.ver('quitar:' + q.u)}>Quitar</Boton></Renglon>)}
          {l.pedi.map(u => <Renglon key={'e' + u} lejos aspecto="robber" nombre={u} texto="Todavía no te contesta"><Boton id={'retirar-' + u} aria-label={`Retirar la solicitud a ${u}`} onClick={() => void a.quitarAmigo(u)}>Retirar</Boton></Renglon>)}
          {l.amigos.length > 0 && <li className="am-privado">Tus amigos ven dónde andas y tus marcas.</li>}
        </ul>}
    </> : <div className="am-vacia">{l.estado === 'cargando' ? <h2>Buscando a tus amigos</h2>
      : l.estado === 'sin-cuenta' ? <><h2>{nuevo ? `${nuevo} te quiere en su lista` : 'Agrega a tus amigos'}</h2><p>{PIDE_TODO}</p>{cuenta && <div><Boton id="crear" tipo="oro" onClick={() => cuenta.crearCuenta()}>Crear cuenta</Boton><Boton id="tengo" onClick={() => cuenta.entrar()}>Ya tengo cuenta</Boton></div>}<p>Sin cuenta también pueden jugar: abre una sala y manda el enlace.</p></>
        : <><h2>Tu lista no contesta</h2><p>Mientras, abre una sala y manda el enlace: para jugar no hace falta la lista.</p></>}</div>}
  </Pantalla>;
}
