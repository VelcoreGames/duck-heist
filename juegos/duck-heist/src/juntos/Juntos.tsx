// Jugar con amigos. Se llega con ?juntos en la dirección, desde el inicio o con el enlace que manda quien abrió la sala.
import { useEffect, useRef, useState } from 'react';
import { avisos } from '../amigos/acompana';
import { miAspecto } from '../banda/banda';
import { amigos, limpiaUsuario, useAmigos } from '../amigos/amigos';
import { ListaParaInvitar } from '../amigos/Piezas';
import AccountFrame from '../cloud/AccountFrame';
import { getCachedSession } from '../cloud/cloudClient';
import { initAudio, playUiBack, playUiSelect, setMusic } from '../game/audio';
import { CANVAS_HEIGHT, CANVAS_WIDTH, cycleWeapon, GameState, handleActiveItem, handleDash, recycleNearestEndlessFloorItem, selectEventOption, updateEngine, type GameEngine } from '../game/engine';
import { GamepadInput, type PadAction } from '../game/gamepad';
import { renderWorld } from '../game/render';
import { TouchInput, touchState } from '../game/touchInput';
import { crearAcciones, manda as mandaEnlace, type Acciones } from '../menus/acciones';
import { pantallaDe } from '../menus/estado';
import { Mando } from '../menus/mando';
import Menus, { acomodo, ventana } from '../menus/Menus';
import { aMundo, crearCamara, encuadra, medir, origen, seVe, tamanoLienzo, type Camara } from '../partida/camara';
import { dibujaEncima } from '../partida/encima';
import Hud, { type Reloj, type Toca } from '../partida/Hud';
import Presentaciones from '../partida/Presentaciones';
import { presentando, saltar, sigue, tapaTodo } from '../partida/presenta';
import { escucharAtras, vePor } from '../movil/atras';
import { enApp } from '../movil/instalar';
import Girar from '../TouchControls';
import { Cable, type Papel, type RedMala } from './cable';
import { limpiaCodigo, nuevoCodigo } from './codigo';
import { Encima, Equipo, ubica } from './Encima';
import { leeNombre } from './guardado';
import { motorJuntos, PartidaJuntos, type Estado } from './partida';
import { Final, Sala as SalaDeEspera } from './Sala';
import './juntos.css';

const CLAVE = 'dh_juntos', YO = 'dh_juntos_yo', url = new URLSearchParams(location.search);
interface Sala { codigo: string; papel: Papel }
const recuerda = (s: Sala | null) => { try { if (s) sessionStorage.setItem(CLAVE, JSON.stringify(s)); else sessionStorage.removeItem(CLAVE); } catch { /* opcional */ } };
/** Si recargas a media partida, regresas a tu misma sala y en tu mismo lugar. */
function laDeAntes(): Sala | null { try { const s = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as Sala | null; return s && limpiaCodigo(s.codigo) === s.codigo && (s.papel === 'abre' || s.papel === 'entra') ? s : null; } catch { return null; } }
/** Quién eres para los demás aparatos. Dura lo que dura la pestaña. */
function quienSoy(): string { let id = ''; try { id = sessionStorage.getItem(YO) ?? ''; if (!id) sessionStorage.setItem(YO, id = Math.random().toString(36).slice(2, 12)); } catch { id ||= Math.random().toString(36).slice(2, 12); } return id; }
const DE_PRUEBA = ['retraso', 'varia', 'pierde', 'via'].filter(k => url.has(k)).map(k => `&${k}=${encodeURIComponent(url.get(k)!)}`).join('');
const enDireccion = (codigo: string) => history.replaceState(history.state, '', `${location.pathname}?juntos${codigo ? `=${codigo}` : ''}${DE_PRUEBA}`);
const redMala = (): RedMala => ({ retraso: Number(url.get('retraso')) || 0, varia: Number(url.get('varia')) || 0, pierde: (Number(url.get('pierde')) || 0) / 100, soloServidor: url.get('via') === 'servidor' });
const enlaceDe = (codigo: string) => `${location.origin}/duck-heist?juntos=${codigo}`;

