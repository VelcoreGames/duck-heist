import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { quitarVistos, renovarAvisos } from './avisos';
import { BASE } from './casa';
import { alDiaConCuenta, faltaCuenta } from './google';
import { avisosSiempre } from './instalar';
import { codigoDe, haySesion, llamar } from './nube';
import type { Estado, ResumenSala, Tipo } from './tipos';
import { ERRORES, MODOS, T, mensajeError } from './textos';
import { sonidosPrendidos, suena } from './sonidos';
import { sonidosDe } from './sonidosDe';
import { normalizarCodigo, normalizarPase } from './utiles';
import { quieto } from './efectos';
import { Cortina } from './piezas/Cortina';
import { tiembla } from './reloj';
import { useSala } from './useSala';
import { Entrada } from './pantallas/Entrada';
import { Crear } from './pantallas/Crear';
import { Espera } from './pantallas/Espera';
import { Mesa } from './pantallas/Mesa';
import { Turnos } from './pantallas/Turnos';
import { Rondas } from './pantallas/Rondas';
import { Ultima } from './pantallas/Ultima';
import { Baraja } from './pantallas/Baraja';
import { Final } from './pantallas/Final';
import { OirSonidos } from './pantallas/OirSonidos';

type Ruta = { vista: 'inicio'; codigo: string } | { vista: 'crear'; tipo: Tipo | null } | { vista: 'sala'; codigo: string; id: string } | { vista: 'solo'; juego: string | null };

// Jugar solo se baja aparte: quien solo viene a una sala no lo carga.
const Solo = lazy(() => import('./solo/Solo'));

const direccion = (r: Ruta) => (r.vista === 'solo' ? `${BASE}?solo${r.juego ? `=${r.juego}` : ''}` : r.vista === 'crear' ? `${BASE}?crear${r.tipo ? `=${r.tipo}` : ''}` : r.vista === 'sala' || r.codigo ? `${BASE}?sala=${r.codigo}` : BASE);
const leer = (): Ruta => {
  const q = new URLSearchParams(location.search);
  if (q.has('solo')) return { vista: 'solo', juego: q.get('solo') || null };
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

  const cargarSalas = useCallback(async () => {
    if (!haySesion()) { setSalas([]); return []; }
    try {
      const { salas: s } = await llamar<{ salas: ResumenSala[] }>('mis_salas', {}, { crear: false });
      setSalas(s); return s;
    } catch (e) {
      setSalas(x => x ?? []);
      if (codigoDe(e) === 'sin_internet') setAviso(ERRORES.sin_internet);
      return [];
    }
  }, []);

  /** Abre la ruta actual: si el código es de una de mis salas, entra directo. Si mientras tanto la persona ya se movió, la deja donde está. */
  const abrir = useCallback(async (r: Ruta) => {
    const este = ++paso.current;
    if (r.vista === 'crear' || r.vista === 'solo') { setRuta(r); setSalas(x => x ?? []); return; }
    const s = (await cargarSalas()).find(x => r.vista === 'inicio' && x.codigo === r.codigo);
    if (este !== paso.current) return;
    setRuta(s ? { vista: 'sala', codigo: s.codigo, id: s.id } : r);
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

  const entrarA = useCallback((id: string, codigo: string) => { setAviso(''); ir({ vista: 'sala', codigo, id }); }, [ir]);
  const inicio = useCallback((mensaje = '') => { setAviso(mensaje); ir({ vista: 'inicio', codigo: '' }, true); void cargarSalas(); }, [ir, cargarSalas]);

  if (OIR) return <OirSonidos />;
  // No necesita internet ni sesión: abre aunque lo demás siga cargando.
  if (ruta.vista === 'solo') return <RedSolo><Suspense fallback={<Cargando />}><Solo juego={ruta.juego} escoge={(juego, reemplaza) => ir({ vista: 'solo', juego }, reemplaza)} alVolver={() => inicio()} /></Suspense></RedSolo>;
  if (volviendo) return <Cargando t={T.entrando} />;
  if (trayendo) return <Cargando t={T.trayendo} />;
  if (ruta.vista === 'sala') return <SalaAbierta key={ruta.id} id={ruta.id} codigo={ruta.codigo} alSalir={inicio} entrarA={entrarA} />;
  if (ruta.vista === 'crear') return <Crear tipo={ruta.tipo} escoger={tipo => ir({ vista: 'crear', tipo })} alCrear={entrarA} alVolver={() => (ruta.tipo ? ir({ vista: 'crear', tipo: null }, true) : inicio())} />;
  if (salas === null && ruta.codigo) return <Cargando />;
  return <Entrada key={ruta.codigo} codigoInicial={ruta.codigo} salas={salas} aviso={aviso} entrarA={entrarA} crear={() => { setAviso(''); ir({ vista: 'crear', tipo: null }); }} solo={juego => { setAviso(''); ir({ vista: 'solo', juego }); }} otroCodigo={() => inicio()} alBorrar={() => inicio()} />;
}

/** Si Jugar solo no se pudo bajar (sin internet la primera vez), se dice y se puede reintentar. */
class RedSolo extends Component<{ children: ReactNode }, { mal: boolean }> {
  state = { mal: false };
  static getDerivedStateFromError() { return { mal: true }; }
  render() { return this.state.mal ? <main className="pantalla centro"><div className="columna centrado"><p role="alert">{ERRORES.sin_internet}</p><button type="button" className="boton amarillo" onClick={() => location.reload()}>{T.reintentar}</button></div></main> : this.props.children; }
}

const Cargando = ({ t = T.cargando }) => <main className="pantalla centro"><p role="status">{t}</p></main>;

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
    antes.current = estado;
  }, [estado]);
  useEffect(() => {
    void renovarAvisos();
    const ver = () => void quitarVistos(codigo);
    ver();
    document.addEventListener('visibilitychange', ver);
    return () => document.removeEventListener('visibilitychange', ver);
  }, [codigo]);
  return (
    <>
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
    </>
  );
}
