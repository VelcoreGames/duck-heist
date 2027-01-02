import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { quitarVistos, renovarAvisos } from './avisos';
import { BASE } from './casa';
import { alDiaConCuenta, faltaCuenta } from './google';
import { avisosSiempre } from './instalar';
import { codigoDe, haySesion, llamar } from './nube';
import type { Estado, Invitacion, ResumenSala, Tipo } from './tipos';
import { ERRORES, MODOS, T, mensajeError } from './textos';
import { sonidosPrendidos, suena } from './sonidos';
import { sonidosDe } from './sonidosDe';
import { normalizarCodigo, normalizarPase } from './utiles';
import { quieto } from './efectos';
import { Cortina } from './piezas/Cortina';
import { GenteDeSala, comoSeVen } from './piezas/Persona';
import { Flotan } from './piezas/Reacciones';
import { esDeUno } from './celular';
import { anotarUltimo, caraGuardada, nombreGuardado } from './gustos';
import { mandarPendientes } from './noGusta';
import { mandarCuentas } from './cuentas';
import { recordarLista } from './noche';
import { tiembla } from './reloj';
import { useSala } from './useSala';
import { vioGuia } from './vistas';
import { llevarCara } from './miCara';
import { useLlevarColor } from './miColor';
import { Cargando } from './perezosa';
import { Entrada } from './pantallas/Entrada';
import { Baraja, Crear, Espera, Explicando, Final, Guia, Historial, Mesa, OirSonidos, Rondas, Turnos, Ultima, UnCelular, pantallaDe } from './pantallas';

type Ruta = { vista: 'inicio'; codigo: string } | { vista: 'crear'; tipo: Tipo | null } | { vista: 'celular'; tipo: Tipo | null } | { vista: 'historial' } | { vista: 'sala'; codigo: string; id: string };

const direccion = (r: Ruta) => (r.vista === 'historial' ? `${BASE}?historial` : r.vista === 'crear' || r.vista === 'celular' ? `${BASE}?${r.vista}${r.tipo ? `=${r.tipo}` : ''}` : r.vista === 'sala' || r.codigo ? `${BASE}?sala=${r.codigo}` : BASE);
const leer = (): Ruta => {
  const q = new URLSearchParams(location.search);
  if (q.has('historial')) return { vista: 'historial' };
  if (q.has('celular')) return { vista: 'celular', tipo: MODOS.find(m => m.id === q.get('celular') && esDeUno(m.id))?.id ?? null };
  return q.has('crear') ? { vista: 'crear', tipo: MODOS.find(m => m.id === q.get('crear'))?.id ?? null } : { vista: 'inicio', codigo: normalizarCodigo(q.get('sala') ?? '') };
};

// ?sonidos: una página aparte para oír cada sonido del juego.
const OIR = new URLSearchParams(location.search).has('sonidos');

/** ?pase=…: lo trae el QR que sale en la computadora (pantallas/Computadora.tsx). Vale una sola vez: se quita de la dirección. */
function tomarPase() {
  const url = new URL(location.href), pase = normalizarPase(url.searchParams.get('pase') ?? '');
  if (url.searchParams.has('pase')) { url.searchParams.delete('pase'); history.replaceState(null, '', url.pathname + url.search); }
  return pase;
}
const PASE = tomarPase();

