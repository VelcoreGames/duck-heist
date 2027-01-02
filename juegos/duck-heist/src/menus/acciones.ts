// Todo lo que un menú puede hacerle al juego. Las pantallas llaman estas funciones; ninguna
// simula teclas ni cambia el motor por su cuenta.
import { sueltaArma } from '../atraco/armas';
import { compa, escoge, escogido, libre, type Quien } from '../banda/banda';
import {
  beginHeist, buyUpgrade, saveSettings, restoreCurrentRoomMusic, restartCurrentMode, abandonCurrentRun, confirmEndlessReward,
  recycleEndlessRewards, resumeEndlessGame, clearEndlessCheckpoint, resumeHeistGame, clearHeistCheckpoint, confirmSwap, cancelSwap,
  confirmActiveSwap, mejoraEnTaller, selectSwapSlot, adjustSetting, SETTING_ROWS, wardrobeAction, DIFFICULTY_MODES, selectDifficulty, GameState,
  type GameEngine,
} from '../game/engine';
import { initAudio, setMusic, enterPauseMusic, resumePauseMusic, playUiSelect, playUiBack, playUiMove, playUiOpen, playDeny, playQuack, playCoin } from '../game/audio';
import { openFloorMap, closeFloorMap, focusMapDestination } from '../game/floorMap';
import { CONTROL_ROWS, remapBinding } from '../game/controls';
import { beginControlCapture, requestControlReset, cancelControlReset, resetControls } from '../game/controlsUI';
import { refreshDailyRuntime } from '../game/dailyChallenge';
import { META_UPGRADES, SKINS } from '../game/data';
import { amigos, dice, enlaceMio, guardaEnlace, limpiaUsuario } from '../amigos/amigos';
import { limpiaCodigo } from '../juntos/codigo';
import { vePor } from '../movil/atras';
import { actualiza, bajaApk, pospone, type Novedad } from '../movil/novedades';
import type { DatosApp } from '../movil/instalar';
import { abierto, cartel, escogeNivel, nivelVa, ponEstela, tieneEstela, TOPE, yaGano } from '../sebusca/sebusca';
import { equivale, type Lugar } from '../tren/tren';
import { NIVELES, nivelDe } from '../taller/taller';
import { pantallaDe } from './estado';
import { nombre, tecla } from './nombres';
import { DIFICULTAD_DE } from './textos';
import type { DifficultyMode } from '../game/types';
import type { Duelo } from '../marcas/tabla';

export type Estacion = 'atraco' | 'sinfin' | 'diario' | 'mejoras' | 'armario' | 'banda' | 'amigos' | 'coleccion' | 'carrera' | 'ajustes' | 'como';
export type Ajuste = 'muted' | 'master' | 'music' | 'sfx' | 'shake' | 'damageNumbers' | 'fullscreen' | 'brightness' | 'reduceMotion' | 'highContrast' | 'accessPreset';

export type VistaAjustes = 'sonido' | 'pantalla' | 'comodidad' | 'controles' | 'cuenta';
export interface Opciones { refrescar(): void; /** En celular los enlaces se mandan con el menú de compartir. */ movil?: boolean; pantallaCompleta(): void; /** Jugando con amigos: qué hacer cuando alguien confirma que se va. */ deja?(): void; /** Vuelve a buscar si hay versión nueva. */ revisa?(): void }

const BAJANDO = 'Se está descargando. Ábrelo cuando termine y toca Actualizar.';
export const LARGO_CODIGO = 28;
export const limpiarCodigo = (s: string) => s.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, LARGO_CODIGO);

export type Acciones = ReturnType<typeof crearAcciones>;

/** Manda un enlace: con el menú de compartir del celular o, en la computadora, copiándolo. Si no se puede copiar, lo enseña. */
export async function manda(url: string, text: string, listo: string, movil: boolean | undefined, avisar: (t: string, ms?: number) => void) {
  try { if (movil && navigator.share) { await navigator.share({ title: 'Duck Heist', text, url }); return; } await navigator.clipboard.writeText(url); avisar(listo); }
  catch (er) { if ((er as Error).name !== 'AbortError') avisar(url, 8000); }
}

