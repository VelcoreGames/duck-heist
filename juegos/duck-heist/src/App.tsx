import { useEffect, useRef, useState } from 'react';
import {
  createEngine, updateEngine, saveSettings, recycleNearestEndlessFloorItem, saveHeistCheckpoint,
  handleDash, handleActiveItem, cycleWeapon, selectEventOption,
  CANVAS_WIDTH, CANVAS_HEIGHT, GameState,
  type GameEngine,
} from './game/engine';
import { renderWorld } from './game/render';
import { initAudio, preloadAudio, setMusic, playUiSelect, playUiBack } from './game/audio';
import { GamepadInput, type PadAction } from './game/gamepad';
import { TouchInput } from './game/touchInput';
import Girar from './TouchControls';
import Menus, { ventana } from './menus/Menus';
import { crearAcciones, type Acciones } from './menus/acciones';
import { acompana } from './amigos/acompana';
import { llegoEnlace } from './amigos/amigos';
import { useCuenta } from './cloud/cuenta';
import { Mando } from './menus/mando';
import { esOpaca, pantallaDe } from './menus/estado';
import { runSelfChecks, type CheckReport } from './game/selftest';
import { aMundo, crearCamara, encuadra, medir, origen, seVe, tamanoLienzo, type Camara } from './partida/camara';
import { dibujaEncima } from './partida/encima';
import Hud, { type Reloj, type Toca } from './partida/Hud';
import Presentaciones from './partida/Presentaciones';
import { presentando, saltar, sigue, tapaTodo } from './partida/presenta';
import { escucharAtras } from './movil/atras';
import { enApp } from './movil/instalar';
import { vigila } from './movil/novedades';
import { enTarjeta } from './taller/taller';

