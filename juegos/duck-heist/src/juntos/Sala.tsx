// Lo que se ve antes y después de jugar con amigos: la sala de espera y la cuenta final. Van dentro de los menús de
// siempre, así que el teclado, el control y los dedos funcionan igual que en ellos.
import { useState } from 'react';
import { useAmigos } from '../amigos/amigos';
import { AgregarA, Invita, Nombre } from '../amigos/Piezas';
import { BANDA, libre, type Quien } from '../banda/banda';
import { DIFFICULTY_MODES } from '../game/engine';
import { useMenus } from '../menus/contexto';
import { Escena, Icono, Moneda, Pollito } from '../menus/dibujos';
import { Signo } from '../menus/iconos';
import { cuenta, numero, tiempo } from '../menus/nombres';
import { Boton } from '../menus/piezas';
import { DIFICULTAD_DE } from '../menus/textos';
import { Trozo } from '../rosca/Piezas';
import { REBANADAS } from '../rosca/rosca';
import { donde, type Lugar } from '../tren/tren';
import { nombre as limpio } from '../menus/nombres';
import { CABEN } from './cable';
import { guardaNombre, limpiaNombre, nombreDeSiempre } from './guardado';
import type { Estado, Modo, PartidaJuntos } from './partida';
import { COLORES } from './pinta';

/** `corto` va en los botones de quien abrió; `nombre`, en lo que leen los demás. */
const JUEGOS: { id: string; modo: Modo; sitio: Lugar; corto: string; nombre: string; aviso?: string }[] = [{ id: 'atraco', modo: 'atraco', sitio: 'banco', corto: 'Banco', nombre: 'Atraco al banco' }, { id: 'tren', modo: 'atraco', sitio: 'tren', corto: 'Tren', nombre: 'El tren del pan', aviso: 'Más difícil que el banco.' }, { id: 'sucursal', modo: 'atraco', sitio: 'sucursal', corto: 'Sucursal', nombre: 'La sucursal', aviso: 'Atraco corto: tres pisos.' }, { id: 'sinfin', modo: 'sinfin', sitio: 'banco', corto: 'Sin fin', nombre: 'Sin fin' }, { id: 'jefes', modo: 'jefes', sitio: 'banco', corto: 'Jefes', nombre: 'Puros jefes', aviso: 'El más difícil: un jefe tras otro.' }];
const va = (s: Estado) => JUEGOS.find(j => j.modo === s.modo && (s.modo !== 'atraco' || j.sitio === s.sitio))!;
const junta = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;

