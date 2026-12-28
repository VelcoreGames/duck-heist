// Todo lo que un menú puede hacerle al juego. Las pantallas llaman estas funciones; ninguna
// simula teclas ni cambia el motor por su cuenta.
import { sueltaArma } from '../atraco/armas';
import { compa, escoge, escogido, libre, type Quien } from '../banda/banda';
import {
  beginHeist, buyUpgrade, saveSettings, restoreCurrentRoomMusic, restartCurrentMode, abandonCurrentRun, confirmEndlessReward,
  recycleEndlessRewards, resumeEndlessGame, clearEndlessCheckpoint, resumeHeistGame, clearHeistCheckpoint, confirmSwap, cancelSwap,
  confirmActiveSwap, selectSwapSlot, adjustSetting, SETTING_ROWS, wardrobeAction, DIFFICULTY_MODES, selectDifficulty, GameState,
  type GameEngine,
} from '../game/engine';
import { initAudio, setMusic, enterPauseMusic, resumePauseMusic, playUiSelect, playUiBack, playUiMove, playDeny } from '../game/audio';
import { openFloorMap, closeFloorMap, focusMapDestination } from '../game/floorMap';
import { CONTROL_ROWS, remapBinding } from '../game/controls';
import { beginControlCapture, requestControlReset, cancelControlReset, resetControls } from '../game/controlsUI';
import { refreshDailyRuntime } from '../game/dailyChallenge';
import { SKINS } from '../game/data';
import { pantallaDe } from './estado';
import { nombre, tecla } from './nombres';

export type Estacion = 'atraco' | 'sinfin' | 'diario' | 'mejoras' | 'armario' | 'banda' | 'coleccion' | 'carrera' | 'ajustes' | 'como';
export type Ajuste = 'muted' | 'master' | 'music' | 'sfx' | 'shake' | 'damageNumbers' | 'fullscreen' | 'brightness' | 'reduceMotion' | 'highContrast' | 'accessPreset';

export type VistaAjustes = 'sonido' | 'pantalla' | 'comodidad' | 'controles' | 'cuenta';
export interface Opciones { refrescar(): void; pantallaCompleta(): void }

export const LARGO_CODIGO = 28;
export const limpiarCodigo = (s: string) => s.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, LARGO_CODIGO);

export type Acciones = ReturnType<typeof crearAcciones>;

