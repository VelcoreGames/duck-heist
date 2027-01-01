// Revisa el sonido con el motor de verdad: que nada se quede mudo, que la banda no desafine ni se atrase, y que volúmenes, silencio y pausa cumplan.
// Solo se carga con ?auditoria=1&sonido=1; no viaja con el juego normal.
import * as A from '../game/audio';
import { WEAPONS } from '../game/data';
import { CANCIONES, TEMAS, type Tema } from './canciones';
import { banda, efectos, prepara, TONOS, type Efecto } from './cinta';
import { aireDeAhora, cuantosSuenan } from './efectos';
import { consola, modoPrueba } from './mezcla';
import { obraDe, pulsa, sonando, Tocada } from './musica';
import { compone } from './partitura';

const duerme = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Lo más fuerte que marca el medidor durante un rato: un solo vistazo puede caer entre dos notas. */
const escucha = async (r: 'music' | 'sfx', ms: number) => { let m = 0; for (const h = performance.now() + ms; performance.now() < h; await duerme(16)) m = Math.max(m, A.nivelAudio(r)); return m; };
/** Hasta dónde llega cada instrumento sin sonar a caricatura. */
const ALCANCE: Record<string, [number, number]> = { vibra: [53, 89], sordina: [52, 85], sax: [44, 82], clarinete: [50, 87], flauta: [60, 92], acordeon: [50, 85], guitarra: [40, 84], electrica: [33, 84], pizz: [38, 84], marimba: [45, 84], celesta: [60, 98], piano: [28, 88], metales: [44, 85], trombon: [33, 66], tuba: [22, 52], cuerdas: [40, 87], coro: [43, 82], organo: [43, 86], rhodes: [43, 84], contrabajo: [24, 54], bajo: [24, 56], timbal: [30, 52], apagada: [36, 74] };