export function Sala({ s, p, manda, sal }: { s: Estado; p: PartidaJuntos; manda(): void; sal(): void }) {
  const { e, a, amplio } = useMenus(), [nombre, setNombre] = useState(p.nombre), yo = s.gente.find(g => g.yo)!, dueño = s.gente.find(g => g.lugar === 0), i = DIFFICULTY_MODES.indexOf(s.dificultad), solo = s.gente.filter(g => g.presente).length < 2;
  // En los lugares libres se paran tus amigos conectados y a quien ya invitaste; el último siempre abre la lista completa.
  const l = useAmigos(), conLista = l.estado === 'lista' || l.estado === 'sin-senal' && l.amigos.length > 0, aqui = s.gente.map(g => g.usuario.toLowerCase());
  const libres = Array.from({ length: CABEN }, (_, i) => i).filter(i => !s.gente.some(g => g.lugar === i)), cerca = l.amigos.filter(q => (q.haciendo || q.invite) && !aqui.includes(q.u.toLowerCase()));
  const cambia = (n: string, q: Quien) => { guardaNombre(n); p.cambia(n.trim() || nombreDeSiempre(), q); };
  const dificultad = (d: number) => { const m = DIFFICULTY_MODES[(i + d + DIFFICULTY_MODES.length) % DIFFICULTY_MODES.length]; p.ponDificultad(m === 'mad' && !e.madUnlocked ? DIFFICULTY_MODES[(i + 2 * d + DIFFICULTY_MODES.length) % DIFFICULTY_MODES.length] : m); };
  return <div className="mn-capa jt-sala" data-capa tabIndex={-1}>
    <div className="jt-fondo"><Escena de="guarida" escala={amplio ? 4 : 2} dy={amplio ? -150 : -82} /></div>
    <header><Boton id="salir" className="jt-atras" aria-label={s.mando ? 'Cerrar la sala' : 'Salir de la sala'} onClick={sal}><Signo de="atras" ancho={amplio ? 24 : 20} color="#fff3d8" /></Boton><h1>Jugar con amigos</h1>
      <p role="status">{solo ? `${conLista ? 'Invita a tus amigos o manda' : 'Mándales'} el código. Empiezan en cuanto haya dos o más.` : s.mando ? s.gente.length < CABEN ? 'Pueden empezar ya, o esperar a alguien más.' : 'Están completos.' : `${dueño?.nombre ?? 'Tu amigo'} empieza cuando estén listos.`}</p></header>
    <ol className="jt-lugares" aria-label="Quién está en la sala">{Array.from({ length: CABEN }, (_, i) => { const g = s.gente.find(q => q.lugar === i), n = libres.indexOf(i), ultimo = n === libres.length - 1, q = !g && conLista && !ultimo ? cerca[n] : undefined; return <li key={i} data-libre={!g || undefined} data-amigo={q ? '' : undefined} data-fuera={g && !g.presente || undefined} data-yo={g?.yo || undefined} style={{ ['--color' as string]: COLORES[i] }}>
      {g ? <><Pollito key={g.aspecto} aspecto={g.aspecto} ancho={amplio ? 172 : 92} vida /><Nombre u={g.yo ? '' : g.usuario} nombre={g.nombre} texto={g.yo ? 'Tú' : !g.presente ? 'Sin señal' : i === 0 ? 'Abrió la sala' : 'Ya entró'} /></> : q ? <Invita q={q} codigo={s.codigo} />
        : conLista && ultimo ? <Boton id="mas-amigos" tipo="limpio" className="am-mas" aria-label="Invitar a más amigos" onClick={() => a.ver('lista')}><i aria-hidden="true">+</i><b>Invitar</b></Boton> : <><i aria-hidden="true">+</i><b>Lugar libre</b></>}</li>; })}</ol>
    <div className="jt-mesa">
      <section className="jt-codigo-sala"><h2>Código</h2><p className="jt-clave" aria-label={`Código ${[...s.codigo].join(' ')}`}>{s.codigo}</p>
        <Boton id="mandar" principal={solo && s.mando} onClick={manda}>{s.enCanal || !s.mando ? 'Mandar enlace' : 'Conectando'}</Boton></section>
      <section className="jt-tu"><h2><label htmlFor="jt-nombre">Tu nombre</label></h2>
        <input id="jt-nombre" data-id="nombre" value={nombre} maxLength={12} autoComplete="off" spellCheck={false} onChange={ev => { const n = limpiaNombre(ev.target.value); setNombre(n); cambia(n, yo.quien); }} />
        <div className="jt-quien" role="group" aria-label="Con quién entras">{BANDA.map(c => <Boton key={c.id} id={'quien-' + c.id} tipo="limpio" aria-label={c.nombre} aria-pressed={yo.quien === c.id} apagado={!libre(e, c.id)} porque={`${c.nombre} sigue en una celda. Busca su celda en un atraco.`} onClick={() => cambia(nombre, c.id)}><Pollito aspecto={c.id === 'pollito' ? e.equippedSkin : c.id} ancho={amplio ? 68 : 40} /></Boton>)}</div></section>
      <section className="jt-arranca"><h2>Qué juegan</h2>
        {s.mando ? <div className="jt-modo" role="group" aria-label="Qué juegan">{JUEGOS.map(j => <Boton key={j.id} id={'modo-' + j.id} tipo="limpio" aria-pressed={va(s) === j} aria-label={j.nombre} onClick={() => p.ponModo(j.modo, j.sitio)}>{j.corto}</Boton>)}</div> : <p className="jt-van">{va(s).nombre}</p>}
        {va(s).aviso && (amplio || !s.mando) && <p className="jt-aviso">{va(s).aviso}</p>}
        {s.mando ? <div className="jt-dureza"><Boton id="menos" aria-label="Otra dificultad" onClick={() => dificultad(-1)}><Signo de="atras" ancho={amplio ? 20 : 16} color="#fff3d8" /></Boton><div className="jt-nivel"><b aria-live="polite">{DIFICULTAD_DE[s.dificultad]}</b>{!amplio && va(s).aviso && <p className="jt-aviso">{va(s).aviso}</p>}</div><Boton id="mas" aria-label="Siguiente dificultad" onClick={() => dificultad(1)}><span className="jt-voltea"><Signo de="atras" ancho={amplio ? 20 : 16} color="#fff3d8" /></span></Boton></div>
          : <div className="jt-dureza es-fija"><b>Dificultad: {DIFICULTAD_DE[s.dificultad].toLowerCase()}</b></div>}
        {s.mando ? <Boton id="empezar" tipo="primario" principal={!solo} apagado={solo} porque="Falta al menos un amigo." onClick={() => p.empieza()}>Empezar</Boton> : <p className="jt-espera"><i className="jt-puntos" aria-hidden="true" />Esperando</p>}
      </section>
    </div>
  </div>;
}

