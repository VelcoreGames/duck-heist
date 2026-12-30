// PRUEBA de jugar juntos. Se llega con ?juntos en la dirección, en PC y en el celular; sin eso, el juego es el de siempre.
import { useEffect, useRef, useState } from 'react';
import AccountFrame from '../cloud/AccountFrame';
import { initAudio, playUiBack, playUiSelect, setMusic } from '../game/audio';
import { CANVAS_HEIGHT, CANVAS_WIDTH, cycleWeapon, handleActiveItem, handleDash, updateEngine, type GameEngine } from '../game/engine';
import { GamepadInput, type PadAction } from '../game/gamepad';
import { renderWorld } from '../game/render';
import { TouchInput, touchState } from '../game/touchInput';
import { ventana } from '../menus/Menus';
import { aMundo, aPantalla, crearCamara, encuadra, medir, origen, seVe, tamanoLienzo, type Camara } from '../partida/camara';
import { botones, dibujaEncima } from '../partida/encima';
import Hud, { type Reloj, type Toca } from '../partida/Hud';
import Girar from '../TouchControls';
import { Cable, limpiaCodigo, nuevoCodigo, type Papel, type RedMala } from './cable';
import { motorJuntos, PartidaJuntos, type Estado } from './partida';
import './juntos.css';

const CLAVE = 'dh_juntos', url = new URLSearchParams(location.search);
interface Sala { codigo: string; papel: Papel }
const recuerda = (s: Sala | null) => { try { if (s) sessionStorage.setItem(CLAVE, JSON.stringify(s)); else sessionStorage.removeItem(CLAVE); } catch { /* opcional */ } };
/** Si recargas a media partida, regresas a tu misma sala y en tu mismo lugar. */
function laDeAntes(): Sala | null { try { const s = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as Sala | null; return s && limpiaCodigo(s.codigo) === s.codigo && (s.papel === 'abre' || s.papel === 'entra') ? s : null; } catch { return null; } }
const DE_PRUEBA = ['retraso', 'varia', 'pierde', 'via'].filter(k => url.has(k)).map(k => `&${k}=${encodeURIComponent(url.get(k)!)}`).join('');
const enDireccion = (codigo: string) => history.replaceState(history.state, '', `${location.pathname}?juntos${codigo ? `=${codigo}` : ''}${DE_PRUEBA}`);
const redMala = (): RedMala => ({ retraso: Number(url.get('retraso')) || 0, varia: Number(url.get('varia')) || 0, pierde: (Number(url.get('pierde')) || 0) / 100, soloServidor: url.get('via') === 'servidor' });
const enlaceDe = (codigo: string) => `${location.origin}/duck-heist?juntos=${codigo}`;

export default function Juntos({ movil }: { movil: boolean }) {
  const [sala, setSala] = useState<Sala | null>(null), [aviso, setAviso] = useState('');
  const sal = (porque = '') => { recuerda(null); enDireccion(''); setAviso(porque); setSala(null); setMusic('off'); };
  if (sala) return <EnSala key={sala.codigo + sala.papel} sala={sala} movil={movil} sal={sal} />;
  return <Entrada aviso={aviso} entra={s => { initAudio(); recuerda(s); enDireccion(s.codigo); setSala(s); }} />;
}

function Entrada({ aviso, entra }: { aviso: string; entra: (s: Sala) => void }) {
  const antes = laDeAntes(), invitado = limpiaCodigo(url.get('juntos') ?? ''), [escrito, setEscrito] = useState(''), [mal, setMal] = useState('');
  const conEse = (t: string) => { const codigo = limpiaCodigo(t); if (codigo) entra({ codigo, papel: 'entra' }); else setMal('El código tiene 5 letras y números. Revísalo con tu amigo.'); };
  const dice = mal || aviso;
  return <AccountFrame title="Jugar juntos" subtitle="Es una prueba: dos pollitos en una sala, contra rondas de guardias. Uno abre la sala y el otro entra con el código, en PC o en celular.">
    {antes ? <button type="button" className="vg-account-primary" onClick={() => entra(antes)}>Volver a la sala {antes.codigo}</button>
      : invitado && !aviso ? <button type="button" className="vg-account-primary" onClick={() => conEse(invitado)}>Entrar con tu amigo</button>
        : <button type="button" className="vg-account-primary" onClick={() => entra({ codigo: nuevoCodigo(), papel: 'abre' })}>Abrir una sala</button>}
    {(antes || invitado && !aviso) && <button type="button" className="vg-account-secondary" onClick={() => entra({ codigo: nuevoCodigo(), papel: 'abre' })}>Abrir una sala nueva</button>}
    <div className="vg-guest-divider">o entra con un código</div>
    <form className="vg-account-form jt-codigo" onSubmit={ev => { ev.preventDefault(); conEse(escrito); }}>
      <input value={escrito} onChange={ev => { setMal(''); setEscrito(ev.target.value.toUpperCase().slice(0, 9)); }} aria-label="Código de la sala" placeholder="Código" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      <button type="submit" className="vg-account-secondary">Entrar</button>
    </form>
    {dice && <p className="vg-account-message" role="status">{dice}</p>}
  </AccountFrame>;
}