export function crearAcciones(e: GameEngine, op: Opciones) {
  // Ajustes y Cómo jugar se abren desde la guarida o desde la pausa; la banda, desde la guarida o desde el plan. Regresan a donde estabas.
  let regreso: GameState = GameState.MENU;
  let avisoTimer = 0;
  const aviso = { texto: '', clave: 0 };
  /** Lo que no vive en el motor: la pestaña abierta y el compañero que estás viendo. */
  const vista = { ajustes: 'sonido' as VistaAjustes, como: 'controles' as 'controles' | 'receta', banda: 'pollito' as Quien };

  const irA = (s: GameState) => {
    const antes = e.state;
    e.state = s; e.mouseDown = false; e.keys = {}; sueltaArma(e);
    e.onStateChange?.(s);
    if (s === GameState.PLAYING) {
      if (antes !== GameState.PAUSED || !resumePauseMusic()) restoreCurrentRoomMusic(e);
    } else if (s === GameState.PAUSED) enterPauseMusic(e.map.floorIndex);
    else if (s === GameState.MENU) setMusic('menu');
  };
  const avisar = (texto: string, ms = 2600) => {
    aviso.texto = texto; aviso.clave++;
    if (avisoTimer) window.clearTimeout(avisoTimer);
    avisoTimer = texto ? window.setTimeout(() => { aviso.texto = ''; op.refrescar(); }, ms) : 0;
    op.refrescar();
  };
  const aDificultad = () => {
    e.difficultyIndex = Math.max(0, DIFFICULTY_MODES.indexOf(e.difficulty));
    irA(GameState.DIFFICULTY);
  };
  const aGuarida = () => { e.menuIndex = 0; e.pendingMode = 'heist'; irA(GameState.MENU); };
  const confirmar = (kind: NonNullable<GameEngine['confirmKind']>) => {
    e.confirmKind = kind; e.confirmIndex = 1; e.confirmReturnState = e.state; playUiSelect(); irA(GameState.CONFIRM);
  };
  const cancelar = () => {
    const back = e.confirmReturnState;
    e.confirmKind = null; e.confirmIndex = 1; playUiBack(); irA(back);
  };
  const seguir = () => { playUiSelect(); irA(GameState.PLAYING); };

  const abrir = (que: Estacion) => {
    playUiSelect(); initAudio(); regreso = GameState.MENU;
    switch (que) {
      case 'atraco':
        e.pendingMode = 'heist';
        if (e.heistCheckpointFloor > 0) { e.endlessResumeIndex = 0; irA(GameState.ENDLESS_RESUME); } else aDificultad();
        break;
      case 'sinfin':
        e.pendingMode = 'endless';
        if (e.endlessCheckpointRound > 0) { e.endlessResumeIndex = 0; irA(GameState.ENDLESS_RESUME); } else aDificultad();
        break;
      case 'diario': refreshDailyRuntime(e); e.pendingMode = 'daily'; irA(GameState.DAILY_BRIEF); break;
      case 'mejoras': e.upgradeIndex = 0; irA(GameState.UPGRADES); break;
      case 'armario': e.wardrobeIndex = Math.max(0, SKINS.findIndex(s => s.id === e.equippedSkin)); irA(GameState.WARDROBE); break;
      case 'banda': vista.banda = escogido(e); irA(GameState.CREW); break;
      case 'coleccion': irA(GameState.COLLECTION); break;
      case 'carrera': e.careerTab = 0; irA(GameState.CAREER); break;
      case 'ajustes': e.settingsIndex = 0; vista.ajustes = 'sonido'; irA(GameState.SETTINGS); break;
      case 'como': vista.como = 'controles'; irA(GameState.HOW_TO_PLAY); break;
    }
  };

  return {
    aviso, avisar, vista, irA, abrir, seguir, confirmar, cancelar, aGuarida,
    pantallaCompleta: op.pantallaCompleta,
    /** Desde dónde se abrió la pantalla actual. */
    desdePausa: () => regreso === GameState.PAUSED,

    // ---- plan
    elegirDificultad(i: number): boolean {
      if (DIFFICULTY_MODES[i] === 'mad' && !e.madUnlocked) { playDeny(); avisar('Termina un atraco para abrirlo.'); return false; }
      e.difficultyIndex = i; playUiMove(); op.refrescar(); return true;
    },
    entrar() {
      if (e.pendingMode === 'daily') { playUiSelect(); beginHeist(e); return; }
      if (selectDifficulty(e, e.difficultyIndex)) { playUiSelect(); beginHeist(e); }
    },
    codigo(s: string) { e.seedInput = limpiarCodigo(s); op.refrescar(); },
    retomar() {
      const atraco = e.pendingMode === 'heist';
      playUiSelect();
      if (atraco ? resumeHeistGame(e) : resumeEndlessGame(e)) return;
      if (atraco) clearHeistCheckpoint(e); else clearEndlessCheckpoint(e);
      aDificultad();
      avisar('Ese atraco guardado ya no se pudo abrir. Empieza uno nuevo.', 4200);
    },
    empezarOtro() { confirmar(e.pendingMode === 'heist' ? 'new_heist' : 'new_endless'); },
    aceptarConfirmacion() {
      const kind = e.confirmKind; e.confirmKind = null; e.confirmIndex = 1; playUiSelect();
      if (kind === 'restart') restartCurrentMode(e);
      else if (kind === 'quit') { abandonCurrentRun(e); aGuarida(); }
      else if (kind === 'new_endless') { clearEndlessCheckpoint(e); aDificultad(); }
      else if (kind === 'new_heist') { clearHeistCheckpoint(e); e.pendingMode = 'heist'; aDificultad(); }
    },

    // ---- la banda
    bandaDesdePlan() { playUiSelect(); regreso = GameState.DIFFICULTY; vista.banda = escogido(e); irA(GameState.CREW); },
    verCompa(id: Quien) { if (vista.banda !== id) { vista.banda = id; op.refrescar(); } },
    /** A quien sigue en su celda no se le puede escoger: lo dice y todo queda igual. Desde el plan, escoger regresa al plan. */
    escogerCompa(id: Quien): boolean {
      const c = compa(id);
      if (!libre(e, id)) { playDeny(); avisar(`${c.nombre} sigue en una celda del piso ${c.piso! + 1}.`); return false; }
      escoge(e, id); playUiSelect(); if (regreso === GameState.DIFFICULTY) irA(regreso); else op.refrescar(); return true;
    },

    // ---- guarida
    hornear(i: number) { e.upgradeIndex = i; buyUpgrade(e, i); op.refrescar(); },
    verAspecto(i: number) { if (e.wardrobeIndex !== i) { e.wardrobeIndex = i; op.refrescar(); } },
    usarAspecto() { wardrobeAction(e); op.refrescar(); },
    ajustar(clave: Ajuste, dir: number) {
      if (clave === 'fullscreen') { playUiSelect(); op.pantallaCompleta(); }
      else adjustSetting(e, SETTING_ROWS.findIndex(r => r.key === clave), dir);
      op.refrescar();
    },
    /** Controles es un estado propio del motor; las demás pestañas viven dentro de Ajustes. */
    verAjustes(v: VistaAjustes) {
      e.controlCapture = false; e.controlResetConfirm = false; e.controlIndex = 0; vista.ajustes = v;
      const s = v === 'controles' ? GameState.CONTROLS : GameState.SETTINGS;
      if (e.state !== s) irA(s); else op.refrescar();
    },
    verComo(v: 'controles' | 'receta') { vista.como = v; op.refrescar(); },
    capturar(i: number) { beginControlCapture(e, i); playUiSelect(); op.refrescar(); },
    cancelarCaptura() { e.controlCapture = false; playUiBack(); op.refrescar(); },
    asignar(k: string) {
      if (k === 'f') { playDeny(); avisar('La F siempre es pantalla completa. Elige otra tecla.'); return; }
      const fila = CONTROL_ROWS[e.controlIndex]; if (!fila) return;
      const antes = e.bindings[fila.id], otra = CONTROL_ROWS.find(r => r.id !== fila.id && e.bindings[r.id] === k);
      remapBinding(e.bindings, fila.id, k); e.controlCapture = false; saveSettings(e); playUiSelect();
      avisar(otra ? `“${nombre(otra.label)}” usaba ${tecla(k)}. Ahora usa ${tecla(antes)}.` : `Listo: ${nombre(fila.label).toLowerCase()} con ${tecla(k)}.`, 3600);
    },
    pedirControlesDeSiempre() { requestControlReset(e); playUiSelect(); op.refrescar(); },
    cancelarControlesDeSiempre() { cancelControlReset(e); playUiBack(); op.refrescar(); },
    controlesDeSiempre() { resetControls(e); saveSettings(e); playUiSelect(); avisar('Los controles volvieron a los de siempre.'); },

    // ---- pausa
    mapa() { if (e.gameMode !== 'endless') openFloorMap(e); },
    loQueLlevo() { e.runInfoTab = 0; playUiSelect(); irA(GameState.RUN_INFO); },
    ajustesDesdePausa() { playUiSelect(); e.settingsIndex = 0; vista.ajustes = 'sonido'; regreso = GameState.PAUSED; irA(GameState.SETTINGS); },
    comoDesdePausa() { playUiSelect(); vista.como = 'controles'; regreso = GameState.PAUSED; irA(GameState.HOW_TO_PLAY); },
    verSala(id: string) { if (e.mapView.selected !== id) { e.mapView.selected = id; e.mapView.gpsTarget = null; op.refrescar(); } },
    irAlAcceso(tipo: 'shop' | 'boss' | 'stairs') { playUiMove(); focusMapDestination(e, tipo); op.refrescar(); },

    // ---- a mitad del combate
    dejarArma(slot: number) { selectSwapSlot(e, slot); confirmSwap(e); op.refrescar(); },
    cambiarActivo() { confirmActiveSwap(e); op.refrescar(); },
    noCambiar() { cancelSwap(e); op.refrescar(); },
    tomarRecompensa(i: number) {
      if (e.endless.marketOpen) e.endless.marketIndex = i; else e.endless.rewardIndex = i;
      confirmEndlessReward(e); op.refrescar();
    },
    cambiarRecompensa() { recycleEndlessRewards(e); op.refrescar(); },

    // ---- al terminar
    otroAtraco() { playUiSelect(); restartCurrentMode(e); },
    terminar() { playUiSelect(); aGuarida(); },

    /** Esc, B del control y el botón Volver: regresa un paso desde donde estés. */
    volver() {
      if (e.controlCapture) { e.controlCapture = false; playUiBack(); op.refrescar(); return; }
      if (e.controlResetConfirm) { cancelControlReset(e); playUiBack(); op.refrescar(); return; }
      const p = pantallaDe(e);
      if (e.state === GameState.CONFIRM) { cancelar(); return; }
      if (p === 'arma' || p === 'activo') { cancelSwap(e); op.refrescar(); return; }
      switch (p) {
        case 'recompensa': confirmar('quit'); return;
        case 'mapa': closeFloorMap(e); return;
        case 'pausa': playUiBack(); irA(GameState.PLAYING); return;
        case 'llevo': playUiBack(); irA(GameState.PAUSED); return;
        case 'ajustes': case 'como': playUiBack(); irA(regreso); return;
        case 'banda': playUiBack(); if (regreso === GameState.DIFFICULTY) irA(regreso); else aGuarida(); return;
        case 'guarida': case null: return;
        default: playUiBack(); aGuarida();
      }
    },
  };
}