export function crearAcciones(e: GameEngine, op: Opciones) {
  // Ajustes y Cómo jugar se abren desde la guarida o desde la pausa; la banda, desde la guarida o desde el plan. Regresan a donde estabas. Se busca siempre regresa al plan.
  let regreso: GameState = GameState.MENU;
  let avisoTimer = 0;
  const aviso = { texto: '', clave: 0, tono: 'bien' as 'bien' | 'no' };
  /** Lo que no vive en el motor: la pestaña abierta, el compañero y el cartel que estás viendo. `encima` es lo que está abierto sobre Con amigos, el Diario o la sala de espera: `lista`, o `quitar:` o `cara:` y a quién. */
  const vista = { encima: '', ajustes: 'sonido' as VistaAjustes, como: 'receta' as 'controles' | 'receta', banda: 'pollito' as Quien, nivel: 1 };

  /** La versión que ya salió, mientras se pregunta por ella. */
  const novedad = { es: null as Novedad | null };

  const irA = (s: GameState) => {
    const antes = e.state;
    e.state = s; e.mouseDown = false; e.keys = {}; vista.encima = ''; sueltaArma(e);
    e.onStateChange?.(s);
    // Con amigos no hay pausa: el atraco sigue atrás del menú, y su música también.
    if (e.juntos) return;
    if (s === GameState.PLAYING) {
      if (antes !== GameState.PAUSED || !resumePauseMusic()) restoreCurrentRoomMusic(e);
    } else if (s === GameState.PAUSED) enterPauseMusic(equivale(e.map.floorIndex));
    else if (s === GameState.MENU) setMusic('menu');
  };
  const avisar = (texto: string, ms = 2600, tono: 'bien' | 'no' = 'bien') => {
    aviso.texto = texto; aviso.tono = tono; aviso.clave++;
    if (avisoTimer) window.clearTimeout(avisoTimer);
    avisoTimer = texto ? window.setTimeout(() => { aviso.texto = ''; op.refrescar(); }, ms) : 0;
    op.refrescar();
  };
  /** Vas por la marca de alguien: el plan sale ya puesto como la suya. Si hay un atraco guardado, espera a que empieces otro. */
  let puesto: { dif: DifficultyMode; lugar?: Lugar; nivel: number } | null = null;
  const aDificultad = () => {
    const p = puesto; puesto = null;
    e.difficultyIndex = Math.max(0, DIFFICULTY_MODES.indexOf(p?.dif ?? e.difficulty));
    if (p?.lugar) e.lugar = p.lugar; if (p && e.pendingMode === 'heist') escogeNivel(e, p.nivel);
    irA(GameState.DIFFICULTY);
  };
  const aGuarida = () => { e.menuIndex = 0; e.pendingMode = 'heist'; irA(GameState.MENU); };
  const confirmar = (kind: NonNullable<GameEngine['confirmKind']>) => {
    e.confirmKind = kind; e.confirmIndex = 1; e.confirmReturnState = e.state; playUiSelect(); irA(GameState.CONFIRM);
  };
  const cancelar = () => {
    const back = e.confirmReturnState, n = e.confirmKind === 'version' ? novedad.es : null; if (n) pospone(n);
    e.confirmKind = null; e.confirmIndex = 1; playUiBack(); irA(back); if (n) op.revisa?.();
  };
  const seguir = () => { playUiSelect(); irA(GameState.PLAYING); };

  const abrir = (que: Estacion, con: typeof puesto = null) => {
    playUiSelect(); initAudio(); regreso = GameState.MENU; puesto = con;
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
      case 'amigos': irA(GameState.FRIENDS); break;
      case 'coleccion': irA(GameState.COLLECTION); break;
      case 'carrera': e.careerTab = 0; irA(GameState.CAREER); break;
      case 'ajustes': e.settingsIndex = 0; vista.ajustes = 'sonido'; irA(GameState.SETTINGS); break;
      case 'como': vista.como = 'receta'; irA(GameState.HOW_TO_PLAY); break;
    }
  };

  return {
    aviso, avisar, vista, irA, abrir, seguir, confirmar, cancelar, aGuarida, novedad,
    /** Ya salió otra versión: lo pregunta sobre la guarida. */
    salioOtra(n: Novedad) { novedad.es = n; confirmar('version'); },
    bajarApp(a: DatosApp) { playUiSelect(); bajaApk(a); avisar(BAJANDO, 6000); },
    pantallaCompleta: op.pantallaCompleta,
    /** Desde dónde se abrió la pantalla actual. */
    desdePausa: () => regreso === GameState.PAUSED,

    // ---- con amigos
    /** La sala es otra dirección del mismo juego. `invita`: a quién avisarle en cuanto esté abierta. */
    abrirSala(invita = '') { playUiSelect(); vePor(`${location.pathname}?juntos&abre${invita ? `&invita=${invita}` : ''}`); },
    entrarSala(t: string): boolean {
      const c = limpiaCodigo(t); if (!c) { playDeny(); avisar('El código tiene 5 letras y números. Revísalo con tu amigo.', 3200, 'no'); return false; }
      playUiSelect(); vePor(`${location.pathname}?juntos=${c}&ya`); return true;
    },
    ver(encima: string) { playUiOpen(); vista.encima = encima; op.refrescar(); },
    async agregar(t: string): Promise<boolean> {
      const u = limpiaUsuario(t); if (!u) { playDeny(); avisar('Escribe su usuario tal como sale en su cuenta: letras, números o _.', 3600, 'no'); return false; }
      playUiSelect(); guardaEnlace(''); const r = await amigos.pedir(u); avisar(dice(r.code, u), 3600, r.ok ? 'bien' : 'no'); return r.ok;
    },
    async contestar(u: string, si: boolean) { (si ? playUiSelect : playUiBack)(); const r = await amigos.contestar(u, si); if (!r.ok) avisar(dice(r.code, u), 3200, 'no'); else if (si) avisar(dice('amigos', u)); },
    async quitarAmigo(u: string) { playUiBack(); vista.encima = ''; op.refrescar(); const r = await amigos.quitar(u); if (!r.ok && r.code !== 'no_hay') avisar(dice(r.code, u), 3200, 'no'); },
    async invitar(u: string, codigo: string) {
      playUiSelect(); const esta = amigos.lista.amigos.find(q => q.u === u)?.haciendo, r = await amigos.invitar(u, codigo);
      avisar(!r.ok ? dice(r.code, u) : esta ? `Le avisamos a ${u}.` : `${u} no está conectado. Lo verá si entra en los próximos 10 minutos.`, 3600, r.ok ? 'bien' : 'no');
    },
    /** Entra a la sala de quien te invitó, o dice que ahora no. */
    async contestarInvitacion(u: string, si: boolean) {
      (si ? playUiSelect : playUiBack)(); const r = await amigos.invitacion(u, si);
      if (si && r.ok && r.codigo) vePor(`${location.pathname}?juntos=${r.codigo}&ya`); else if (si) avisar(dice(r.code, u), 3600, 'no');
    },
    async mandarMiEnlace(yo: string) { playUiSelect(); await manda(enlaceMio(yo), 'Agrégame en Duck Heist.', 'Enlace copiado. Quien lo abra te puede agregar.', op.movil, avisar); },
    noAgregar() { playUiBack(); guardaEnlace(''); op.refrescar(); },

    // ---- plan
    elegirLugar(l: Lugar) { if (e.lugar !== l) { e.lugar = l; playUiMove(); } op.refrescar(); },
    elegirDificultad(i: number): boolean {
      if (DIFFICULTY_MODES[i] === 'mad' && !e.madUnlocked) { playDeny(); avisar('Termina un atraco en cualquier dificultad para abrirlo.', 2600, 'no'); return false; }
      e.difficultyIndex = i; if (e.pendingMode === 'heist') escogeNivel(e, 0); playUiMove(); op.refrescar(); return true;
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
      avisar('Ese atraco guardado ya no se pudo abrir. Empieza uno nuevo.', 4200, 'no');
    },
    empezarOtro() { confirmar(e.pendingMode === 'heist' ? 'new_heist' : 'new_endless'); },
    aceptarConfirmacion() {
      const kind = e.confirmKind; e.confirmKind = null; e.confirmIndex = 1; playUiSelect();
      if (kind === 'quit' && op.deja) { op.deja(); return; }
      if (kind === 'version') { const n = novedad.es!; irA(GameState.MENU); actualiza(n); if (n.tipo === 'app') avisar(BAJANDO, 6000); return; }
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
      if (!libre(e, id)) { playDeny(); avisar(`${c.nombre} sigue en una celda del piso ${c.piso! + 1}. Busca su celda en un atraco.`, 2600, 'no'); return false; }
      escoge(e, id); playUiSelect(); avisar(`Listo: entra ${c.nombre}.`); if (regreso === GameState.DIFFICULTY) irA(regreso); return true;
    },

    /** Abre el modo de esa marca con su dificultad, su lugar y su nivel. Un atraco guardado se queda como está: lo dice y te deja escoger. */
    irPorMarca(d: Duelo) {
      if (d.id === 'diario') { abrir('diario'); return; }
      const cerrada = d.dif === 'mad' && !e.madUnlocked, dif = cerrada ? 'hard' : d.dif, nivel = d.id === 'sebusca' ? Math.min(Math.max(1, d.nivel), abierto(e)) : 0;
      abrir(d.id === 'sinfin' ? 'sinfin' : 'atraco', { dif: nivel ? 'normal' : dif, nivel, lugar: d.id === 'banco' || d.id === 'tren' ? d.id : undefined });
      if (e.state === GameState.ENDLESS_RESUME) avisar(`Tienes un atraco guardado. Si empiezas otro, sale ya en ${nivel ? `el nivel ${nivel}` : DIFICULTAD_DE[dif]}.`, 4600);
      else if (cerrada) avisar('Loco por el pan sigue cerrado. Termina un atraco para abrirlo.', 3600, 'no');
      else if (d.id === 'sebusca' && !nivel) avisar('Se busca se abre cuando termines un atraco.', 3600, 'no');
      else if (nivel && nivel < d.nivel) avisar(`Te toca el nivel ${nivel}. Gánalo para acercarte.`, 3600);
    },

    // ---- se busca
    /** Abre en el nivel con el que vas o, si no llevas, en el que te falta. */
    abrirSeBusca() { if (!yaGano(e) || e.pendingMode !== 'heist') return; playUiSelect(); vista.nivel = nivelVa(e) || abierto(e); irA(GameState.WANTED); },
    verNivel(n: number) { if (vista.nivel !== n && n >= 1 && n <= TOPE) { vista.nivel = n; op.refrescar(); } },
    irPorNivel(n: number): boolean {
      if (n > abierto(e)) { playDeny(); avisar(`Gana el nivel ${n - 1} para abrir este.`, 2600, 'no'); return false; }
      escogeNivel(e, n); playUiSelect(); irA(GameState.DIFFICULTY); return true;
    },
    usarEstela(n: number) {
      const q = cartel(n)!.estela; if (!tieneEstela(e, q.id)) { playDeny(); avisar(`Gana el nivel ${n} para usar esta estela.`, 2600, 'no'); return; }
      const quita = e.seBusca.estela === q.id; ponEstela(e, quita ? null : q.id); playUiSelect(); avisar(quita ? 'Vuelves al esquive de siempre.' : `Listo: ${q.nombre.toLowerCase()} al esquivar.`);
    },

    // ---- guarida
    verMejora(i: number) { if (e.upgradeIndex !== i) { e.upgradeIndex = i; op.refrescar(); } },
    hornear(i: number) {
      const u = META_UPGRADES[i], antes = e.metaLevels[u.id] ?? 0; e.upgradeIndex = i; buyUpgrade(e, i);
      if ((e.metaLevels[u.id] ?? 0) > antes) { playCoin(); avisar(`${nombre(u.name)} subió a nivel ${antes + 1}.`); } else op.refrescar();
    },
    /** Del aviso de la guarida: a la hoja de logros, o solo cerrarlo. */
    avisoLogros(ver: boolean) { if (e.logrosNuevos) e.logrosNuevos.avisa = false; if (ver) { abrir('carrera'); e.careerTab = 5; op.refrescar(); } else { playUiBack(); op.refrescar(); } },
    verAspecto(i: number) { if (e.wardrobeIndex !== i) { e.wardrobeIndex = i; op.refrescar(); } },
    usarAspecto() {
      const s = SKINS[e.wardrobeIndex], era = e.equippedSkin, tuyo = e.unlockedSkins.includes(s.id); wardrobeAction(e); if (s.gana && !tuyo) { avisar(s.gana, 3600, 'no'); return; }
      if (e.equippedSkin !== era || (!tuyo && e.unlockedSkins.includes(s.id))) avisar(tuyo ? `Te pusiste ${nombre(s.name)}.` : `${nombre(s.name)} ya es tuyo.`); else op.refrescar();
    },
    /** Lo último que cambió en Ajustes: el escenario lo dice y lo enseña. */
    ultimoAjuste: { clave: null as Ajuste | null, vez: 0 },
    ajustar(clave: Ajuste, dir: number) {
      this.ultimoAjuste.clave = clave; this.ultimoAjuste.vez++;
      if (clave === 'fullscreen') { playUiSelect(); op.pantallaCompleta(); }
      else adjustSetting(e, SETTING_ROWS.findIndex(r => r.key === clave), dir);
      this.suena(clave); op.refrescar();
    },
    /** Al arrastrar una barra: `n` es el cuadro donde quedó. */
    fijar(clave: 'master' | 'music' | 'sfx' | 'shake' | 'brightness', n: number) {
      this.ultimoAjuste.clave = clave; this.ultimoAjuste.vez++;
      e.settings[clave] = clave === 'shake' ? n / 2 : clave === 'brightness' ? Math.round((.6 + n / 10) * 10) / 10 : n / 10;
      saveSettings(e); playUiMove(); this.suena(clave); op.refrescar();
    },
    /** Mover un volumen con el juego callado lo vuelve a prender; los efectos se prueban con un cuac. */
    suena(clave: Ajuste) {
      if (clave !== 'master' && clave !== 'music' && clave !== 'sfx' && clave !== 'muted') return;
      if (clave !== 'muted' && e.settings.muted) { e.settings.muted = false; saveSettings(e); }
      if (clave !== 'music' && !e.settings.muted) playQuack(0);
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
      if (k === 'f') { playDeny(); avisar('La F siempre es pantalla completa. Elige otra tecla.', 2600, 'no'); return; }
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
    comoDesdePausa() { playUiSelect(); vista.como = 'receta'; regreso = GameState.PAUSED; irA(GameState.HOW_TO_PLAY); },
    verSala(id: string) { if (e.mapView.selected !== id) { e.mapView.selected = id; e.mapView.gpsTarget = null; op.refrescar(); } },
    irAlAcceso(tipo: 'shop' | 'boss' | 'stairs') {
      e.mapView.gpsTarget = null; focusMapDestination(e, tipo);
      if (e.mapView.gpsTarget) { playUiMove(); op.refrescar(); } else { playDeny(); avisar(`Todavía no encuentras ${{ shop: 'la tienda', boss: 'al jefe', stairs: 'las escaleras' }[tipo]}.`, 2600, 'no'); }
    },

    // ---- a mitad del combate
    dejarArma(slot: number) { selectSwapSlot(e, slot); confirmSwap(e); op.refrescar(); },
    cambiarActivo() { confirmActiveSwap(e); op.refrescar(); },
    noCambiar() { cancelSwap(e); op.refrescar(); },
    /** En la mesa del taller. El último nivel no se cobra hasta escoger el cambio. */
    mejorarArma(slot: number) { const w = e.player.weapons[slot]; if (e.taller && w && nivelDe(w) + 1 === NIVELES) { e.taller.elige = slot; playUiOpen(); } else mejoraEnTaller(e, slot); op.refrescar(); },
    ponerCambio(k: number) { if (e.taller?.elige !== undefined) mejoraEnTaller(e, e.taller.elige, k); op.refrescar(); },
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
      if (vista.encima) { vista.encima = ''; playUiBack(); op.refrescar(); return; }
      if (e.controlCapture) { e.controlCapture = false; playUiBack(); op.refrescar(); return; }
      if (e.controlResetConfirm) { cancelControlReset(e); playUiBack(); op.refrescar(); return; }
      const p = pantallaDe(e);
      if (e.state === GameState.CONFIRM) { cancelar(); return; }
      if (p === 'taller' && e.taller?.elige !== undefined) { e.taller.elige = undefined; playUiBack(); op.refrescar(); return; }
      if (p === 'taller') playUiBack();
      if (p === 'arma' || p === 'activo' || p === 'taller') { cancelSwap(e); op.refrescar(); return; }
      switch (p) {
        case 'recompensa': confirmar('quit'); return;
        case 'mapa': closeFloorMap(e); return;
        case 'pausa': playUiBack(); irA(GameState.PLAYING); return;
        case 'llevo': playUiBack(); irA(GameState.PAUSED); return;
        case 'ajustes': case 'como': playUiBack(); irA(regreso); return;
        case 'banda': playUiBack(); if (regreso === GameState.DIFFICULTY) irA(regreso); else aGuarida(); return;
        case 'sebusca': playUiBack(); irA(GameState.DIFFICULTY); return;
        case 'guarida': case null: return;
        default: playUiBack(); aGuarida();
      }
    },
  };
}