/** Con la sala abierta: primero se espera al otro y, en cuanto llega, empieza la partida en los dos. */
function EnSala({ sala, movil, sal }: { sala: Sala; movil: boolean; sal: (porque?: string) => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null), caja = useRef<HTMLDivElement>(null), marca = useRef<HTMLDivElement>(null);
  const [juego, setJuego] = useState<{ e: GameEngine; cam: Camara; reloj: Reloj; toca: Toca; p: PartidaJuntos; cierra: () => void } | null>(null);
  const [adentro, setAdentro] = useState(false), [tarda, setTarda] = useState(false), [e, setE] = useState<Estado | null>(null), [pausa, setPausa] = useState(false), [dice, setDice] = useState('');
  const vivo = useRef({ sal, pausa }); vivo.current = { sal, pausa };

  useEffect(() => {
    const wc = lienzo.current!, wrap = caja.current!, engine = motorJuntos(wc, wc.getContext('2d', { alpha: false })!), cam = crearCamara(), reloj: Reloj = new Set();
    let p: PartidaJuntos | null = null;
    const cable = new Cable(sala.codigo, sala.papel, {
      listo: s => { p!.listo(s); setAdentro(true); setPausa(false); }, llega: q => p!.llega(q),
      llena: () => vivo.current.sal('Esa sala ya tiene a sus dos jugadores.'), seFue: () => { p!.seFue = true; },
    }, redMala());
    p = new PartidaJuntos(engine, cable); const partida = p; engine.touchMode = movil;
    if (import.meta.env.DEV || url.has('retraso')) (window as Window & { juntos?: unknown }).juntos = { partida, engine, cable, cam };

    const mide = () => { const { w, h } = ventana(); if (cam.ancho === w && cam.alto === h && wc.width > 1) return; medir(cam, w, h, movil); const t = tamanoLienzo(cam); wc.width = t.w; wc.height = t.h; engine.scale = Math.min(w / CANVAS_WIDTH, h / CANVAS_HEIGHT); };
    mide(); window.addEventListener('resize', mide); window.addEventListener('orientationchange', mide); window.visualViewport?.addEventListener('resize', mide);

    // Lo que aprietas se apunta aparte: tirado en el piso, el motor no recibe nada.
    const teclas: Record<string, boolean> = {}; let clic = false, raton: { x: number; y: number } | null = null; const nada = {};
    const puede = () => partida.corre && engine.player.hp > 0;
    const escoge = (i: number) => { const q = engine.player; if (puede() && q.weapons[i] && q.activeWeapon !== i) { q.activeWeapon = i; q.switchAnim = 12; q.fireCooldown = Math.max(q.fireCooldown, 6); playUiSelect(); } };
    const hace = (a: PadAction) => {
      if (a === 'pause') { playUiBack(); setPausa(v => !v); } else if (!puede()) return;
      else if (a === 'dash') handleDash(engine); else if (a === 'active') handleActiveItem(engine); else if (a === 'nextWeapon') cycleWeapon(engine, 1); else if (a === 'previousWeapon') cycleWeapon(engine, -1);
    };
    const baja = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return; const k = ev.key.toLowerCase(), b = engine.bindings; initAudio(); engine.lastInput = 'keyboard';
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) ev.preventDefault(); if (ev.repeat) return;
      if (k === 'escape' || k === b.pause) return hace('pause'); if (k === 'f') return completa();
      engine.keys = puede() ? teclas : nada; teclas[k] = k !== 'r' && k !== b.interact;
      if (k === b.dash) hace('dash'); else if (k === b.active) hace('active'); else if (k === b.weapon1) escoge(0); else if (k === b.weapon2) escoge(1);
    };
    const sube = (ev: KeyboardEvent) => { teclas[ev.key.toLowerCase()] = false; };
    const suelta = () => { for (const k of Object.keys(teclas)) teclas[k] = false; clic = false; };
    const mueve = (ev: MouseEvent) => { if (movil) return; const r = wrap.getBoundingClientRect(); raton = { x: ev.clientX - r.left, y: ev.clientY - r.top }; if (Math.abs(ev.movementX) + Math.abs(ev.movementY) > 1) engine.lastInput = 'keyboard'; };
    const aprieta = (ev: MouseEvent) => { if (movil) return; initAudio(); engine.lastInput = 'keyboard'; if (ev.button === 2) { ev.preventDefault(); hace('dash'); } else if (ev.button === 0) { mueve(ev); clic = true; } };
    const levanta = (ev: MouseEvent) => { if (ev.button === 0) clic = false; };
    const rueda = (ev: WheelEvent) => { ev.preventDefault(); if (Math.abs(ev.deltaY) > 1) hace(ev.deltaY > 0 ? 'nextWeapon' : 'previousWeapon'); };
    const menu = (ev: Event) => ev.preventDefault();
    window.addEventListener('keydown', baja); window.addEventListener('keyup', sube); window.addEventListener('blur', suelta); window.addEventListener('mousemove', mueve); window.addEventListener('mouseup', levanta);
    wrap.addEventListener('mousedown', aprieta); wrap.addEventListener('wheel', rueda, { passive: false }); wrap.addEventListener('contextmenu', menu);

    const mando = new GamepadInput(), dedos = new TouchInput(), poco = matchMedia('(prefers-reduced-motion: reduce)');
    const PASO = 1000 / 60; let id = 0, antes = performance.now(), junta = 0, z = 0, dicho = '';
    const cuadro = (ts: number) => {
      id = requestAnimationFrame(cuadro); const d = ts - antes; antes = ts; if (d > 250) { junta = 0; } else junta += Math.max(0, d);
      partida.cuadro();
      if (movil) dedos.poll(engine, hace, (x, y) => seVe(cam, x, y)); else if (document.hasFocus()) mando.poll(engine, hace, ts);
      if (raton) { const q = aMundo(cam, raton.x, raton.y); engine.mouseX = q.x; engine.mouseY = q.y; }
      const libre = puede(); engine.keys = libre ? teclas : nada; engine.mouseDown = libre && clic; if (!libre) engine.pad = { ...engine.pad, moveX: 0, moveY: 0, aimX: 0, aimY: 0, shoot: false };
      let pasos = 0; while (junta >= PASO && pasos < 4) { if (partida.corre) { updateEngine(engine); partida.paso(); } junta -= PASO; pasos++; } if (junta > PASO * 2) junta = PASO * 2;
      partida.manda(); const s = partida.estado(), clave = JSON.stringify({ ...s, ayuda: s.ayuda > 0, meAyudan: s.meAyudan > 0, ms: Math.round(s.ms / 5) });
      if (clave !== dicho) { dicho = clave; setE(s); }
      const quieto = engine.settings.reduceMotion || poco.matches; encuadra(cam, engine, quieto, Math.max(1, pasos));
      const o = origen(cam), ancho = Math.min(wc.width, Math.ceil(cam.vw * 2) + 2), alto = Math.min(wc.height, Math.ceil(cam.vh * 2) + 2), c = engine.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.beginPath(); c.rect(0, 0, ancho, alto); c.clip(); c.setTransform(2, 0, 0, 2, -o.x * 2, -o.y * 2); c.imageSmoothingEnabled = false;
      renderWorld(engine, { x: o.x, y: o.y, w: ancho / 2, h: alto / 2 }); dibujaEncima(engine, cam, quieto); c.restore();
      if (z !== cam.z) { z = cam.z; wc.style.width = `${wc.width / 2 * z}px`; wc.style.height = `${wc.height / 2 * z}px`; }
      wc.style.transform = `translate(${(o.x - cam.x) * cam.z}px,${(o.y - cam.y) * cam.z}px)`;
      reloj.forEach(f => f()); if (movil) apartaFlechas(); if (marca.current) ubica(marca.current, cam, partida.dondeAmigo);
    };
    id = requestAnimationFrame(cuadro);
    // Con la ventana escondida el dibujo se detiene; esto sigue avisando que aquí estamos.
    const pulso = window.setInterval(() => partida.manda(true), 500), alEsconder = () => { suelta(); partida.manda(true); }; document.addEventListener('visibilitychange', alEsconder);
    const buscando = window.setTimeout(() => setTarda(true), 9000), alIrse = () => cable.cierra(); window.addEventListener('pagehide', alIrse);
    setJuego({ e: engine, cam, reloj, p: partida, cierra: () => cable.cierra(), toca: que => { if (que === 'pause') hace('pause'); else if (que === 'pantalla') completa(); } });
    return () => {
      cancelAnimationFrame(id); clearInterval(pulso); clearTimeout(buscando); cable.cierra(); dedos.reset(engine); mando.reset(engine); touchState.pressed.clear(); setMusic('off');
      window.removeEventListener('resize', mide); window.removeEventListener('orientationchange', mide); window.visualViewport?.removeEventListener('resize', mide); document.removeEventListener('visibilitychange', alEsconder); window.removeEventListener('pagehide', alIrse);
      window.removeEventListener('keydown', baja); window.removeEventListener('keyup', sube); window.removeEventListener('blur', suelta); window.removeEventListener('mousemove', mueve); window.removeEventListener('mouseup', levanta);
      wrap.removeEventListener('mousedown', aprieta); wrap.removeEventListener('wheel', rueda); wrap.removeEventListener('contextmenu', menu);
    };
  }, [sala, movil]);

  const manda = async () => {
    const enlace = enlaceDe(sala.codigo);
    try { if (movil && navigator.share) { await navigator.share({ title: 'Duck Heist', text: `Entra a mi sala de Duck Heist. Código: ${sala.codigo}`, url: enlace }); return; } await navigator.clipboard.writeText(enlace); setDice('Enlace copiado. Mándaselo a tu amigo.'); }
    catch (er) { if ((er as Error).name !== 'AbortError') setDice(enlace); }
  };
  return <div className={`duck-responsive-shell${movil ? ' duck-mobile' : ''} es-juntos relative w-screen h-screen overflow-hidden flex flex-col items-center justify-center select-none`}>
    <div ref={caja} className="duck-responsive-stage relative z-10" style={{ cursor: adentro && !pausa && e?.fase !== 'fin' ? 'none' : 'default' }}><canvas ref={lienzo} className="duck-mundo" role="application" aria-label="Duck Heist, jugar juntos" /></div>
    {adentro && juego && <><Hud e={juego.e} cam={juego.cam} reloj={juego.reloj} toca={juego.toca} movil={movil} />
      {e && <Encima e={e} movil={movil} marca={marca} pausa={pausa} sigue={() => setPausa(false)} sal={() => { juego.cierra(); sal(); }} otra={() => juego.p.otraVez()} />}</>}
    {movil && <Girar onFullscreen={completa} />}
    {!adentro && <div className="jt-antes"><AccountFrame title={sala.papel === 'abre' ? 'Tu sala' : 'Entrando'} subtitle={sala.papel === 'abre' ? 'Mándale el código o el enlace a tu amigo. La partida empieza sola en cuanto entre.' : `Buscando la sala ${sala.codigo}.`}>
      {sala.papel === 'abre' && <><p className="jt-clave" aria-label={`Código ${[...sala.codigo].join(' ')}`}>{sala.codigo}</p><button type="button" className="vg-account-primary" onClick={() => void manda()}>{movil ? 'Mandar enlace' : 'Copiar enlace'}</button>{dice && <p className="vg-account-message" role="status">{dice}</p>}</>}
      <div className="vg-account-loader" aria-hidden="true" />
      <p className="vg-account-note" role="status">{sala.papel === 'abre' ? 'Esperando a tu amigo.' : tarda ? 'Todavía no contesta. Revisa el código y que tu amigo tenga la sala abierta.' : 'Un momento.'}</p>
      <button type="button" className="vg-account-link" onClick={() => { juego?.cierra(); sal(); }}>{sala.papel === 'abre' ? 'Cerrar la sala' : 'Regresar'}</button>
    </AccountFrame></div>}
  </div>;
}

