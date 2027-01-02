/* ============================================================
   MÓDULO 99 · ARRANQUE Y BUCLE PRINCIPAL
   ============================================================ */
/* Pantallas de lista: su contenido no se mete debajo de la cámara del celular */
const EN_ORILLA = [ArsenalScene, SheetScene, BagScene, ShopScene, ForgeScene, BoxScene, NameScene, PauseScene, CodexScene, MapScene, CardScene, OptionsScene, CustomizeScene, StarterScene, CopiesScene, QuestScene, EstiloScene, ParejaScene];
function tick(dt) {
  Clock.t += dt; Clock.frame++;
  for (const o of Clock.timers.slice()) { o.t -= dt; if (o.fn) o.fn(clamp(1 - o.t / o.d, 0, 1)); if (o.t <= 0) { Clock.timers.splice(Clock.timers.indexOf(o), 1); o.r(); } }
  Input.update(dt); Atras.look(); Mando.mira(); const s = top_(); if (s) { s.update?.(dt); if (s.overlay) Parts.update(dt); }
}
function render(dt) {
  const cx = View.cx, W = View.W, H = View.H; cx.imageSmoothingEnabled = false; let i = Scenes.length - 1; while (i > 0 && Scenes[i].overlay) i--; if (i < 0 || !Scenes.length) { box(0, 0, W, H, '#140c18'); Zones = []; }
  for (; i >= 0 && i < Scenes.length; i++) { Zones = []; const s = Scenes[i]; if (EN_ORILLA.some(c => s instanceof c)) View.dentro(() => s.draw(cx, dt)); else s.draw(cx, dt); }
  if (Toast.l.length) Toast.draw(dt); if (Fade.a > 0) { cx.globalAlpha = Math.min(1, Fade.a); box(0, 0, W, H, Fade.c); cx.globalAlpha = 1; }
  View.mostrar();
}
(() => {
  View.init(); Input.init(); loadOpts(); App.init(); Atras.init(); document.getElementById('mute').addEventListener('click', e => { AudioSys.toggle(); e.currentTarget.blur(); });
  let last = performance.now(); const loop = t => { requestAnimationFrame(loop); const dt = clamp(t - last, 0, 50) * Clock.speed; last = t; tick(dt); render(dt); }; requestAnimationFrame(loop);
  /* Al volver a publicar la página, la partida abierta continúa donde estaba */
  const hot = window.claude?.hot; hot?.snapshot?.(() => { if (!worldScene?.map) return {}; const w = worldScene; Object.assign(G, { map: w.map.id, x: w.p.x, y: w.p.y, dir: w.p.dir }); return { save: packSave() }; });
  let on = false; const start = async d => { if (on) return; on = true; Fondos.pide('portada'); Fondos.pide('menu'); await Arte.carga(); for (let i = 0; i < 30 && !Fondos.im.portada.ok; i++) await new Promise(r => setTimeout(r, 50)); gameFlow(d?.save ? readSave(d.save) : null); }; if (hot?.ready) { hot.ready(start); setTimeout(() => start(hot.data), 1200); } else start(hot?.data);
  addEventListener('visibilitychange', () => { if (document.hidden) hideSave(); else Nueva.look(); }); addEventListener('pagehide', hideSave); setInterval(() => Nueva.look(), 18e5);
  addEventListener('visibilitychange', () => { const A = AudioSys.cx; if (!A) return; if (document.hidden) A.suspend().catch(() => { }); else A.resume().catch(() => { }); });
  if (location.hash === '#prueba') window.AF = { newGame, TRAMO, CIMA, FAVOR, ESTELA_T, PREMIO_T, pisoDe, nivelTorre, subeTorre, peleaPiso, ofreceFavores, premioDe, miEstela, torreAbierta, TorreScene, FavorScene, rivalAzar, Hora, Paisaje, LUGAR_S, SUELTO, Vida, Fama, VECINO, MURMULLO, OFICIO, wrap, DECISIONES, Gente, GENTE_Z, FINALES, LUTO, ecos, ending, apoyo, cenaTodos, CineScene, CLAN, LIDER, Clanes, ClanesScene, clanDe, INTOCABLE, QUERIA, trato, destino, EN_GUERRA, errante, paleta, Eventos, llega, RetoScene, retoDelDia, anotaReto, abreReto, peleaReto, REGLAS, ayer, rachaViva,  cine, CineScene, frente, caida, sombraVhorr, barrendero, tormenta, arrullo, rincon, cenaTodos, catorce, CARAS,  ASALTO, PAL, Fondos, BagScene, CopiesScene, TitleScene, EstiloScene, packSave, LEY, LEY_IDS, LEY_SITIO, TYPES, maxLv, nivelDe, nivelLey, preparaPlus, ofrecePlus, segundaForma, tengoLey, leyesMias, daLeyenda, CATACLISMO, traza, GLYPH, conTeclas, magiaFx, triunfoDe, RECIBE, CONJURO, formaDe, baileDe, CUADROS_M, NUMERO, LUGAR, APP_N, fusiona, hacenPareja, empunadas, modoDe, FusionScene, fusionar, TALK, baseStat, Luchador, GOLPES, GESTO, CRUCE, PASOS, bigPerson, armaMano, BattleScene, HAZANAS, Hazanas, HazanasScene, StarterScene, CodexScene, CardScene, OptionsScene, DIFIC, REACCION, ARO, weaponSprite, charSprite, itemIcon, get G() { return G; }, set G(v) { G = v; }, get world() { return worldScene; }, get top() { return top_(); }, Scenes, Clock, View, Input, App, Nueva, Full, Nube, Hoja, Copias, Store, OPTS, dailyDuel, dayKey, QUESTS, Misiones, QuestScene, especie, wrap, hideSave, VERSION, MAPS, TR, WILD, ITEMS, MOVES, FAM_IDS, TYPE_IDS, FIELD, Tiles, RND, AudioSys, Fade, mkWeapon, giveWeapon, addItem, newState, readSave, saveGame, playWorld, run, tick, render, Battle, WorldScene, ForgeScene, ShopScene, BoxScene, ArsenalScene, SheetScene, NameScene, PauseScene, EvolveScene, CreditsScene, MapScene, LearnScene, get zones() { return Zones; }, SONGS, SFX, music, sfx, shopStock, maxHp, gainXp, canEvolve, evolve, repair, dropsFor, xpFor, alive, emblems, PRINCIPAL, paso, objective, renueva, topeMejora, costoMejora, mejorar, DIBUJO, CapituloScene, daOrbe, SUENOS, VHORR, AYUDA, NUEVOS4, SECRETOS3, FINAL, ending, quienes, LLAMA };
})();