let una: ReturnType<typeof revisa> | null = null;
/** Solo hay una bocina: aunque la pidan dos veces, la revisión corre una. */
export const revisarSonido = () => una ??= revisa();
async function revisa() {
  const r = { passed: 0, failures: [] as string[] }, ok = (si: unknown, que: string) => { if (si) r.passed++; else r.failures.push(que); };
  modoPrueba(false); A.setVolumes(.8, .35, .85); A.initAudio(); await prepara();
  ok(efectos.audio && banda.audio, 'las dos cintas bajan y se abren'); if (!efectos.audio || !banda.audio) return r;
  for (const c of [efectos, banda]) { ok(c.corrido > -.02 && c.corrido < .12, `el arranque de la cinta se encontró (${c.corrido.toFixed(4)})`); for (const [k, l] of Object.entries(c.clips)) for (const [a, d] of l) ok(a + d + c.corrido <= c.audio!.duration && d > .03, `${k} cabe en su cinta`); }
  // --- Cada pedazo de las cintas trae sonido, no truena y empieza a tiempo
  const pico = (b: AudioBuffer, a: number, d: number) => { const x = b.getChannelData(0), s = b.sampleRate; let p = 0; for (let i = Math.floor(a * s); i < (a + d) * s; i++) p = Math.max(p, Math.abs(x[i])); return p; };
  for (const c of [efectos, banda]) for (const [k, l] of Object.entries(c.clips)) for (const [a, d] of l) { const p = pico(c.audio!, a + c.corrido, d); ok(p > .03 && p < 1.05, `${k} suena y no truena (${p.toFixed(2)})`); /* un arma de cerca truena cuando cae el golpe, no al soltarlo */ const cae = (WEAPONS[k.slice(5)]?.cerca?.tarda ?? 0) / 60; if (/^arma_|^malo_|^golpe|^ui_|^moneda$/.test(k)) ok(pico(c.audio!, a + c.corrido, cae + .045) > p * .3, `${k} responde en seguida`); }

  // --- Todo lo que el juego pide, suena
  const c = consola()!; await c.ctx.resume(); ok(c.ctx.state === 'running', 'el sonido arranca'); A.setMusic('off');
  const pide = async (que: string, hace: () => void, claves: Efecto | Efecto[]) => { const l = [claves].flat(), antes = l.map(k => cuantosSuenan(k)); A.initAudio(); hace(); ok(l.every((k, i) => cuantosSuenan(k) > antes[i]), `${que} suena`); await duerme(6); };
  const armas = Object.keys(WEAPONS); for (const id of new Set(armas)) await pide(`disparar ${id}`, () => A.playShoot(id, 100), `arma_${id}` as Efecto);
  for (const [t, k] of [['enemy_bullet', 'malo_bala'], ['buckshot', 'malo_escopeta'], ['coin_proj', 'malo_moneda'], ['drone_shot', 'malo_rayo'], ['dough_ball', 'malo_masa'], ['toast', 'malo_plato'], ['pluma_buho', 'malo_pluma'], ['otra', 'malo_bala']] as [string, Efecto][]) { await duerme(t === 'otra' ? 80 : 0); await pide(`el guardia que tira ${t}`, () => A.playEnemyShot(t, 300), k); }
  await pide('el francotirador', () => A.playEnemyShot('enemy_bullet', 10, true), 'malo_lejos');
  for (const [m, k] of [['light', 'rompe_ligero'], ['wood', 'rompe_madera'], ['metal', 'rompe_metal'], ['structural', 'rompe_piedra'], ['glass', 'rompe_vidrio']] as [string, Efecto][]) await pide(`romper ${m}`, () => A.playBreak(m, 200), k);
  const todo: [string, () => void, Efecto | Efecto[]][] = [
    ['cuac', () => A.playQuack(1), 'cuac'], ['cuac listo', A.playQuackReady, 'cuac_listo'], ['correr', () => A.playDash(), 'brinco'], ['correr listo', A.playDashReady, 'brinco_listo'], ['golpe', () => A.playHit(5), 'golpe'], ['golpe a jefe', () => A.playBossHit(5), 'golpe_jefe'], ['metal', () => A.playMetal(5), 'metal'], ['escudo', () => A.playShield(5), 'escudo'], ['crítico', () => A.playCritical(5), 'critico'],
    ['pared', () => A.playWallHit(5), 'pared'], ['rebote', () => A.playBounce(5), 'rebote'], ['regresa', () => A.playReturn(5), 'regresa'], ['cae', () => A.playEnemyDeath(5), 'cae'], ['cae máquina', () => A.playEnemyDeath(5, true), 'cae_maquina'], ['explosión', () => A.playExplosion(5), 'truena'], ['explosión chica', () => A.playExplosion(5, 'chica'), 'truena_chica'], ['explosión grande', () => A.playExplosion(5, 'grande'), 'truena_grande'], ['palomitas', () => A.playPop(5), 'palomitas'],
    ['te pegan', A.playHurt, 'herido'], ['corazón', A.playHeartbeat, 'corazon'], ['recoger', A.playPickup, 'recoge'], ['llave', A.playKey, 'llave'], ['moneda', A.playCoin, 'moneda'], ['monedas', A.playCoins, 'monedas'], ['curar', A.playHeal, 'cura'], ['equipar', A.playEquip, 'equipa'], ['cambiar de arma', A.playWeaponSwap, 'cambia_arma'], ['aventar', () => A.playThrow(5), 'tira'], ['no se puede', A.playDeny, 'niega'],
    ['escalera', A.playStairs, 'escalera'], ['puerta cierra', A.playDoorLock, 'puerta_cierra'], ['puerta abre', A.playDoorUnlock, 'puerta_abre'], ['puerta dorada', () => A.playDoorStyle('gold'), 'puerta_dorada'], ['puerta verde', () => A.playDoorStyle('green'), 'puerta_verde'], ['puerta normal', () => A.playDoorStyle('silver'), 'puerta_pasa'], ['camioneta', A.playVan, 'camioneta'],
    ['bóveda motor', () => A.playVaultIntroCue('motor'), 'motor'], ['bóveda cerrojos', () => A.playVaultIntroCue('unlock'), 'cerrojos'], ['bóveda revela', () => A.playVaultIntroCue('reveal'), 'revela'], ['bóveda lista', () => A.playVaultIntroCue('ready'), 'autoriza'], ['rugido', A.playBossRoar, 'ruge'], ['fase mini', () => A.playBossPhase('mini'), 'fase_mini'], ['fase sub', () => A.playBossPhase('sub'), 'fase_sub'], ['fase jefe', () => A.playBossPhase('boss'), 'fase_jefe'], ['módulo', () => A.playBossPart(5), 'modulo'],
    ['te apuntan', () => A.playDanger('aim'), 'aviso_mira'], ['va a embestir', () => A.playDanger('charge'), 'aviso_carga'], ['cámara', () => A.playDanger('camera'), 'aviso_camara'], ['llegan guardias', A.playGuards, 'guardias_llegan'], ['mover', A.playUiMove, 'ui_mueve'], ['elegir', A.playUiSelect, 'ui_elige'], ['regresar', A.playUiBack, 'ui_regresa'], ['abrir', A.playUiOpen, 'ui_abre'], ['sello', A.playStamp, 'sello'], ['apagón', A.playApagon, 'apagon'], ['sirena', A.playSirena, 'sirena'], ['tic', A.playTic, 'tic'], ['patrullas', A.playPatrullas, 'patrullas'],
    ...(['campana', 'viga', 'viento'] as const).map(q => [`techo ${q}`, () => A.playTecho(q), q] as [string, () => void, Efecto]), ...(['jala', 'suelta'] as const).map(q => [`enganche ${q}`, () => A.playEnganche(q), q] as [string, () => void, Efecto]), ...(['muneco', 'lista', 'abre'] as const).map(q => [`rosca ${q}`, () => A.playRosca(q), `r_${q}`] as [string, () => void, Efecto]),
    ...(['maletas', 'tope', 'silbatazo', 'perfora', 'campana', 'destapa', 'truena', 'vapor', 'silbato', 'freno', 'caldera', 'palanca'] as const).map(q => [`jefe del tren ${q}`, () => A.playJefe(q), q === 'silbato' ? 'silbato' : `j_${q}`] as [string, () => void, Efecto]),
    ['túnel aviso', () => A.playViaje('tunel', true), 'silbato_doble'], ['túnel', () => A.playViaje('tunel', false), 'tunel'], ['curva aviso', () => A.playViaje('curva', true), 'curva_aviso'], ['curva', () => A.playViaje('curva', false), 'curva'], ['frenón aviso', () => A.playViaje('frenon', true), 'frenon_aviso'], ['frenón', () => A.playViaje('frenon', false), 'frenon'],
  ];
  const usadas = new Set<string>([...armas.map(a => `arma_${a}`), 'malo_bala', 'malo_escopeta', 'malo_moneda', 'malo_rayo', 'malo_masa', 'malo_plato', 'malo_pluma', 'malo_lejos', 'rompe_ligero', 'rompe_madera', 'rompe_metal', 'rompe_piedra', 'rompe_vidrio', 'paso', 'paso_hueco', 'paso_lamina', 'cae_jefe']);
  for (const [i, [q, f, k]] of todo.entries()) { await pide(q, f, k); [k].flat().forEach(x => usadas.add(x)); if (i % 8 === 7) await duerme(420); }
  for (const k of Object.keys(efectos.clips)) ok(k.startsWith('aire_') || usadas.has(k), `${k} está en la cinta y el juego lo usa`);
  await duerme(500);
  // --- Los pasos y el aire cambian con el lugar
  for (const [piso, techo, aire, pisa] of [[0, false, 'aire_banco', 'paso'], [3, false, 'aire_horno', 'paso'], [5, false, 'aire_boveda', 'paso_lamina'], [11, false, 'aire_tren', 'paso_hueco'], [11, true, 'aire_techo', 'paso_lamina']] as const) { A.setSoundPlace(piso, techo); A.setMusic('run', 0); A.setMusicIntensity(.1); ok(aireDeAhora() === aire, `en ${piso}${techo ? ' techo' : ''} se oye ${aire}`); await duerme(170); const n = cuantosSuenan(pisa); A.playFootstep(100); ok(cuantosSuenan(pisa) > n, `en ${piso}${techo ? ' techo' : ''} se pisa ${pisa}`); }
  A.setSoundPlace(0); A.setMusic('menu'); ok(aireDeAhora() === null, 'en los menús no hay zumbido de fondo');
  // --- Nada se encima: mil explosiones no ahogan el celular, y la misma toma no sale dos veces seguidas
  for (let i = 0; i < 300; i++) { A.playExplosion(i); A.playHit(i); A.playCoin(); if (i % 20 === 0) await duerme(3); } ok(cuantosSuenan() <= 26, `hay tope de voces (${cuantosSuenan()})`);

  // --- La banda: cada canción entera, sin notas fuera de alcance ni compases vacíos
  for (const t of TEMAS) {
    const can = CANCIONES[t], o = obraDe(t), seg = o.pasos * 15 / can.bpm; ok(seg >= 18, `${t} dura ${seg.toFixed(0)} s antes de repetirse`); ok(JSON.stringify(compone(can)) === JSON.stringify(o), `${t} sale siempre igual de su partitura`);
    const mal = new Set<string>(); o.eventos.flat().forEach(e => e.notas.forEach(n => { const p = o.pistas[e.pista], a = ALCANCE[p.toca]; if (!a || n < a[0] || n > a[1]) mal.add(`${p.toca} ${n}`); })); ok(!mal.size, `${t} queda al alcance de sus instrumentos ${[...mal].join(', ')}`);
    for (const ten of [.12, .5, 1]) { const suena = new Set(o.pistas.flatMap((p, i) => ten >= p.desde && ten <= p.hasta ? [i] : [])); let vacios = 0; for (let k = 0; k < o.pasos; k += o.porCompas) if (!o.eventos.slice(k, k + o.porCompas).flat().some(e => suena.has(e.pista))) vacios++; ok(!vacios, `${t} no deja compases mudos a tensión ${ten} (${vacios})`); }
    // Qué tan llena se oye: lo que aportan todas las notas que salen a esa tensión. Contar pistas no sirve: unas relevan a otras.
    if (/^piso|^tren/.test(t)) { const lleno = (x: number) => 10 * Math.log10(o.eventos.flat().reduce((a, e) => { const p = o.pistas[e.pista]; return x < p.desde || x > p.hasta ? a : a + Math.max(1, e.notas.length) * 10 ** (p.vol / 10) * e.fuerza ** 3; }, 0) / o.pasos), a = lleno(.12), b = lleno(.5), c = lleno(.9); ok(b > a + 1 && c > b + .8, `${t} crece con la pelea: ${a.toFixed(1)}, ${b.toFixed(1)} y ${c.toFixed(1)} dB`); }
  }
  for (const k of Object.keys(TONOS)) ok(Object.values(CANCIONES).length && ALCANCE[k], `${k} tiene alcance`);
  // Ocho segundos de cada una, tal como salen: ni calladas ni tronadas
  for (const t of TEMAS) { const x = new OfflineAudioContext(2, 44100 * 8, 44100), m = new Tocada(x, x.destination, t, .02, 0, { tension: .8, prisa: 1, sube: 0 }); m.agenda(8, 0); const y = await x.startRendering(), d = y.getChannelData(0), e = y.getChannelData(1); let p = 0, s = 0; for (let i = 0; i < d.length; i++) { p = Math.max(p, Math.abs(d[i]), Math.abs(e[i])); s += d[i] * d[i] + e[i] * e[i]; } const rms = 10 * Math.log10(s / d.length / 2); ok(p < 1.3 && rms > -34 && rms < -14, `${t} sale a buen volumen (${rms.toFixed(0)} dB, pico ${p.toFixed(2)})`); }
  // Cada nota afinada: se toca sola y se cuenta su altura
  for (const k of Object.keys(TONOS) as (keyof typeof TONOS)[]) { if (k === 'timbal' || k === 'apagada' || k === 'pizz') continue; for (const base of TONOS[k].n) { const nota = base + 1, x = new OfflineAudioContext(1, 44100 * .6, 44100); pulsa(x, x.destination, k, .01, { nota, dura: .5 }); const d = (await x.startRendering()).getChannelData(0), f = 440 * 2 ** ((nota - 69) / 12); let mejor = 0, fm = 0; for (let ce = -60; ce <= 60; ce += 4) { const w = 2 * Math.PI * f * 2 ** (ce / 1200) / 44100; let suma = 0; for (const h of [1, 2, 3]) { let a = 0, b = 0; for (let i = 6000; i < 22000; i++) { a += d[i] * Math.cos(w * h * i); b += d[i] * Math.sin(w * h * i); } suma += a * a + b * b; } if (suma > mejor) { mejor = suma; fm = ce; } } ok(Math.abs(fm) <= 16, `${k} ${nota} está afinado (${fm} centésimas)`); } }

  // --- Qué canción toca en cada lugar
  const pone = (m: A.MusicMood, piso: number, v = '', vagon = -1) => A.songFor(m, piso, v, vagon), temas = new Set<Tema | null>();
  for (let i = 0; i < 6; i++) { ok(pone('run', i) === `piso${i + 1}` && pone('combat', i) === pone('start', i), `el piso ${i + 1} trae su canción, y es la misma al explorar y al pelear`); temas.add(pone('run', i)); }
  for (const f of ['command', 'finance', 'tech', 'war', 'bakery', 'vault', 'riot', 'wealth']) { ok(pone('boss', 0, `x|${f}|r|0`) === `jefe_${f}`, `los jefes de ${f} traen la suya`); temas.add(pone('boss', 0, `x|${f}|r|0`)); }
  for (const [m, v] of [['menu', ''], ['shop', ''], ['gunvan', ''], ['cafe', ''], ['event', ''], ['challenge', ''], ['challenge', 'fuga'], ['item', ''], ['treasure', ''], ['treasure', 'calle'], ['secret', '']] as [A.MusicMood, string][]) temas.add(pone(m, 0, v)); temas.add(pone('run', 0, '', 0)); temas.add(pone('run', 0, '', 3));
  for (const t of TEMAS) ok(temas.has(t), `${t} se oye en algún lugar del juego`); ok(pone('off', 0) === null && pone('boss', 0, 'raro') === 'jefe_command', 'sin música es sin música, y un jefe desconocido no se queda callado');

  // --- En vivo: no se atrasa aunque el juego se trabe, y pasar de sala no la corta
  A.setSoundPlace(0); A.setMusic('off'); A.setMusic('start', 0, 'start'); A.setMusicIntensity(.12); await duerme(400); const t1 = sonando().tocada; ok(t1 && t1.tema === 'piso1', 'la canción del piso empieza');
  for (let i = 0; i < 6; i++) { const h = performance.now() + 240; while (performance.now() < h); await duerme(20); } ok(t1!.tarde < .001, `con el juego trabado la música no se atrasa (${t1!.tarde.toFixed(3)} s)`);
  A.setMusic('combat', 0, 'combat'); A.setMusicIntensity(.7); await duerme(120); ok(sonando().tocada === t1, 'al entrar a pelear sigue la misma canción'); const paso = t1!.paso; A.enterPauseMusic(0); ok(sonando().tocada === t1 && sonando().estado.tension <= .26, 'en pausa sigue la misma, sin batería'); ok(A.resumePauseMusic() && sonando().estado.tension > .6, 'al volver, la pelea regresa'); ok(!A.resumePauseMusic(), 'sin pausa no hay nada que reanudar'); await duerme(300); ok(t1!.paso !== paso, 'la canción no volvió a empezar');
  A.setMusic('boss', 0, 'a|war|r|0'); await duerme(200); const t2 = sonando().tocada; A.setMusic('boss', 0, 'a|war|r|1'); ok(sonando().tocada === t2 && sonando().estado.prisa > 1 && sonando().estado.sube === 1, 'otra fase del jefe aprieta la misma canción'); A.playBossWin(); A.setMusic('treasure', 0, 'x|clear'); await duerme(300); ok(!sonando().tocada && sonando().tema === 'tesoro', 'la fanfarria suena sola antes de la siguiente canción');
  A.setMusic('off'); await duerme(60); ok(!sonando().tema, 'se puede callar');
  // --- Volúmenes
  A.setMusic('run', 1); await duerme(300); ok(await escucha('music', 900) > .05, 'el medidor de la música se mueve'); A.setVolumes(.8, 0, .85); await duerme(350); ok(await escucha('music', 400) < .03, 'música en cero es silencio'); A.playQuack(); ok(await escucha('sfx', 160) > .1, 'y los efectos siguen'); A.setVolumes(0, 1, 1); await duerme(300); const mudo = cuantosSuenan('cuac'); A.playQuack(); ok(cuantosSuenan('cuac') <= mudo && await escucha('sfx', 250) < .03 && await escucha('music', 250) < .03, 'callado no suena nada'); A.setVolumes(.8, .35, .85); ok(await escucha('music', 1500) > .05, 'al prenderlo, la música sigue');
  // --- En otra pestaña se calla y al volver sigue
  const tapa = (si: boolean) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => si }); document.dispatchEvent(new Event('visibilitychange')); }; tapa(true); await duerme(150); ok(c.ctx.state === 'suspended', 'en otra pestaña se calla'); A.playQuack(); await duerme(50); ok(c.ctx.state === 'suspended', 'y nada lo despierta'); tapa(false); await duerme(200); ok(c.ctx.state === 'running', 'al volver, suena'); delete (document as unknown as { hidden?: boolean }).hidden;
  A.setAudioTestMode(true); const n = cuantosSuenan(); A.playQuack(); ok(cuantosSuenan() <= n, 'las revisiones corren sin sonido'); A.setAudioTestMode(false); A.setMusic('off'); return r;
}