export function App() {
  const [ruta, setRuta] = useState<Ruta>(leer);
  // Con sesión guardada primero se revisa si el enlace es de una sala donde ya estoy.
  const [salas, setSalas] = useState<ResumenSala[] | null>(() => (haySesion() ? null : []));
  const [invitaciones, setInvitaciones] = useState<Invitacion[]>([]);
  const [aviso, setAviso] = useState('');
  const [volviendo, setVolviendo] = useState(faltaCuenta);
  const [trayendo, setTrayendo] = useState(!!PASE);
  const paso = useRef(0);

  const ir = useCallback((r: Ruta, reemplazar = false) => {
    paso.current++;
    const igual = direccion(r) === location.pathname + location.search;
    history[reemplazar || igual ? 'replaceState' : 'pushState'](null, '', direccion(r));
    setRuta(r);
    window.scrollTo(0, 0);
  }, []);

  /** Mis salas y las invitaciones que me han hecho. `callado`: si falla, no dice nada, porque nadie lo pidió. */
  const cargarSalas = useCallback(async (callado = false) => {
    const nada = { salas: [] as ResumenSala[], invitaciones: [] as Invitacion[] };
    if (!haySesion()) { setSalas([]); return nada; }
    try {
      const { salas: s, invitaciones: i = [] } = await llamar<{ salas: ResumenSala[]; invitaciones?: Invitacion[] }>('mis_salas', {}, { crear: false });
      setSalas(s); setInvitaciones(i); return { salas: s, invitaciones: i };
    } catch (e) {
      setSalas(x => x ?? []);
      if (!callado && codigoDe(e) === 'sin_internet') setAviso(ERRORES.sin_internet);
      return nada;
    }
  }, []);

  /** Abre la ruta actual: si el código es de una de mis salas, entra directo. Si mientras tanto la persona ya se movió, la deja donde está. */
  const abrir = useCallback(async (r: Ruta) => {
    const este = ++paso.current;
    if (r.vista !== 'inicio') { setRuta(r); setSalas(x => x ?? []); return; }
    const mias = await cargarSalas(), s = mias.salas.find(x => x.codigo === r.codigo), i = !s && mias.invitaciones.find(x => x.codigo === r.codigo);
    if (este !== paso.current) return;
    // Tocó el aviso de una invitación: ya se sabe quién es, así que entra sin escribir nada.
    const id = s ? s.id : i ? await aceptar(i).catch(() => '') : '';
    if (este !== paso.current) return;
    setRuta(id ? { vista: 'sala', codigo: r.codigo, id } : r);
  }, [cargarSalas]);

  useEffect(() => {
    const vuelta = alDiaConCuenta();
    // Las salas que venían en el QR de la computadora. Va después de la cuenta: se pasan a quien quede dentro.
    const traer = async () => {
      if (PASE) await llamar('pase_usar', { p_pase: PASE }).catch(e => setAviso(mensajeError(codigoDe(e))));
      setTrayendo(false); void abrir(leer());
    };
    if (!vuelta) { setVolviendo(false); void traer(); }
    else void vuelta.then(({ sala, mensaje }) => {
      if (sala) history.replaceState(null, '', `${BASE}?sala=${sala}`);
      setAviso(mensaje); setVolviendo(false); setRuta(leer()); void traer();
    });
    const atras = () => { setAviso(''); void abrir(leer()); };
    window.addEventListener('popstate', atras);
    // Llegó un aviso y sw.js pregunta qué sala se está viendo, o lo tocaron con el juego ya abierto: va a esa sala.
    const tocado = (e: MessageEvent) => {
      const { abrir: sala, queSala } = (e.data ?? {}) as { abrir?: unknown; queSala?: unknown };
      if (queSala) return e.ports[0]?.postMessage(avisosSiempre ? '' : new URLSearchParams(location.search).get('sala') ?? '');
      if (typeof sala !== 'string') return;
      setAviso(''); history.pushState(null, '', sala ? `${BASE}?sala=${sala}` : BASE); void abrir(leer());
    };
    navigator.serviceWorker?.addEventListener('message', tocado);
    return () => { window.removeEventListener('popstate', atras); navigator.serviceWorker?.removeEventListener('message', tocado); };
  }, [abrir]);

  // La entrada se pone al día sola: ahí es donde caen las invitaciones.
  useEffect(() => {
    if (ruta.vista !== 'inicio') return;
    const ver = () => { if (!document.hidden && navigator.onLine) void cargarSalas(true); }, reloj = setInterval(ver, 15000);
    document.addEventListener('visibilitychange', ver);
    window.addEventListener('online', ver);
    return () => { clearInterval(reloj); document.removeEventListener('visibilitychange', ver); window.removeEventListener('online', ver); };
  }, [ruta.vista, cargarSalas]);

  // Las preguntas que no gustaron y las partidas que se contaron mientras no había internet se mandan al volver.
  useEffect(() => { const ver = () => { void mandarPendientes(); void mandarCuentas(); }; ver(); window.addEventListener('online', ver); return () => window.removeEventListener('online', ver); }, [ruta.vista]);

  const entrarA = useCallback((id: string, codigo: string) => { setAviso(''); ir({ vista: 'sala', codigo, id }); }, [ir]);
  const inicio = useCallback((mensaje = '') => { setAviso(mensaje); ir({ vista: 'inicio', codigo: '' }, true); void cargarSalas(); }, [ir, cargarSalas]);

  if (OIR) return <OirSonidos />;
  if (volviendo) return <Cargando t={T.entrando} />;
  if (trayendo) return <Cargando t={T.trayendo} />;
  if (ruta.vista === 'sala') return <SalaAbierta key={ruta.id} id={ruta.id} codigo={ruta.codigo} alSalir={inicio} entrarA={entrarA} />;
  if (ruta.vista === 'historial') return <Historial alVolver={() => inicio()} />;
  if (ruta.vista === 'celular') return <UnCelular tipo={ruta.tipo} escoger={tipo => ir({ vista: 'celular', tipo })} alVolver={() => (ruta.tipo ? ir({ vista: 'celular', tipo: null }, true) : inicio())} />;
  if (ruta.vista === 'crear') return <Crear unCelular={tipo => ir({ vista: 'celular', tipo })} tipo={ruta.tipo} escoger={tipo => ir({ vista: 'crear', tipo })} alCrear={entrarA} alVolver={() => (ruta.tipo ? ir({ vista: 'crear', tipo: null }, true) : inicio())} />;
  if (salas === null && ruta.codigo) return <Cargando />;
  return <Entrada key={ruta.codigo} codigoInicial={ruta.codigo} salas={salas} invitaciones={invitaciones} aviso={aviso} entrarA={entrarA} crear={() => { setAviso(''); ir({ vista: 'crear', tipo: null }); }} otroCodigo={() => inicio()} alBorrar={() => inicio()} unCelular={() => { setAviso(''); ir({ vista: 'celular', tipo: null }); }} historial={() => { setAviso(''); ir({ vista: 'historial' }); }}
    responder={async (i, que) => { if (que === 'si') return entrarA(await aceptar(i), i.codigo); setInvitaciones(l => l.filter(x => x.id !== i.id)); await llamar('invitacion', { p_id: i.id, p_accion: que }, { crear: false }); }} />;
}