/** Desde Con amigos se llega ya decidido: `&abre` abre la sala, `&ya` entra a la del código e `&invita=` le avisa a alguien. */
const INVITADO = limpiaCodigo(url.get('juntos') ?? ''), DIRECTO: Sala | null = url.has('abre') ? { codigo: nuevoCodigo(), papel: 'abre' } : url.has('ya') && INVITADO ? { codigo: INVITADO, papel: 'entra' } : null;
let porInvitar = url.has('abre') ? limpiaUsuario(url.get('invita')) : '';
if (DIRECTO) { recuerda(DIRECTO); enDireccion(DIRECTO.codigo); }

export default function Juntos({ movil }: { movil: boolean }) {
  const [sala, setSala] = useState<Sala | null>(DIRECTO), [aviso, setAviso] = useState(''), [seVa, setSeVa] = useState(false);
  // Si no te dejaron entrar, aquí se te dice por qué. Si te vas por tu gusto, regresas a Con amigos; el cuarto de segundo es para despedirse de los demás.
  const sal = (porque = '') => {
    recuerda(null); enDireccion(''); setMusic('off'); if (porque) { setAviso(porque); setSala(null); return; }
    setSeVa(true); window.setTimeout(() => vePor(`${location.pathname}?amigos`, true), 260);
  };
  if (seVa) return null;
  if (sala) return <EnSala key={sala.codigo + sala.papel} sala={sala} movil={movil} sal={sal} />;
  return <Entrada aviso={aviso} entra={s => { initAudio(); recuerda(s); enDireccion(s.codigo); setSala(s); }} />;
}

function Entrada({ aviso, entra }: { aviso: string; entra: (s: Sala) => void }) {
  const antes = laDeAntes(), invitado = INVITADO, [escrito, setEscrito] = useState(''), [mal, setMal] = useState(url.get('juntos') && !invitado && !aviso ? 'El código de ese enlace no existe. Pídele a tu amigo que te lo mande otra vez.' : '');
  const conEse = (t: string) => { const codigo = limpiaCodigo(t); if (codigo) entra({ codigo, papel: 'entra' }); else setMal('El código tiene 5 letras y números. Revísalo con tu amigo.'); };
  const dice = mal || aviso, abre = () => entra({ codigo: nuevoCodigo(), papel: 'abre' });
  return <AccountFrame title="Jugar con amigos" subtitle="De dos a cuatro en el mismo atraco, cada quien en su pantalla. Alguien abre la sala y los demás entran con el código.">
    {antes ? <button type="button" className="vg-account-primary" onClick={() => entra(antes)}>Volver a la sala {antes.codigo}</button>
      : invitado && !aviso ? <button type="button" className="vg-account-primary" onClick={() => conEse(invitado)}>Entrar con tus amigos</button>
        : <button type="button" className="vg-account-primary" onClick={abre}>Abrir una sala</button>}
    {(antes || invitado && !aviso) && <button type="button" className="vg-account-secondary" onClick={abre}>Abrir una sala nueva</button>}
    <div className="vg-guest-divider">o entra con un código</div>
    <form className="vg-account-form jt-codigo" onSubmit={ev => { ev.preventDefault(); conEse(escrito); }}>
      <input value={escrito} onChange={ev => { setMal(''); setEscrito(ev.target.value.toUpperCase().slice(0, 9)); }} aria-label="Código de la sala" placeholder="Código" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      <button type="submit" className="vg-account-secondary">Entrar</button>
    </form>
    {dice && <p className="vg-account-message" role="status">{dice}</p>}
    <button type="button" className="vg-account-link" onClick={() => vePor(`${location.pathname}?amigos`, true)}>Volver a Con amigos</button>
  </AccountFrame>;
}

