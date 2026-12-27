import { useEffect, useRef, useState, useCallback } from 'react';
import {
  createEngine, updateEngine, saveSettings, recycleNearestEndlessFloorItem, saveHeistCheckpoint,
  handleDash, handleActiveItem, cycleWeapon, selectEventOption,
  CANVAS_WIDTH, CANVAS_HEIGHT, HEIST_INTRO_FRAMES, HEIST_INTRO_SKIP_AFTER, GameState,
  type GameEngine,
} from './game/engine';
import { renderWorld, renderUI, TOUCH_HUD } from './game/render';
import { initAudio, setMusic, playUiSelect, playUiBack } from './game/audio';
import { inside } from './game/layout';
import { GamepadInput, type PadAction } from './game/gamepad';
import { TouchInput } from './game/touchInput';
import TouchControls from './TouchControls';
import Menus from './menus/Menus';
import { crearAcciones, type Acciones } from './menus/acciones';
import { Mando } from './menus/mando';
import { esOpaca, pantallaDe } from './menus/estado';
import { tecla } from './menus/nombres';
import { runSelfChecks, type CheckReport } from './game/selftest';
import { ART_SCALE } from './game/constants';


export default function App({ mobile = false }: { mobile?: boolean } = {}) {
  const worldRef = useRef<HTMLCanvasElement>(null);
  const uiRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const getEngine = useCallback(() => engineRef.current, []);
  const [juego, setJuego] = useState<{ e: GameEngine; a: Acciones; mando: Mando } | null>(null);
  const rafRef = useRef<number>(0);
  const [, force] = useState(0);
  const [hint, setHint] = useState('');
  const [cursor, setCursor] = useState<'none' | 'default' | 'pointer'>('pointer');
  const [audit,setAudit]=useState<CheckReport|null>(null);

  /** Escala responsive del viewport; independiente de la resolución artística 6x. */
  const computeScale = useCallback(() => {
    const viewport=window.visualViewport;
    const fullscreen=!!document.fullscreenElement;
    // En fullscreen usamos el viewport real de la ventana. Algunos navegadores
    // tardan un frame en actualizar visualViewport al entrar/salir y eso puede
    // dejar una franja visible alrededor del canvas.
    const vw=Math.max(1,fullscreen?window.innerWidth:(viewport?.width ?? window.innerWidth));
    const vh=Math.max(1,fullscreen?window.innerHeight:(viewport?.height ?? window.innerHeight));
    const rootStyle=getComputedStyle(document.documentElement);
    const cssVar=(name:string)=>parseFloat(rootStyle.getPropertyValue(name))||0;
    const safeX=cssVar('--duck-safe-left')+cssVar('--duck-safe-right');
    const safeY=cssVar('--duck-safe-top')+cssVar('--duck-safe-bottom');
    const padX=fullscreen?0:Math.max(2,Math.min(8,vw*.006));
    const padY=fullscreen?0:Math.max(2,Math.min(7,vh*.008));
    const footer=fullscreen||mobile?0:vh<440?18:24;
    const availW=Math.max(1,vw-safeX-padX*2);
    const availH=Math.max(1,vh-safeY-padY*2-footer);
    const eng=engineRef.current;
    const maxScale=fullscreen?8:eng?Math.max(1.25,Math.min(7,eng.settings.uiScale+3)):7;
    const widthScale=availW/CANVAS_WIDTH;
    const heightScale=availH/CANVAS_HEIGHT;

    // En fullscreen priorizamos que TODO el canvas sea visible. La arena ya
    // aproxima el aspect ratio del monitor por tiles, así que sólo queda una
    // corrección CSS pequeña e independiente por eje. Esto llena 100% del
    // viewport sin recortar puertas, HUD, minimapa ni controles.
    const css=fullscreen||mobile
      ? Math.max(.2,Math.min(widthScale,heightScale))
      : Math.max(.2,Math.min(widthScale,heightScale,maxScale));
    // Celular: siempre la misma escala en ambos ejes, para que nada se vea estirado.
    // Si sobra un poco de pantalla queda un margen del color del fondo.
    const stretch=fullscreen&&!mobile;
    const displayW=Math.max(1,stretch?Math.round(availW):Math.floor(CANVAS_WIDTH*css));
    const displayH=Math.max(1,stretch?Math.round(availH):Math.floor(CANVAS_HEIGHT*css));
    // El detalle de los sprites está AUTORADO en 6x, pero sus celdas HD
    // principales son de 1/2 píxel lógico. Un backing store 2x las representa
    // exactamente con 1 píxel físico por celda. Renderizar el mismo dibujo a
    // 4x/6x sólo multiplicaba el coste sin añadir detalle artístico real.
    const world=2;
    // La UI también se mantiene en 2x: suficiente para texto nítido y mucho
    // más barata de limpiar/redibujar en cada frame.
    const ui=2;
    return {displayW,displayH,css,ui,world};
  }, []);

  useEffect(() => {
    const wc = worldRef.current, uc = uiRef.current;
    if (!wc || !uc) return;

    // El arte permanece autorado a 6x, pero el runtime usa 2x porque la
    // subrejilla principal del nuevo sprite es de 1/2 píxel lógico.
    const initialSizing=computeScale();
    let preferredWorldScale=initialSizing.world;
    let worldRenderScale=preferredWorldScale;
    wc.width = CANVAS_WIDTH * worldRenderScale;
    wc.height = CANVAS_HEIGHT * worldRenderScale;
    const wctx = wc.getContext('2d', { alpha: false })!;
    const uctx = uc.getContext('2d')!;
    const applyWorldRenderScale=(next:number)=>{
      const scale=Math.max(2,Math.min(ART_SCALE,Math.round(next)));
      if(scale===worldRenderScale&&wc.width===CANVAS_WIDTH*scale&&wc.height===CANVAS_HEIGHT*scale)return;
      worldRenderScale=scale;
      wc.width=CANVAS_WIDTH*scale;
      wc.height=CANVAS_HEIGHT*scale;
      wctx.setTransform(scale,0,0,scale,0,0);
      wctx.imageSmoothingEnabled=false;
    };
    wctx.setTransform(worldRenderScale, 0, 0, worldRenderScale, 0, 0);
    wctx.imageSmoothingEnabled = false;
    if(new URLSearchParams(window.location.search).get('auditoria')==='1') {
      const report=runSelfChecks();setAudit(report);
      (window as Window & {duckHeistAudit?:CheckReport}).duckHeistAudit=report;
    }

    const engine = createEngine(wc, wctx, uctx);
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
    }
    engineRef.current = engine;
    engine.onStateChange = () => {
      force(n => n + 1);
      setHint(hintFor(engine));
      setCursor(engine.state === GameState.PLAYING ? 'none' : 'pointer');
    };

    const applySize = () => {
      const {displayW,displayH,css,ui,world}=computeScale();
      preferredWorldScale=world;
      // Reducir por densidad visible es inmediato; subir se deja al monitor de
      // rendimiento salvo en menús, donde no hay presión de combate.
      if(worldRenderScale>preferredWorldScale)applyWorldRenderScale(preferredWorldScale);
      else if(engine.state===GameState.MENU&&worldRenderScale<preferredWorldScale)applyWorldRenderScale(preferredWorldScale);
      const wrap=wrapRef.current;
      if(wrap){wrap.style.width=`${displayW}px`;wrap.style.height=`${displayH}px`;}
      for(const c of [wc,uc]) {c.style.width=`${displayW}px`;c.style.height=`${displayH}px`;c.style.imageRendering='pixelated';}
      const uiW=CANVAS_WIDTH*ui,uiH=CANVAS_HEIGHT*ui;
      if(uc.width!==uiW)uc.width=uiW;if(uc.height!==uiH)uc.height=uiH;
      engine.uiScale=ui;engine.scale=css;
    };
    let resizeRaf=0;
    const scheduleSize=()=>{if(resizeRaf)cancelAnimationFrame(resizeRaf);resizeRaf=requestAnimationFrame(()=>{resizeRaf=0;applySize();});};
    applySize();
    setHint(hintFor(engine));
    window.addEventListener('resize',scheduleSize,{passive:true});
    window.addEventListener('orientationchange',scheduleSize,{passive:true});
    window.visualViewport?.addEventListener('resize',scheduleSize,{passive:true});
    window.visualViewport?.addEventListener('scroll',scheduleSize,{passive:true});

    // fuerza la carga de las tipografías antes del primer texto en canvas
    if ('fonts' in document) {
      const ready = (document as Document & { fonts: FontFaceSet }).fonts;
      Promise.all([
        ready.load('700 16px "Bungee"'),
        ready.load('600 12px "Chakra Petch"'),
        ready.load('700 12px "Chakra Petch"'),
      ]).then(() => ready.ready).then(() => force(n => n + 1)).catch(() => undefined);
    }

    // ------------------------------------------------------------------
    // ENTRADA
    // ------------------------------------------------------------------
    const refrescar=()=>force(n=>n+1);
    const acciones=crearAcciones(engine,{refrescar,pantallaCompleta:()=>toggleFullscreen(engine,()=>{applySize();refrescar();})});
    const mando=new Mando(engine,acciones,refrescar);
    setJuego({e:engine,a:acciones,mando});

    type KeyboardLockApi={lock?:(keys?:string[])=>Promise<void>;unlock?:()=>void};
    const keyboardApi=()=>((navigator as Navigator & {keyboard?:KeyboardLockApi}).keyboard);
    let fullscreenEscapeArmedUntil=0;
    let fullscreenHintTimer=0;
    const lockFullscreenEscape=async()=>{
      if(!document.fullscreenElement)return;
      try{await keyboardApi()?.lock?.(['Escape']);}catch{/* Keyboard Lock no disponible o bloqueado */}
    };
    const clearFullscreenExitArm=()=>{
      fullscreenEscapeArmedUntil=0;
      if(fullscreenHintTimer){window.clearTimeout(fullscreenHintTimer);fullscreenHintTimer=0;}
    };
    const armFullscreenExit=()=>{
      // Reafirmamos Keyboard Lock en cada primer ESC. Chromium puede liberar
      // el lock al cambiar de estado/foco aunque siga dentro de fullscreen.
      void lockFullscreenEscape();
      fullscreenEscapeArmedUntil=performance.now()+2000;
      acciones.avisar('Esc otra vez para salir de pantalla completa.',2000);
      setHint('Esc otra vez para salir de pantalla completa');
      if(fullscreenHintTimer)window.clearTimeout(fullscreenHintTimer);
      fullscreenHintTimer=window.setTimeout(()=>{
        fullscreenHintTimer=0;
        if(document.fullscreenElement&&performance.now()>fullscreenEscapeArmedUntil){
          fullscreenEscapeArmedUntil=0;
          setHint(hintFor(engine));
        }
      },2050);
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

      if(engine.state===GameState.HEIST_INTRO){if(k==='enter'||k===' ')saltarEntrada();return;}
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
    const saltarEntrada=()=>{
      if(HEIST_INTRO_FRAMES-engine.heistIntroTimer>=HEIST_INTRO_SKIP_AFTER) engine.heistIntroTimer=Math.min(engine.heistIntroTimer,8);
    };

    // La rueda cambia el arma en juego. Las listas de los menús se deslizan solas.
    const onWheel = (e: WheelEvent) => {
      engine.lastInput='keyboard';
      e.preventDefault();
      if (engine.state !== GameState.PLAYING || Math.abs(e.deltaY) < 2) return;
      cycleWeapon(engine, e.deltaY > 0 ? 1 : -1);
    };

    const toWorld = (ev: MouseEvent) => {
      const r = wc.getBoundingClientRect();
      return {
        x: (ev.clientX - r.left) * (CANVAS_WIDTH / r.width),
        y: (ev.clientY - r.top) * (CANVAS_HEIGHT / r.height),
      };
    };

    const onMove = (ev: MouseEvent) => {
      const p = toWorld(ev);
      engine.mouseX = p.x; engine.mouseY = p.y;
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
        if (engine.state === GameState.PLAYING && !engine.swap && !engine.activeSwap) handleDash(engine);
        return;
      }

      // Sólo procesamos click izquierdo para interactuar / disparar
      if (ev.button !== 0) return;

      const { x, y } = toWorld(ev);
      engine.mouseX=x;engine.mouseY=y;
      if(engine.state===GameState.HEIST_INTRO){saltarEntrada();return;}
      if(engine.state!==GameState.PLAYING||engine.swap||engine.activeSwap)return;
      if(mobile){
        // Celular: el HUD se toca directo (pausa, mapa y opciones de eventos). Un toque suelto no dispara.
        if(TOUCH_HUD.pause&&inside(x,y,TOUCH_HUD.pause)){padAction('pause');return;}
        if(TOUCH_HUD.map&&inside(x,y,TOUCH_HUD.map)){padAction('map');return;}
        const opt=TOUCH_HUD.event.findIndex(r=>inside(x,y,r));
        if(opt>=0)selectEventOption(engine,opt);
        return;
      }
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
    wc.addEventListener('wheel', onWheel, { passive: false });
    uc.addEventListener('wheel', onWheel, { passive: false });
    wc.addEventListener('mousemove', onMove);
    uc.addEventListener('mousemove', onMove);
    wc.addEventListener('mousedown', onDown);
    uc.addEventListener('mousedown', onDown);
    wc.addEventListener('contextmenu', onCtx);
    uc.addEventListener('contextmenu', onCtx);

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
    let perfElapsed=0,perfFrames=0;
    let lastUiScale = engine.settings.uiScale;
    let lastBrightness=-1;
    let lastContrast=engine.settings.highContrast;
    let lastDevice=engine.lastInput;
    let ultimaVista='';

    const advanceSimulation=()=>{
      const st=engine.state;
      const live = st === GameState.PLAYING || st === GameState.FLOOR_INTRO ||
        st === GameState.BOSS_INTRO || st === GameState.FLOOR_CLEAR || st===GameState.HEIST_INTRO ||
        st===GameState.ENDLESS_REWARD;
      if(live)updateEngine(engine);
      else if(st===GameState.MAP)engine.mapView.frame++;
      else engine.frame++;
    };

    const sampleRenderPerformance=(delta:number,ts:number)=>{
      const gameplay=engine.state===GameState.PLAYING||engine.state===GameState.BOSS_INTRO||
        engine.state===GameState.FLOOR_INTRO||engine.state===GameState.ENDLESS_REWARD;
      if(!gameplay||document.hidden||delta<=0||delta>80)return;
      perfElapsed+=delta;perfFrames++;
      if(perfFrames<75)return;
      const average=perfElapsed/perfFrames;
      perfElapsed=0;perfFrames=0;

      // El runtime queda fijado en 2x. Evitamos cambiar el tamaño físico
      // del canvas durante una partida, porque esa reasignación provoca tirones
      // visibles y resetea el contexto 2D.
      void average; void ts;
    };
    const padAction=(action:PadAction)=>{
      if(engine.state===GameState.HEIST_INTRO){
        if(action==='confirm'||action==='interact'||action==='pause'||action==='active')saltarEntrada();
        return;
      }
      // En los menús el control mueve la selección. Con dedos se tocan los botones de verdad.
      if(pantallaDe(engine)){if(!mobile)mando.control(action);return;}
      if(engine.state!==GameState.PLAYING)return;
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

      if(mobile)touchInput.poll(engine,padAction);
      else if(document.hasFocus())padInput.poll(engine,padAction,ts);
      if(lastDevice!==engine.lastInput){lastDevice=engine.lastInput;setHint(hintFor(engine));}
      // El motor abre los cambios de arma y el mercado sin avisar de un cambio de estado.
      const vista=`${pantallaDe(engine)}|${engine.endless.marketOpen}|${engine.lastInput}`;
      if(vista!==ultimaVista){ultimaVista=vista;refrescar();}

      if (engine.settings.uiScale !== lastUiScale) {
        lastUiScale = engine.settings.uiScale;
        applySize();
      }
      if(lastBrightness!==engine.settings.brightness||lastContrast!==engine.settings.highContrast) {
        lastBrightness=engine.settings.brightness;lastContrast=engine.settings.highContrast;
        wc.style.filter=`brightness(${lastBrightness}) contrast(${lastContrast?1.08:1})`;
        uc.style.filter=lastContrast?'contrast(1.18) saturate(1.05)':'none';
      }

      // La simulación corre a 60 Hz independientemente del FPS de render.
      // Antes se actualizaba una sola vez por frame: si 4x bajaba a 45 FPS,
      // TODO el juego pasaba efectivamente a ~75% de su velocidad.
      let updates=0;
      while(accumulator>=step&&updates<4){
        advanceSimulation();
        accumulator-=step;
        updates++;
      }
      if(updates===4&&accumulator>step*2)accumulator=step*2;
      if(updates===0)return;

      sampleRenderPerformance(delta,ts);
      // Detrás de una pantalla que tapa todo no hay nada que dibujar.
      if(esOpaca(engine))return;

      const wctx2 = engine.ctx;
      wctx2.setTransform(1, 0, 0, 1, 0, 0);
      wctx2.clearRect(0, 0, wc.width, wc.height);
      wctx2.setTransform(worldRenderScale, 0, 0, worldRenderScale, 0, 0);
      wctx2.imageSmoothingEnabled = false;
      renderWorld(engine);

      const u = engine.ui;
      if (u) {
        u.setTransform(1, 0, 0, 1, 0, 0);
        u.clearRect(0, 0, uc.width, uc.height);
        renderUI(engine);
      }
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      setMusic('off');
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
      wc.removeEventListener('wheel', onWheel);
      uc.removeEventListener('wheel', onWheel);
      wc.removeEventListener('mousemove', onMove);
      uc.removeEventListener('mousemove', onMove);
      wc.removeEventListener('mousedown', onDown);
      uc.removeEventListener('mousedown', onDown);
      wc.removeEventListener('contextmenu', onCtx);
      uc.removeEventListener('contextmenu', onCtx);
      window.removeEventListener('beforeunload',flushHeist);
      document.removeEventListener('visibilitychange',onVisibility);
    };
  }, [computeScale]);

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
        style={{ width: CANVAS_WIDTH * 2, height: CANVAS_HEIGHT * 2, cursor }}>
        <canvas ref={worldRef} aria-hidden="true" className="absolute inset-0 h-full w-full"
          style={{ imageRendering: 'pixelated' }} />
        <canvas ref={uiRef} role="application" aria-label="Duck Heist. Usa WASD para moverte, flechas o clic izquierdo para disparar, clic derecho o Shift para esquivar, E para interactuar, M para el mapa y Escape para pausar, reanudar o volver." tabIndex={0} className="absolute inset-0 h-full w-full"
          style={{ imageRendering: 'auto',outline:'none' }} />

      </div>
      {mobile&&<TouchControls onFullscreen={toggleFs} getEngine={getEngine} />}
      {juego&&<Menus {...juego} movil={mobile} />}
      {!mobile&&<div className="duck-responsive-footer relative z-10 mt-6 flex max-w-[94vw] items-center gap-4 text-[10px] tracking-[0.12em] font-semibold uppercase">
        <span className="duck-responsive-hint hidden text-[#6a817f] md:block">{hint}</span>
        <button onClick={toggleFs}
          className="duck-responsive-fullscreen pointer-events-auto text-[#7c8494] hover:text-[#f4d03f] transition-colors border border-transparent hover:border-[#f4d03f]/40 px-2 py-0.5">
          Pantalla completa
        </button>
      </div>}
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

function toggleFullscreen(engine: GameEngine, after: () => void) {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement) void el.requestFullscreen?.().then(after).catch(() => undefined);
    else void document.exitFullscreen?.().then(after).catch(() => undefined);
    engine.settings.fullscreen = !document.fullscreenElement;
    saveSettings(engine);
  } catch { /* no soportado */ }
}

/** Recordatorio de controles debajo de la partida (solo PC, fuera de pantalla completa). */
function hintFor(engine: GameEngine): string {
  if(engine.state!==GameState.PLAYING)return '';
  if(engine.lastInput==='gamepad')return 'Palanca izquierda: moverte · RT: disparar · B: esquivar · A: usar · Y: objeto · View: mapa · Start: pausa';
  const b=engine.bindings,t=(...k:string[])=>k.map(tecla).join(' ');
  const flechas=[b.shootUp,b.shootLeft,b.shootDown,b.shootRight].join()==='arrowup,arrowleft,arrowdown,arrowright'?'flechas':t(b.shootUp,b.shootLeft,b.shootDown,b.shootRight);
  return `${t(b.moveUp,b.moveLeft,b.moveDown,b.moveRight)}: moverte · Ratón o ${flechas}: disparar · ${t(b.dash)}: esquivar · ${t(b.interact)}: usar · ${t(b.map)}: mapa · ${t(b.pause)}: pausa`;
}