export default function App({ mobile = false }: { mobile?: boolean } = {}) {
  const worldRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [juego, setJuego] = useState<{ e: GameEngine; a: Acciones; mando: Mando; cam: Camara; reloj: Reloj; toca: Toca } | null>(null);
  const rafRef = useRef<number>(0);
  const novedades = useRef<ReturnType<typeof vigila> | null>(null);
  const [, force] = useState(0);
  const [cursor, setCursor] = useState<'none' | 'default' | 'pointer'>('pointer');
  const [audit,setAudit]=useState<CheckReport|null>(null);

  useEffect(() => {
    const wc = worldRef.current, wrap = wrapRef.current;
    if (!wc || !wrap) return;

    const wctx = wc.getContext('2d', { alpha: false })!;
    const cam = crearCamara();
    if(new URLSearchParams(window.location.search).get('auditoria')==='1') {
      const report=runSelfChecks();setAudit(report);
      (window as Window & {duckHeistAudit?:CheckReport}).duckHeistAudit=report;
    }

    const engine = createEngine(wc, wctx);
    if(new URLSearchParams(window.location.search).get('auditoria')==='1'){
      engine.testing=true;
      (window as Window & {duckHeistEngine?:GameEngine}).duckHeistEngine=engine;
      // &menus=1 abre además cada pantalla en seis tamaños (src/menus/revision.tsx).
      if(new URLSearchParams(window.location.search).get('menus')==='1')void import('./menus/revision').then(m=>m.revisarMenus()).then(r=>{
        const w=window as Window & {duckHeistAudit?:CheckReport;duckHeistMenus?:Pick<CheckReport,'passed'|'failures'>};
        if(w.duckHeistMenus)return;
        if(w.duckHeistAudit){w.duckHeistAudit={...w.duckHeistAudit,passed:w.duckHeistAudit.passed+r.passed,failures:[...w.duckHeistAudit.failures,...r.failures]};setAudit(w.duckHeistAudit);}
        w.duckHeistMenus=r;
      });
      // &partida=1 revisa cámara, pantalla de juego, pisos y presentaciones (src/partida/revision.tsx).
      if(new URLSearchParams(window.location.search).get('partida')==='1')void import('./partida/revision').then(m=>m.revisarPartida()).then(r=>{
        const w=window as Window & {duckHeistAudit?:CheckReport;duckHeistPartida?:Pick<CheckReport,'passed'|'failures'>};
        if(w.duckHeistPartida)return;
        if(w.duckHeistAudit){w.duckHeistAudit={...w.duckHeistAudit,passed:w.duckHeistAudit.passed+r.passed,failures:[...w.duckHeistAudit.failures,...r.failures]};setAudit(w.duckHeistAudit);}
        w.duckHeistPartida=r;
      });
      // &atraco=1 juega armas, combinaciones, alerta, guardias y fuga (src/atraco/revision.ts).
      // &sonido=1 revisa la banda, los efectos y la mezcla (src/sonido/revision.ts).
      if(new URLSearchParams(window.location.search).get('sonido')==='1')void import('./sonido/revision').then(m=>m.revisarSonido()).then(r=>{(window as Window & {duckHeistSonido?:Pick<CheckReport,'passed'|'failures'>}).duckHeistSonido=r;});
      if(new URLSearchParams(window.location.search).get('atraco')==='1')void import('./atraco/revision').then(m=>m.revisarAtraco()).then(r=>{(window as Window & {duckHeistAtraco?:Pick<CheckReport,'passed'|'failures'>}).duckHeistAtraco=r;});
    }
    // Las cintas de sonido bajan ya que el inicio se pintó.
    const bajaSonido=window.setTimeout(preloadAudio,900);
    engineRef.current = engine;
    engine.onStateChange = () => {
      force(n => n + 1);
      setCursor(engine.state === GameState.PLAYING ? 'none' : 'pointer');
    };

    /** El lienzo llena la ventana. Solo cambia de tamaño con ella, nunca a media pelea. */
    const applySize = () => {
      const {w,h}=ventana();
      if(cam.ancho===w&&cam.alto===h&&cam.movil===mobile&&wc.width>1)return;
      medir(cam,w,h,mobile);
      const t=tamanoLienzo(cam);
      if(wc.width!==t.w)wc.width=t.w;if(wc.height!==t.h)wc.height=t.h;
      engine.scale=Math.min(w/CANVAS_WIDTH,h/CANVAS_HEIGHT);
    };
    let resizeRaf=0;
    const scheduleSize=()=>{if(resizeRaf)cancelAnimationFrame(resizeRaf);resizeRaf=requestAnimationFrame(()=>{resizeRaf=0;applySize();});};
    applySize();
    window.addEventListener('resize',scheduleSize,{passive:true});
    window.addEventListener('orientationchange',scheduleSize,{passive:true});
    window.visualViewport?.addEventListener('resize',scheduleSize,{passive:true});
    window.visualViewport?.addEventListener('scroll',scheduleSize,{passive:true});

    // ------------------------------------------------------------------
    // ENTRADA
    // ------------------------------------------------------------------
    const refrescar=()=>force(n=>n+1);
    const acciones=crearAcciones(engine,{refrescar,revisa:()=>novedades.current?.revisa(),movil:mobile,pantallaCompleta:()=>toggleFullscreen(()=>{applySize();refrescar();},()=>acciones.avisar('No se pudo poner pantalla completa.',3200,'no'))});
    const mando=new Mando(engine,acciones,refrescar);
    const reloj:Reloj=new Set();
    // Lo que se toca en la pantalla de juego del celular.
    const toca:Toca=(que,n=0)=>{
      if(que==='opcion')selectEventOption(engine,n);
      else if(que==='pantalla')acciones.pantallaCompleta();
      else padAction(que);
    };
    setJuego({e:engine,a:acciones,mando,cam,reloj,toca});

    type KeyboardLockApi={lock?:(keys?:string[])=>Promise<void>;unlock?:()=>void};
    const keyboardApi=()=>((navigator as Navigator & {keyboard?:KeyboardLockApi}).keyboard);
    let fullscreenEscapeArmedUntil=0;
    const lockFullscreenEscape=async()=>{
      if(!document.fullscreenElement)return;
      try{await keyboardApi()?.lock?.(['Escape']);}catch{/* Keyboard Lock no disponible o bloqueado */}
    };
    const clearFullscreenExitArm=()=>{fullscreenEscapeArmedUntil=0;};
    const armFullscreenExit=()=>{
      // Reafirmamos Keyboard Lock en cada primer ESC. Chromium puede liberar
      // el lock al cambiar de estado/foco aunque siga dentro de fullscreen.
      void lockFullscreenEscape();
      fullscreenEscapeArmedUntil=performance.now()+2000;
      acciones.avisar('Esc otra vez para salir de pantalla completa.',2000);
    };

    const onKeyDown = (e: KeyboardEvent,fromGamepad=false) => {
      if(e.ctrlKey || e.metaKey || e.altKey) return;
      engine.lastInput=fromGamepad?'gamepad':'keyboard';
      initAudio();if(engine.state===GameState.MENU) setMusic('menu');
      const k = e.key.toLowerCase();
      const escribiendo=mando.escribiendo();

      if(!pantallaDe(engine)&&(['arrowup','arrowdown','arrowleft','arrowright',' ','shift','e','r','m','tab','escape','enter','1','2'].includes(k)||Object.values(engine.bindings).includes(k)))e.preventDefault();

      // Primer Esc: hace lo normal (pausar, seguir o volver) y además arma la salida de
      // pantalla completa. Un segundo Esc rápido sale sin volver a cambiar de pantalla.
      if(!e.repeat&&!fromGamepad&&!escribiendo&&k==='escape'&&document.fullscreenElement){
        e.preventDefault();
        if(fullscreenEscapeArmedUntil&&performance.now()<=fullscreenEscapeArmedUntil){
          clearFullscreenExitArm();
          void document.exitFullscreen?.();
          return;
        }
        armFullscreenExit();
      }
      // F es pantalla completa en todos lados, menos al escribir o al elegir una tecla nueva.
      if(k==='f'&&!e.repeat&&!fromGamepad&&!escribiendo&&!engine.controlCapture){
        e.preventDefault();acciones.pantallaCompleta();return;
      }
      if(mando.tecla(e))return;
      if(e.repeat)return;

      // La tecla que salta una presentación no llega a la partida; las de moverse sí.
      if(presentando(engine)&&(k==='enter'||k===' ')){saltar(engine);return;}
      if(engine.state===GameState.PLAYING){
        if(k==='escape'||k===engine.bindings.pause){pausar();return;}
        if(k===engine.bindings.map){acciones.mapa();return;}
      }
      engine.keys[k] = true;
      if(engine.state!==GameState.PLAYING)return;
      if (k === engine.bindings.dash) handleDash(engine);
      else if (k === engine.bindings.active) handleActiveItem(engine);
      else if (k === engine.bindings.recycle && engine.gameMode==='endless') recycleNearestEndlessFloorItem(engine);
      else if (k === engine.bindings.weapon1 && !selectEventOption(engine,0)) selectWeaponDirect(engine, 0);
      else if (k === engine.bindings.weapon2 && !selectEventOption(engine,1)) selectWeaponDirect(engine, 1);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k=e.key.toLowerCase();engine.keys[k] = false;
      // La barra espaciadora "da clic" al soltarla: en los menús ya se atendió al presionarla.
      if(k===' '&&pantallaDe(engine)&&!mando.escribiendo())e.preventDefault();
    };
    const pausar=()=>{engine.pauseIndex=0;playUiBack();acciones.irA(GameState.PAUSED);};
    const atras=mobile&&enApp?escucharAtras(()=>engine.state===GameState.MENU,()=>{if(pantallaDe(engine))mando.volver();else if(engine.state===GameState.PLAYING)pausar();}):null;

    // La rueda cambia el arma en juego. Las listas de los menús se deslizan solas.
    const onWheel = (e: WheelEvent) => {
      engine.lastInput='keyboard';
      e.preventDefault();
      if (engine.state !== GameState.PLAYING || Math.abs(e.deltaY) < 2) return;
      cycleWeapon(engine, e.deltaY > 0 ? 1 : -1);
    };

    // Se recuerda en qué punto de la pantalla está el ratón: si la cámara se mueve o cambia la
    // ventana, la mira sigue en ese mismo punto.
    let raton:{x:number;y:number}|null=null;
    const apunta=()=>{if(!raton)return;const p=aMundo(cam,raton.x,raton.y);engine.mouseX=p.x;engine.mouseY=p.y;};
    const ubica=(ev:MouseEvent)=>{const r=wrap.getBoundingClientRect();raton={x:ev.clientX-r.left,y:ev.clientY-r.top};apunta();};

    // En toda la ventana: al cerrar un menú con un clic, la mira ya está donde quedó el ratón.
    const sigueRaton=(ev:MouseEvent)=>{if(!mobile)ubica(ev);};
    const onMove = (ev: MouseEvent) => {
      if(mobile)return;
      if(Math.abs(ev.movementX)+Math.abs(ev.movementY)>1)engine.lastInput='keyboard';
      if(engine.state===GameState.PLAYING)setCursor('none');
    };

    const onDown = (ev: MouseEvent) => {
      engine.lastInput='keyboard';
      initAudio();
      // El clic derecho solo activa el esquive.
      if (ev.button === 2) {
        ev.preventDefault();
        // El dash no debe cancelar el disparo izquierdo que siga sostenido.
        if (engine.state === GameState.PLAYING && !enTarjeta(engine)) handleDash(engine);
        return;
      }

      // Sólo procesamos click izquierdo para interactuar / disparar
      if (ev.button !== 0) return;

      if(!mobile)ubica(ev);
      if(presentando(engine)){saltar(engine);return;}
      if(engine.state!==GameState.PLAYING||enTarjeta(engine))return;
      // En celular un toque suelto en la sala no dispara: los botones son de verdad (Hud.tsx).
      if(mobile)return;
      engine.mouseDown=true;
    };
    const onUp = (ev: MouseEvent) => {
      if (ev.button === 0) engine.mouseDown = false;
    };
    const padInput=new GamepadInput();
    const touchInput=new TouchInput();
    engine.touchMode=mobile;
    const onBlur = () => {engine.keys={};engine.mouseDown=false;padInput.reset(engine);if(engine.state===GameState.PLAYING)acciones.irA(GameState.PAUSED);};
    const onCtx = (ev: Event) => ev.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('mouseup', onUp);
    wrap.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousemove', sigueRaton);
    wrap.addEventListener('mousemove', onMove);
    wrap.addEventListener('mousedown', onDown);
    wrap.addEventListener('contextmenu', onCtx);

    // Guardado de emergencia: cambiar de pestaña, cerrar o recargar conserva
    // la sala exacta de la run, no sólo el inicio del piso.
    const flushHeist=()=>{
      if(engine.gameMode==='heist'&&engine.heistCheckpointFloor>0) saveHeistCheckpoint(engine,false);
    };
    const onVisibility=()=>{if(document.hidden)flushHeist();};
    window.addEventListener('beforeunload',flushHeist);
    document.addEventListener('visibilitychange',onVisibility);

    // ------------------------------------------------------------------
    // BUCLE
    // ------------------------------------------------------------------
    let last = performance.now();
    const step = 1000 / 60;
    let accumulator=0;
    let ultimoZ=0;
    const sinMovimiento=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
    let lastBrightness=-1;
    let lastContrast=engine.settings.highContrast;
    let ultimaVista='';

    const advanceSimulation=()=>{
      const st=engine.state;
      const live = st === GameState.PLAYING || st === GameState.FLOOR_INTRO ||
        st === GameState.BOSS_INTRO || st === GameState.FLOOR_CLEAR || st===GameState.HEIST_INTRO ||
        st===GameState.ENDLESS_REWARD;
      if(live){updateEngine(engine);sigue(engine);}
      else if(st===GameState.MAP)engine.mapView.frame++;
      else engine.frame++;
    };

    const padAction=(action:PadAction)=>{
      if(presentando(engine)){
        if(action==='confirm'||action==='interact'||action==='pause'||action==='active')saltar(engine);
        return;
      }
      // En los menús el control mueve la selección. Con dedos se tocan los botones de verdad.
      if(pantallaDe(engine)){if(!mobile)mando.control(action);return;}
      if(engine.state!==GameState.PLAYING)return;
      // Junto a un evento, LB y RB eligen la opción igual que 1 y 2 en el teclado.
      if((action==='previousWeapon'||action==='nextWeapon')&&!mobile&&selectEventOption(engine,action==='nextWeapon'?1:0))return;
      if(action==='previousWeapon'||action==='nextWeapon'){cycleWeapon(engine,action==='nextWeapon'?1:-1);return;}
      const liveKeys:Partial<Record<PadAction,string>>={
        map:engine.bindings.map,pause:engine.bindings.pause,dash:engine.bindings.dash,
        active:engine.bindings.active,interact:engine.bindings.interact,recycle:engine.bindings.recycle,
      };
      const key=liveKeys[action]||'Enter';
      onKeyDown(new KeyboardEvent('keydown',{key}),true);
      if(action!=='interact')engine.keys[key.toLowerCase()]=false;
    };
    const onFsChange = () => {
      const active=!!document.fullscreenElement;
      engine.settings.fullscreen = active;
      saveSettings(engine);
      clearFullscreenExitArm();
      if(active)void lockFullscreenEscape();
      if(active&&mobile){try{const o=screen.orientation as ScreenOrientation&{lock?:(m:string)=>Promise<void>};void o.lock?.('landscape').catch(()=>{});}catch{/* opcional */}}
      else keyboardApi()?.unlock?.();
      applySize();
    };
    document.addEventListener('fullscreenchange', onFsChange);

    const loop = (ts: number) => {
      rafRef.current = requestAnimationFrame(loop);
      const rawDelta=ts-last;
      last=ts;

      // Si la pestaña estuvo dormida no intentamos "recuperar" segundos enteros.
      if(rawDelta>250){accumulator=0;return;}
      const delta=Math.min(100,Math.max(0,rawDelta));
      accumulator+=delta;

      atras?.revisa();
      if(mobile)touchInput.poll(engine,padAction,(x,y)=>seVe(cam,x,y));
      else if(document.hasFocus())padInput.poll(engine,padAction,ts);
      // El motor abre los cambios de arma y el mercado sin avisar de un cambio de estado.
      const vista=`${pantallaDe(engine)}|${engine.endless.marketOpen}|${engine.lastInput}`;
      if(vista!==ultimaVista){ultimaVista=vista;refrescar();}

      if(lastBrightness!==engine.settings.brightness||lastContrast!==engine.settings.highContrast) {
        lastBrightness=engine.settings.brightness;lastContrast=engine.settings.highContrast;
        // Sin ajustes no se pone filtro: le ahorra al celular una pasada completa por cuadro.
        wc.style.filter=lastBrightness===1&&!lastContrast?'none':`brightness(${lastBrightness}) contrast(${lastContrast?1.08:1})`;
      }

      // La simulación corre a 60 Hz independientemente del FPS de render.
      // Antes se actualizaba una sola vez por frame: si 4x bajaba a 45 FPS,
      // TODO el juego pasaba efectivamente a ~75% de su velocidad.
      let updates=0;
      apunta();
      while(accumulator>=step&&updates<4){
        advanceSimulation();
        accumulator-=step;
        updates++;
      }
      if(updates===4&&accumulator>step*2)accumulator=step*2;
      if(updates===0)return;

      // Detrás de una pantalla que tapa todo no hay nada que dibujar.
      if(esOpaca(engine)){cam.lista=false;return;}
      if(tapaTodo(engine)){cam.lista=false;reloj.forEach(f=>f());return;}

      const quieto=engine.settings.reduceMotion||!!sinMovimiento?.matches;
      encuadra(cam,engine,quieto,updates);
      const o=origen(cam),ancho=Math.min(wc.width,Math.ceil(cam.vw*2)+2),alto=Math.min(wc.height,Math.ceil(cam.vh*2)+2),c=engine.ctx;
      c.setTransform(1,0,0,1,0,0);c.save();c.beginPath();c.rect(0,0,ancho,alto);c.clip();
      c.setTransform(2,0,0,2,-o.x*2,-o.y*2);c.imageSmoothingEnabled=false;
      renderWorld(engine,{x:o.x,y:o.y,w:ancho/2,h:alto/2});
      dibujaEncima(engine,cam,quieto);
      c.restore();
      if(ultimoZ!==cam.z){ultimoZ=cam.z;wc.style.width=`${wc.width/2*cam.z}px`;wc.style.height=`${wc.height/2*cam.z}px`;}
      wc.style.transform=`translate(${(o.x-cam.x)*cam.z}px,${(o.y-cam.y)*cam.z}px)`;
      reloj.forEach(f=>f());
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(bajaSonido);setMusic('off');
      atras?.quita();
      padInput.reset(engine);
      document.removeEventListener('fullscreenchange', onFsChange);
      clearFullscreenExitArm();
      keyboardApi()?.unlock?.();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('resize', scheduleSize);
      window.removeEventListener('orientationchange', scheduleSize);
      window.visualViewport?.removeEventListener('resize',scheduleSize);
      window.visualViewport?.removeEventListener('scroll',scheduleSize);
      if(resizeRaf)cancelAnimationFrame(resizeRaf);
      wrap.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousemove', sigueRaton);
      wrap.removeEventListener('mousemove', onMove);
      wrap.removeEventListener('mousedown', onDown);
      wrap.removeEventListener('contextmenu', onCtx);
      window.removeEventListener('beforeunload',flushHeist);
      document.removeEventListener('visibilitychange',onVisibility);
    };
  }, [mobile]);

  // Tus amigos, solo con cuenta. Si abriste el enlace de alguien, empiezas en Con amigos para contestarle.
  const cuenta=useCuenta(),conCuenta=cuenta&&cuenta.estado!=='invitado'?cuenta.nombre:'';
  useEffect(()=>{if(juego&&conCuenta)return acompana(juego.e,juego.a);},[juego,conCuenta]);
  useEffect(()=>{if(juego&&llegoEnlace())juego.a.abrir('amigos');},[juego]);
  // Si ya salió otra versión, lo pregunta en la guarida: nunca a media partida.
  useEffect(()=>{if(!juego)return;const v=novedades.current=vigila(()=>juego.e.state===GameState.MENU&&!juego.a.vista.encima,n=>juego.a.salioOtra(n));return()=>v.quita();},[juego]);

  const toggleFs = () => {
    const eng = engineRef.current;
    if (!eng) return;
    toggleFullscreen(eng, () => {
      const e = engineRef.current; if (!e) return;
      e.settings.fullscreen = !!document.fullscreenElement;
      saveSettings(e);
    });
  };

  return (
    <div className={`duck-responsive-shell${mobile?' duck-mobile':''} relative w-screen h-screen overflow-hidden text-[#c3cbd9] flex flex-col items-center justify-center select-none`}>
      <div ref={wrapRef} className="duck-responsive-stage relative z-10"
        style={{ cursor }}>
        <canvas ref={worldRef} role="application" aria-label={mobile?'Duck Heist. Desliza el pulgar izquierdo para moverte y mantén el botón rojo para disparar. Hay botones para esquivar y usar cosas, y arriba están el mapa y la pausa.':'Duck Heist. Usa WASD para moverte, flechas o clic izquierdo para disparar, clic derecho o Shift para esquivar, E para interactuar, M para el mapa y Escape para pausar, reanudar o volver.'} className="duck-mundo" />
      </div>
      {juego&&<Hud e={juego.e} cam={juego.cam} reloj={juego.reloj} toca={juego.toca} movil={mobile} />}
      {juego&&<Presentaciones e={juego.e} cam={juego.cam} reloj={juego.reloj} movil={mobile} salta={() => saltar(juego.e)} />}
      {juego&&<Menus e={juego.e} a={juego.a} mando={juego.mando} movil={mobile} />}
      {mobile&&<Girar onFullscreen={toggleFs} />}
      {audit && <details className="fixed bottom-2 left-2 z-50 max-h-[40vh] max-w-[94vw] overflow-auto border border-[#5b7b72] bg-[#0c1b22] p-3 text-xs">
        <summary className="cursor-pointer text-[#e7d196]">Auditoría: {audit.passed} comprobaciones correctas · {audit.failures.length} fallos · {audit.manifest.count} objetos</summary>
        {audit.failures.map(f=><p key={f} className="my-1 text-red-300">{f}</p>)}
        <p className="mt-2">No se modifican tus datos guardados.</p>
        <table><thead><tr><th>ID</th><th>Categoría</th><th>Sprite</th><th>Efecto</th></tr></thead><tbody>{audit.manifest.entries.map(i=><tr key={i.id}><td className="pr-3">{i.id}</td><td className="pr-3">{i.category}</td><td className="pr-3">{i.sprite}</td><td>{i.effect}</td></tr>)}</tbody></table>
      </details>}
    </div>
  );
}

function selectWeaponDirect(engine: GameEngine, i: number) {
  if (engine.player.weapons[i]) {
    if (engine.player.activeWeapon === i) return;
    engine.player.activeWeapon = i;
    engine.player.switchAnim = 12;
    engine.player.fireCooldown = Math.max(engine.player.fireCooldown, 6);
    try { playUiSelect(); } catch { /* silencioso */ }
  }
}

/** El ajuste se guarda en fullscreenchange, cuando de verdad cambió. Si el navegador no deja, se avisa. */
function toggleFullscreen(after: () => void, falla: () => void) {
  try {
    const el = document.documentElement;
    const pide = document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen();
    void pide.then(after).catch(falla);
  } catch { falla(); }
}