/** El motor visto desde los menús: su estado es aparte, para que abrir el mapa o los ajustes no detenga el atraco. */
function deMenus(e: GameEngine): GameEngine {
  const v = Object.create(e) as GameEngine; v.state = GameState.MENU; v.swap = null; v.activeSwap = null; v.keys = {}; v.mouseDown = false;
  for (const k of ['lastInput', 'settings', 'bindings'] as const) Object.defineProperty(v, k, { get: () => e[k], set: x => { (e as unknown as Record<string, unknown>)[k] = x; } }); return v;
}
interface Juego { e: GameEngine; v: GameEngine; a: Acciones; mando: Mando; aReal: Acciones; mandoReal: Mando; cam: Camara; reloj: Reloj; toca: Toca; p: PartidaJuntos; cierra(): void }

function EnSala({ sala, movil, sal }: { sala: Sala; movil: boolean; sal: (porque?: string) => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null), caja = useRef<HTMLDivElement>(null), marcas = useRef(new Map<number, HTMLDivElement>());
  const [juego, setJuego] = useState<Juego | null>(null), [tarda, setTarda] = useState(false), [s, setS] = useState<Estado | null>(null), [, otra] = useState(0);
  const vivo = useRef({ sal }); vivo.current = { sal };

  useEffect(() => {
    const wc = lienzo.current!, wrap = caja.current!, engine = motorJuntos(wc, wc.getContext('2d', { alpha: false })!), v = deMenus(engine), cam = crearCamara(), reloj: Reloj = new Set();
    let p: PartidaJuntos | null = null; const abre = sala.papel === 'abre';
    const cable = new Cable(sala.codigo, sala.papel, quienSoy(), {
      entra: (id, n) => p!.entra(id, n), seFue: id => p!.seFue(id),
      // Con la ventana escondida el navegador deja de dibujar: a quien abrió lo mueve lo que le va llegando.
      llega: (id, q) => { p!.llega(id, q); if (document.hidden && abre) { avanza(performance.now()); p!.manda(); } },
      noEntra: porque => vivo.current.sal(porque === 'llena' ? 'Esa sala ya está completa: caben cuatro.' : 'Tu amigo tiene otra versión del juego. Recarguen la página los dos y prueben otra vez.'),
    }, redMala());
    p = new PartidaJuntos(engine, cable, leeNombre(), limpiaUsuario(getCachedSession()?.username)); const partida = p; engine.touchMode = movil;
    if (import.meta.env.DEV || url.has('retraso')) (window as Window & { juntos?: unknown }).juntos = { partida, engine, cable, cam, v };

    const mide = () => { const { w, h } = ventana(); if (cam.ancho === w && cam.alto === h && wc.width > 1) return; medir(cam, w, h, movil); const t = tamanoLienzo(cam); wc.width = t.w; wc.height = t.h; engine.scale = Math.min(w / CANVAS_WIDTH, h / CANVAS_HEIGHT); };
    mide(); window.addEventListener('resize', mide); window.addEventListener('orientationchange', mide); window.visualViewport?.addEventListener('resize', mide);

    const refrescar = () => otra(n => n + 1), completar = () => completa(() => acciones.avisar('No se pudo poner pantalla completa.', 3200, 'no'));
    let saliendo = false; const deja = () => { saliendo = true; amigos.cerrar(sala.codigo); partida.sal(); cable.cierra(); vivo.current.sal(); };
    const acciones: Acciones = crearAcciones(v, { refrescar, movil, pantallaCompleta: completar, deja }), mando = new Mando(v, acciones, refrescar), aReal = crearAcciones(engine, { refrescar, pantallaCompleta: completar }), mandoReal = new Mando(engine, aReal, refrescar);
    engine.onStateChange = refrescar;

    // Lo que aprietas se apunta aparte: tirado en el piso o con un menú abierto, el motor no recibe nada.
    const teclas: Record<string, boolean> = {}; let clic = false, raton: { x: number; y: number } | null = null;
    const enMenu = () => partida.fase !== 'juega' || v.state !== GameState.PLAYING, puede = () => partida.corre && engine.player.hp > 0 && !enMenu() && !engine.swap && !engine.activeSwap;
    const escoge = (i: number) => { const q = engine.player; if (q.weapons[i] && q.activeWeapon !== i) { q.activeWeapon = i; q.switchAnim = 12; q.fireCooldown = Math.max(q.fireCooldown, 6); playUiSelect(); } };
    const recicla = () => { if (engine.gameMode === 'endless') recycleNearestEndlessFloorItem(engine); }, enCajas = () => engine.state === GameState.ENDLESS_REWARD && !engine.swap && !enMenu();
    const hace = (a: PadAction) => {
      if (enMenu()) { if (!movil) mando.control(a); return; } if (engine.swap || engine.activeSwap) { if (!movil) mandoReal.control(a); return; }
      if (enCajas() && a !== 'pause') { if (!movil && a !== 'back') mandoReal.control(a); return; }
      if (presentando(engine)) { if (a === 'confirm' || a === 'interact' || a === 'pause' || a === 'active') saltar(engine); return; }
      if (a === 'pause') { suelta(); playUiBack(); v.pauseIndex = 0; acciones.irA(GameState.PAUSED); return; } if (a === 'map') { suelta(); acciones.mapa(); refrescar(); return; }
      if (!puede() || engine.state !== GameState.PLAYING) return;
      if (a === 'dash') handleDash(engine); else if (a === 'active') handleActiveItem(engine); else if (a === 'recycle') recicla(); else if (a === 'interact' || a === 'confirm') teclas[engine.bindings.interact] = true;
      else if (a === 'nextWeapon' || a === 'previousWeapon') { if (movil || !selectEventOption(engine, a === 'nextWeapon' ? 1 : 0)) cycleWeapon(engine, a === 'nextWeapon' ? 1 : -1); }
    };
    const baja = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return; const k = ev.key.toLowerCase(), b = engine.bindings; initAudio(); engine.lastInput = 'keyboard'; const escribe = mando.escribiendo();
      if (k === 'f' && !ev.repeat && !escribe && !v.controlCapture) { ev.preventDefault(); return completar(); }
      // Con las cajas abiertas, Esc abre tu pausa: abandonar solo este motor dejaría a los demás esperando.
      if (enCajas() && (k === 'escape' || k === b.pause)) { ev.preventDefault(); if (!ev.repeat) hace('pause'); return; }
      if (mando.tecla(ev) || partida.fase === 'juega' && v.state === GameState.PLAYING && mandoReal.tecla(ev)) return refrescar();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab', 'enter'].includes(k) && partida.fase === 'juega') ev.preventDefault(); if (ev.repeat || partida.fase !== 'juega') return;
      if (presentando(engine) && (k === 'enter' || k === ' ')) { saltar(engine); return; }
      if (k === 'escape' || k === b.pause) return hace('pause'); if (k === b.map) return hace('map');
      teclas[k] = k !== 'r'; if (!puede() || engine.state !== GameState.PLAYING) return;
      if (k === b.dash) handleDash(engine); else if (k === b.active) handleActiveItem(engine); else if (k === b.recycle) recicla(); else if (k === b.weapon1) { if (!selectEventOption(engine, 0)) escoge(0); } else if (k === b.weapon2) { if (!selectEventOption(engine, 1)) escoge(1); }
    };
    const sube = (ev: KeyboardEvent) => { const k = ev.key.toLowerCase(); teclas[k] = false; if (k === ' ' && (pantallaDe(v) || pantallaDe(engine)) && !mando.escribiendo()) ev.preventDefault(); };
    const suelta = () => { for (const k of Object.keys(teclas)) teclas[k] = false; clic = false; };
    const mueve = (ev: MouseEvent) => { if (movil) return; const r = wrap.getBoundingClientRect(); raton = { x: ev.clientX - r.left, y: ev.clientY - r.top }; if (!enMenu() && Math.abs(ev.movementX) + Math.abs(ev.movementY) > 1) engine.lastInput = 'keyboard'; };
    const aprieta = (ev: MouseEvent) => {
      initAudio(); if (ev.button === 2) { ev.preventDefault(); if (!movil) { engine.lastInput = 'keyboard'; hace('dash'); } return; } if (ev.button !== 0) return;
      if (presentando(engine) && !enMenu()) { saltar(engine); return; } if (movil) return; engine.lastInput = 'keyboard'; mueve(ev); clic = true;
    };
    const levanta = (ev: MouseEvent) => { if (ev.button === 0) clic = false; };
    const rueda = (ev: WheelEvent) => { ev.preventDefault(); if (Math.abs(ev.deltaY) > 1 && puede()) cycleWeapon(engine, ev.deltaY > 0 ? 1 : -1); };
    const menu = (ev: Event) => ev.preventDefault();
    window.addEventListener('keydown', baja); window.addEventListener('keyup', sube); window.addEventListener('blur', suelta); window.addEventListener('mousemove', mueve); window.addEventListener('mouseup', levanta);
    wrap.addEventListener('mousedown', aprieta); wrap.addEventListener('wheel', rueda, { passive: false }); wrap.addEventListener('contextmenu', menu);

    // Atrás en la app del celular: cierra el menú o abre la pausa, y en la sala de espera sale avisando. Sin esto te sacaría a media partida.
    const atras = movil && enApp ? escucharAtras(() => false, () => {
      if (acciones.vista.encima) mando.volver(); else if (partida.fase !== 'juega') deja(); else if (pantallaDe(v)) mando.volver(); else if (engine.swap || engine.activeSwap) mandoReal.volver(); else hace('pause'); refrescar();
    }) : null;

    const mandoPad = new GamepadInput(), dedos = new TouchInput(), poco = matchMedia('(prefers-reduced-motion: reduce)');
    const PASO = 1000 / 60; let id = 0, antes = performance.now(), junta = 0, z = 0, dicho = '', vista = '', /** Quien abrió y recargó ya viene jugando: se empieza sin fase para que el primer cuadro quite el menú. */ fase: PartidaJuntos['fase'] | '' = '', brillo = -1, contraste = false;
    /** Mueve el atraco lo que haya pasado desde la última vez. Regresa cuántos pasos dio. */
    const avanza = (ts: number) => {
      const d = Math.max(0, ts - antes), escondido = document.hidden; antes = ts; if (d > 250 && !escondido) junta = 0; else junta = Math.min(junta + d, PASO * (escondido ? 8 : 5)); partida.cuadro();
      if (fase !== partida.fase) { fase = partida.fase; v.state = fase === 'juega' ? GameState.PLAYING : GameState.MENU; suelta(); refrescar(); }
      const libre = puede(); let pasos = 0;
      while (junta >= PASO && pasos < 8) {
        // El motor estrena sus teclas al cambiar de sala: aquí se le vuelven a dar las que siguen apretadas.
        engine.keys = libre ? teclas : {}; engine.mouseDown = libre && clic; if (!libre) { engine.pad.moveX = engine.pad.moveY = engine.pad.aimX = engine.pad.aimY = 0; engine.pad.shoot = engine.pad.usa = false; }
        if (partida.corre) { partida.antes(); updateEngine(engine); sigue(engine); partida.paso(); } else engine.frame++; if (partida.fase !== 'juega') v.frame = engine.frame; junta -= PASO; pasos++;
      }
      return pasos;
    };
    const cuadro = (ts: number) => {
      id = requestAnimationFrame(cuadro); atras?.revisa();
      if (movil) dedos.poll(engine, hace, (x, y) => seVe(cam, x, y)); else if (document.hasFocus()) mandoPad.poll(engine, hace, ts);
      if (raton) { const q = aMundo(cam, raton.x, raton.y); engine.mouseX = q.x; engine.mouseY = q.y; }
      const pasos = avanza(ts); partida.manda();
      const e = partida.estado(), clave = JSON.stringify({ ...e, ayudo: e.ayudo > 0, meAyudan: e.meAyudan > 0, ms: Math.round(e.ms / 10) }); if (clave !== dicho) { dicho = clave; setS(e); }
      const ve = `${pantallaDe(v)}|${pantallaDe(engine)}|${engine.state}|${engine.lastInput}`; if (ve !== vista) { vista = ve; refrescar(); }
      if (brillo !== engine.settings.brightness || contraste !== engine.settings.highContrast) { brillo = engine.settings.brightness; contraste = engine.settings.highContrast; wc.style.filter = brillo === 1 && !contraste ? 'none' : `brightness(${brillo}) contrast(${contraste ? 1.08 : 1})`; }
      if (partida.fase === 'sala' || tapaTodo(engine) && partida.fase === 'juega') { cam.lista = false; reloj.forEach(f => f()); return; }
      const quieto = engine.settings.reduceMotion || poco.matches; encuadra(cam, engine, quieto, Math.max(1, pasos));
      const o = origen(cam), ancho = Math.min(wc.width, Math.ceil(cam.vw * 2) + 2), alto = Math.min(wc.height, Math.ceil(cam.vh * 2) + 2), c = engine.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.beginPath(); c.rect(0, 0, ancho, alto); c.clip(); c.setTransform(2, 0, 0, 2, -o.x * 2, -o.y * 2); c.imageSmoothingEnabled = false;
      renderWorld(engine, { x: o.x, y: o.y, w: ancho / 2, h: alto / 2 }); dibujaEncima(engine, cam, quieto, !enMenu() && engine.player.hp > 0); c.restore();
      if (z !== cam.z) { z = cam.z; wc.style.width = `${wc.width / 2 * z}px`; wc.style.height = `${wc.height / 2 * z}px`; }
      wc.style.transform = `translate(${(o.x - cam.x) * cam.z}px,${(o.y - cam.y) * cam.z}px)`;
      reloj.forEach(f => f()); ubica(marcas.current, cam, partida);
    };
    id = requestAnimationFrame(cuadro);
    const pulso = window.setInterval(() => { if (document.hidden && abre) avanza(performance.now()); partida.manda(true); }, 500), alEsconder = () => { suelta(); antes = performance.now(); partida.guarda(); partida.manda(true); }; document.addEventListener('visibilitychange', alEsconder);
    const buscando = window.setTimeout(() => setTarda(true), 9000), alIrse = () => { partida.guarda(); cable.cierra(true); }; window.addEventListener('pagehide', alIrse);
    // Tus amigos: en la sala de espera se pregunta seguido, que ahí es donde se invita.
    const sinAmigos = getCachedSession()?.username ? amigos.prende(() => ({ haciendo: 'juntos', aspecto: miAspecto(engine), cada: partida.fase === 'juega' ? 20 : 5 }), avisos(acciones, () => partida.fase === 'juega' ? pantallaDe(v) : partida.fase)) : () => {};
    setJuego({ e: engine, v, a: acciones, mando, aReal, mandoReal, cam, reloj, p: partida, cierra: deja, toca: (que, n = 0) => { if (que === 'opcion') selectEventOption(engine, n); else if (que === 'pantalla') completar(); else hace(que); } });
    return () => {
      sinAmigos(); cancelAnimationFrame(id); clearInterval(pulso); clearTimeout(buscando); cable.cierra(); atras?.quita(); if (atras && !saliendo && (history.state as { dh?: number } | null)?.dh === 1) history.back(); dedos.reset(engine); mandoPad.reset(engine); touchState.pressed.clear(); setMusic('off');
      window.removeEventListener('resize', mide); window.removeEventListener('orientationchange', mide); window.visualViewport?.removeEventListener('resize', mide); document.removeEventListener('visibilitychange', alEsconder); window.removeEventListener('pagehide', alIrse);
      window.removeEventListener('keydown', baja); window.removeEventListener('keyup', sube); window.removeEventListener('blur', suelta); window.removeEventListener('mousemove', mueve); window.removeEventListener('mouseup', levanta);
      wrap.removeEventListener('mousedown', aprieta); wrap.removeEventListener('wheel', rueda); wrap.removeEventListener('contextmenu', menu);
    };
  }, [sala, movil]);

  const manda = () => mandaEnlace(enlaceDe(sala.codigo), `Entra a mi sala de Duck Heist. Código: ${sala.codigo}`, 'Enlace copiado. Mándaselo a tus amigos.', movil, juego!.a.avisar);
  // Quien abrió la sala desde el nombre de un amigo le avisa en cuanto ya se puede entrar.
  const { estado: listaEsta } = useAmigos(), abierta = !!s?.enCanal && s.mando;
  useEffect(() => { if (juego && abierta && listaEsta === 'lista' && porInvitar) { const u = porInvitar; porInvitar = ''; void juego.a.invitar(u, sala.codigo); } }, [juego, abierta, listaEsta, sala]);
  const lista = juego && s && s.unido, enJuego = s?.fase === 'juega', menu = juego ? pantallaDe(juego.v) : null, amplio = acomodo(ventana()).amplio, mira = enJuego && !menu && juego?.e.state === GameState.PLAYING && !juego.e.swap && !juego.e.activeSwap;
  // La sala se cerró sin haber empezado: no hay nada que ver aquí.
  useEffect(() => { if (s?.callado === 'cerrada' && s.fase === 'sala') vivo.current.sal('Tu amigo cerró la sala.'); }, [s?.callado, s?.fase]);
  return <div className={`duck-responsive-shell${movil ? ' duck-mobile' : ''} es-juntos relative w-screen h-screen overflow-hidden flex flex-col items-center justify-center select-none`}>
    <div ref={caja} className="duck-responsive-stage relative z-10" style={{ cursor: mira ? 'none' : 'default' }}><canvas ref={lienzo} className="duck-mundo" role="application" aria-label="Duck Heist, jugar con amigos" /></div>
    {lista && enJuego && <>
      {!menu && <Hud e={juego.e} cam={juego.cam} reloj={juego.reloj} toca={juego.toca} movil={movil} equipo={<Equipo s={s} amplio={amplio} />} />}
      <Presentaciones e={juego.e} cam={juego.cam} reloj={juego.reloj} movil={movil} salta={() => saltar(juego.e)} />
      <Encima s={s} estado={juego.e.state} tapado={!!menu || !!juego.e.swap || !!juego.e.activeSwap || juego.e.state === GameState.ENDLESS_REWARD} marcas={marcas} sal={juego.cierra} />
      {!menu && <Menus e={juego.e} a={juego.aReal} mando={juego.mandoReal} movil={movil} />}</>}
    {lista && <Menus e={juego.v} a={juego.a} mando={juego.mando} movil={movil} propia={s.fase === 'sala' ? { id: 'espera', va: <SalaDeEspera s={s} p={juego.p} manda={() => void manda()} sal={juego.cierra} />, encima: <ListaParaInvitar codigo={s.codigo} aqui={s.gente.map(g => g.usuario.toLowerCase())} manda={() => void manda()} /> } : s.fase === 'fin' ? { id: 'final', va: <Final s={s} p={juego.p} sal={juego.cierra} /> } : null} />}
    {movil && <Girar onFullscreen={() => completa()} />}
    {!lista && <div className="jt-antes"><AccountFrame title="Entrando" subtitle={`Buscando la sala ${sala.codigo}.`}>
      <div className="vg-account-loader" aria-hidden="true" />
      <p className="vg-account-note" role="status">{tarda ? 'Todavía no contesta. Revisa el código y que tu amigo tenga la sala abierta.' : 'Un momento.'}</p>
      <button type="button" className="vg-account-link" onClick={() => { juego?.cierra(); }}>Regresar</button>
    </AccountFrame></div>}
  </div>;
}

function completa(falla?: () => void) { try { const h = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); void h.then(() => { if (document.fullscreenElement) void (screen.orientation as ScreenOrientation & { lock?: (m: string) => Promise<void> }).lock?.('landscape').catch(() => {}); }).catch(() => falla?.()); } catch { falla?.(); } }