export function Final({ s, p, sal }: { s: Estado; p: PartidaJuntos; sal(): void }) {
  const { amplio } = useMenus(), gano = s.como === 'calle', tren = donde(s.piso).tren, corta = donde(s.piso).lugar === 'sucursal', jefes = s.modo === 'jefes', sinFin = jefes || s.modo === 'sinfin', dueño = s.gente.find(g => g.lugar === 0), otros = s.gente.filter(g => !g.yo);
  const d = DIFICULTAD_DE[s.dificultad].toLowerCase(), marca = s.ronda > s.marca ? `Es su mejor marca juntos en ${d}.` : s.ronda === s.marca ? `Igualaron su mejor marca juntos en ${d}.` : `Su mejor marca juntos en ${d} es la ${jefes ? 'pelea' : 'ronda'} ${numero(s.marca)}.`;
  const COLUMNAS = [jefes ? 'Jefes' : 'Guardias', 'Migajas', 'Caídas', 'Levantó'], valor = (c: number[], i: number) => c[[0, 2, 3, 4][i]] ?? 0;
  return <div className="mn-capa jt-final" data-capa tabIndex={-1} style={{ ['--acento' as string]: gano ? '#ffc23a' : '#ff7d74' }}><div className="mn-velo" />
    <section>
      <header><Icono id={sinFin ? 'crumb_bag' : corta ? 'los_ahorros' : tren ? 'la_masa_madre' : 'el_pan_dorado'} ancho={amplio ? 92 : 56} silueta={!gano && !sinFin} /><div><h1>{gano ? corta ? '¡Se llevaron los ahorros!' : tren ? '¡Se llevaron la Masa Madre!' : '¡Se llevaron el Pan Dorado!' : 'Los atraparon'}</h1>
        <p>{gano ? `${corta ? 'Los' : tren ? 'La' : 'Lo'} sacaron entre ${junta(s.gente.map(g => g.yo ? 'tú' : g.nombre).sort((x, y) => Number(y === 'tú') - Number(x === 'tú')))}, en ${tiempo(s.tiempo)}.` : sinFin ? `Llegaron a la ${jefes ? 'pelea' : 'ronda'} ${numero(s.ronda)} en ${tiempo(s.tiempo)}. ${marca}` : `Llegaron al ${donde(s.piso).dice.toLowerCase()}, ${limpio(donde(s.piso).nombre)}, en ${tiempo(s.tiempo)}.`}</p></div></header>
      <table><thead><tr><th scope="col">Pollito</th>{COLUMNAS.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{s.gente.map(g => <tr key={g.lugar} data-yo={g.yo || undefined} style={{ ['--color' as string]: COLORES[g.lugar] }}><th scope="row"><i /><Pollito aspecto={g.aspecto} ancho={amplio ? 44 : 30} cara={gano ? 'open' : 'dizzy'} />{g.yo ? `${g.nombre} (tú)` : g.nombre}</th>{COLUMNAS.map((c, i) => <td key={c} data-mejor={valor(g.cuentas, i) > 0 && i !== 2 && otros.length > 0 && s.gente.every(q => valor(q.cuentas, i) <= valor(g.cuentas, i)) && s.gente.some(q => valor(q.cuentas, i) < valor(g.cuentas, i)) || undefined}>{numero(valor(g.cuentas, i))}</td>)}</tr>)}</tbody></table>
      {s.rosca && <p className="jt-rosca"><Trozo ancho={amplio ? 48 : 30} /><span>{s.rosca.van ? `Salieron ${s.rosca.van} de ${REBANADAS} rebanadas de rosca.` : 'No salió ninguna rebanada de rosca.'}{s.rosca.pone && ` ${s.rosca.tuyo ? 'A ti te' : `A ${s.rosca.pone} le`} tocaron los tamales.`}{s.rosca.completa && <b> Completaste la rosca: el Pato rosca te espera en el armario.</b>}</span></p>}
      <footer><AgregarA gente={otros.map(g => g.usuario)} />{s.monedas > 0 && <p className="jt-ganaste"><Moneda ancho={amplio ? 30 : 22} />Te quedas con {cuenta(s.monedas, 'moneda', 'monedas')}.</p>}
        <Boton id="salir" tipo="secundario" principal={!s.mando} onClick={sal}>Salir</Boton>
        {s.callado === 'cerrada' ? <p className="jt-espera">{dueño?.nombre ?? 'Tu amigo'} cerró la sala.</p> : s.mando ? <Boton id="otra" tipo="primario" principal onClick={() => p.otraVez()}>Otra vez</Boton> : <p className="jt-espera"><i className="jt-puntos" aria-hidden="true" />{dueño?.nombre ?? 'Tu amigo'} decide si juegan otra.</p>}</footer>
    </section>
  </div>;
}