/** Dice que sí a una invitación y devuelve la sala. */
async function aceptar(i: Invitacion) {
  const { sala } = await llamar<{ sala: string }>('invitacion', { p_id: i.id, p_accion: 'si', p_nombre: nombreGuardado() || i.nombre }, { crear: false });
  await llevarCara(sala, caraGuardada());
  return sala;
}

function SalaAbierta({ id, codigo, alSalir, entrarA }: { id: string; codigo: string; alSalir: (mensaje?: string) => void; entrarA: (id: string, codigo: string) => void }) {
  const conexion = useSala(id);
  const { estado, conectado, fuera } = conexion;
  const antes = useRef<Estado | null>(null);
  // Se decide mientras se dibuja, para que la pantalla nueva no se alcance a ver antes del telón.
  const [visto, setVisto] = useState<Estado | null>(null);
  const [telon, setTelon] = useState<{ tipo: Tipo; num: number; tapa: boolean } | null>(null);
  if (estado && estado !== visto) {
    setVisto(estado);
    if (visto && estado.sala.estado === 'jugando' && (visto.sala.estado !== 'jugando' || visto.sala.tipo !== estado.sala.tipo) && !quieto()) {
      // De un juego de cartas a otro la pantalla es la misma: sigue ahí detrás, con lo que tenga abierto.
      setTelon({ tipo: estado.sala.tipo, num: estado.rev, tapa: visto.sala.estado !== 'jugando' || !visto.ronda || !estado.ronda });
    }
  }
  useEffect(() => { if (fuera) alSalir(mensajeError(fuera)); }, [fuera, alSalir]);
  useEffect(() => {
    if (!estado) return;
    for (const x of sonidosDe(antes.current, estado)) {
      suena(x.s, x);
      if ((x.s === 'teToca' || x.s === 'llega') && sonidosPrendidos()) setTimeout(() => tiembla(x.s === 'llega' ? [60, 60, 60] : 70), (x.cuando ?? 0) * 1000);
    }
    if (estado.sala.estado === 'jugando' && (antes.current?.sala.estado !== 'jugando' || antes.current.sala.tipo !== estado.sala.tipo)) anotarUltimo(estado.sala.tipo);
    recordarLista(estado);
    antes.current = estado;
  }, [estado]);
  // La pantalla en que se va a jugar se baja desde que esperan, y la del final desde que juegan.
  const tipo = estado?.sala.tipo, fase = estado?.sala.estado;
  // A quien no conoce el juego se le explica: al entrar a esperar, o apenas se abre el telón. Quien creó la sala está pasando el código: a esa persona le sale al empezar (Espera).
  const [, acabo] = useState(0), [guia, setGuia] = useState<Tipo | null>(null);
  const falta = !!tipo && !vioGuia(tipo) && (fase === 'jugando' || (fase === 'espera' && !estado!.sala.soyCreador));
  useEffect(() => { if (!falta) setGuia(null); else if (!telon) setGuia(tipo!); }, [falta, tipo, telon]);
  useEffect(() => {
    if (!tipo) return;
    if (fase !== 'terminada') pantallaDe(tipo).trae();
    if (fase === 'jugando') Final.trae();
    if (fase === 'espera' && !vioGuia(tipo)) Guia.trae();
  }, [tipo, fase]);
  const jugadores = estado?.jugadores, miId = estado?.yo.id, colorNuevo = useLlevarColor(estado);
  const gente = useMemo(() => comoSeVen((jugadores ?? []).map(q => (colorNuevo !== null && q.id === miId ? { ...q, color: colorNuevo } : q))), [jugadores, miId, colorNuevo]);
  useEffect(() => {
    void renovarAvisos();
    const ver = () => void quitarVistos(codigo);
    ver();
    document.addEventListener('visibilitychange', ver);
    return () => document.removeEventListener('visibilitychange', ver);
  }, [codigo]);
  return (
    <Explicando value={falta}><GenteDeSala value={gente}>
      {guia && <Guia key={`guia ${guia}`} tipo={guia} alTerminar={() => acabo(n => n + 1)} />}
      {estado && <Flotan estado={estado} ahora={conexion.ahora} />}
      {!conectado && <div className="sin-conexion" role="status">{T.sinConexion}</div>}
      {telon && <Cortina key={telon.num} tipo={telon.tipo} alAbrir={() => setTelon(t => t && { ...t, tapa: false })} alTerminar={() => setTelon(null)} />}
      {!estado ? <Cargando />
        : telon?.tapa ? null
        : estado.sala.estado === 'espera' ? <Espera estado={estado} conexion={conexion} alSalir={alSalir} />
        : estado.sala.estado === 'jugando' && estado.sala.tipo === 'verdad' ? <Turnos estado={estado} conexion={conexion} alSalir={alSalir} />
        : estado.sala.estado === 'jugando' && estado.ronda ? <Rondas estado={estado} ronda={estado.ronda} conexion={conexion} alSalir={alSalir} />
        : estado.sala.estado === 'jugando' && estado.ultima ? <Ultima estado={estado} ultima={estado.ultima} conexion={conexion} alSalir={alSalir} />
        : estado.sala.estado === 'jugando' && estado.mesa ? <Baraja key={estado.mesa.juego} estado={estado} mesa={estado.mesa} conexion={conexion} alSalir={alSalir} />
        : estado.sala.estado === 'jugando' ? <Mesa estado={estado} conexion={conexion} alSalir={alSalir} />
        : <Final estado={estado} conexion={conexion} alSalir={alSalir} entrarA={entrarA} />}
    </GenteDeSala></Explicando>
  );
}