/** En celular, las flechas que avisan de guardias fuera de la vista no se dibujan debajo del letrero de tu amigo. */
function apartaFlechas() { const el = document.querySelector('.jt-red'); if (!el || botones.zonas.some(z => z === letrero)) return; const r = el.getBoundingClientRect(); Object.assign(letrero, { x: r.left, y: r.top, w: r.width, h: r.height }); botones.zonas = [...botones.zonas, letrero]; }
const letrero = { x: 0, y: 0, w: 0, h: 0 };

/** Sigue a tu amigo por la pantalla. Si no se ve, se queda en la orilla y la flecha dice para dónde está. */
function ubica(el: HTMLElement, cam: Camara, q: { x: number; y: number }) {
  const s = aPantalla(cam, q.x, q.y - 26), m = 34, dentro = seVe(cam, q.x, q.y, -6), x = Math.max(m, Math.min(cam.ancho - m, s.x)), y = Math.max(m + 26, Math.min(cam.alto - m, s.y));
  el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; el.toggleAttribute('data-lejos', !dentro);
  if (!dentro) el.style.setProperty('--gira', `${Math.atan2(aPantalla(cam, q.x, q.y).y - y, s.x - x)}rad`);
}

const RED = { directa: 'directa', servidor: 'por el servidor' };
function Encima({ e, movil, marca, pausa, sigue, sal, otra }: { e: Estado; movil: boolean; marca: React.RefObject<HTMLDivElement | null>; pausa: boolean; sigue: () => void; sal: () => void; otra: () => void }) {
  const fin = e.fase === 'fin', grande = e.seFue ? 'Tu amigo salió de la sala' : e.callado === 'perdido' ? 'Se perdió la conexión' : e.callado === 'escondido' ? 'Tu amigo salió un momento' : e.callado === 'esperando' ? 'Esperando a tu amigo'
    : fin ? '' : e.fase === 'cuenta' ? `Ronda ${e.oleada}` : '';
  const chico = e.seFue ? 'Puedes volver a invitarlo con el mismo código.' : e.callado === 'perdido' ? 'Si regresa, siguen donde iban.' : e.callado !== 'no' ? 'La partida se detiene hasta que regrese.' : e.fase === 'cuenta' ? String(Math.max(1, e.falta)) : '';
  const abajo = fin || grande && e.callado !== 'no' ? '' : e.caido ? (e.amigoCaido ? '' : e.meAyudan ? 'Te están levantando.' : 'Te tumbaron. Tu amigo te levanta si se queda junto a ti.') : e.amigoCaido ? (e.ayuda ? 'No te muevas de aquí.' : 'Tu amigo cayó. Quédate junto a él para levantarlo.') : '';
  return <div className="jt" data-cel={movil || undefined}>
    <div ref={marca} className="jt-marca" data-caido={e.amigoCaido || undefined}><b>Tu amigo</b><i aria-hidden="true" /></div>
    <div className="jt-red" data-mala={e.ms > 180 || undefined}><b>Tu amigo</b><span role="img" aria-label={`Vida de tu amigo: ${e.amigoVida}`}>{Array.from({ length: 6 }, (_, i) => <i key={i} data-llena={i < e.amigoVida || undefined} />)}</span><small>{e.ms} ms, {RED[e.via]}</small></div>
    {grande && !pausa && <div className="jt-grande" role="status" data-espera={e.callado !== 'no' || e.seFue || undefined}><b>{grande}</b><span key={chico}>{chico}</span>{(e.callado === 'perdido' || e.seFue) && <button type="button" onClick={sal}>Salir</button>}</div>}
    {abajo && !pausa && <p className="jt-abajo" role="status">{abajo}</p>}
    {fin && e.callado === 'no' && !e.seFue && !pausa && <div className="jt-tarjeta" role="dialog" aria-label="Fin de la partida"><b>Los atraparon</b><p>Aguantaron hasta la ronda {e.oleada}. Entre los dos aparatos, la red tardó {e.ms} ms en ir y venir.</p><button type="button" autoFocus onClick={otra}>Otra vez</button><button type="button" onClick={sal}>Salir</button></div>}
    {pausa && <div className="jt-tarjeta" role="dialog" aria-label="Pausa"><b>El juego sigue</b><p>Jugando juntos no hay pausa: tu amigo sigue adentro.</p><button type="button" autoFocus onClick={sigue}>Seguir</button><button type="button" onClick={sal}>Salir de la sala</button></div>}
  </div>;
}

function completa() { try { const h = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); void h.then(() => { if (document.fullscreenElement) void (screen.orientation as ScreenOrientation & { lock?: (m: string) => Promise<void> }).lock?.('landscape').catch(() => {}); }).catch(() => {}); } catch { /* este navegador no deja */ } }
