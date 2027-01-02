// Lo que el juego le pide al sonido. Aquí solo se decide qué suena con cada cosa; cómo suena vive en src/sonido/:
//   mezcla.ts    la consola: volúmenes, eco de la sala, freno para que nada truene, y la música que se agacha
//   cinta.ts     las dos cintas grabadas: efectos y banda
//   efectos.ts   los efectos: otra versión cada vez, de qué lado de la sala vienen y cuántos caben
//   musica.ts    la banda que toca en vivo las partituras de canciones.ts
import type { Ruido } from '../jefes/manos';
import type { Tema } from '../sonido/canciones';
import { ambiente, huboGesto, paso, suena, type Aire, type ComoSuena } from '../sonido/efectos';
import { prepara, type Efecto } from '../sonido/cinta';
import { despierta, hayImportante, importante, medidor, modoPrueba, rebota, volumenes } from '../sonido/mezcla';
import { espera, ponCancion, ponEstado, ponPausa, remata } from '../sonido/musica';
import { esTren, seVeComo, tramo } from '../tren/tren';

export type MusicMood='menu'|'pause'|'start'|'combat'|'run'|'shop'|'gunvan'|'cafe'|'event'|'challenge'|'item'|'choice'|'treasure'|'secret'|'miniboss'|'subboss'|'boss'|'off';

export function setAudioTestMode(value:boolean) { modoPrueba(value); }
export function setVolumes(master:number,music:number,sfx:number) { volumenes(master,music,sfx); }
/** Con cada toque o tecla: los celulares no dejan sonar nada hasta que alguien toca la pantalla. */
export function initAudio() { huboGesto(); despierta(); void prepara(); }
/** Baja el sonido mientras la persona mira el inicio, para que el primer disparo ya suene. */
export function preloadAudio() { void prepara(); }
/** Qué tan fuerte suena ahora mismo la música o los efectos, de 0 a 1. Lo leen las barras de Ajustes. */
export function nivelAudio(kind:'sfx'|'music') { return medidor(kind); }

// ---------------------------------------------------------------------------
// MÚSICA Y LUGAR
// ---------------------------------------------------------------------------
const FAMILIAS=new Set(['command','finance','tech','war','bakery','vault','riot','wealth']);
/** Lo que se siente cada pelea grande aunque quede un solo guardia en la sala. */
const PESO={miniboss:.78,subboss:.9,boss:1} as const;
/** Cada lugar: su aire, cuánto rebota y de qué es el piso. */
interface Lugar {aire:Aire;fuerza:number;eco:number;pisa:Efecto}
const LUGARES:Record<'banco'|'horno'|'boveda'|'tren'|'techo',Lugar>={
  banco:{aire:'aire_banco',fuerza:-17,eco:1,pisa:'paso'},horno:{aire:'aire_horno',fuerza:-16,eco:.85,pisa:'paso'},
  boveda:{aire:'aire_boveda',fuerza:-13,eco:1.9,pisa:'paso_lamina'},tren:{aire:'aire_tren',fuerza:-13,eco:.5,pisa:'paso_hueco'},techo:{aire:'aire_techo',fuerza:-11,eco:.15,pisa:'paso_lamina'},
};
let lugar:Lugar=LUGARES.banco,tren=-1,mood:MusicMood='off',piso=0,jefe:keyof typeof PESO|null=null,fase=0,enPausa=false;

/** Dónde anda el pollito: decide el aire que se oye atrás, el eco y cómo suenan sus pasos. */
export function setSoundPlace(floorIndex:number,techo=false){
  tren=esTren(floorIndex)?tramo(floorIndex):-1;const como=seVeComo(floorIndex);
  lugar=techo?LUGARES.techo:tren>=0?LUGARES.tren:como>=4?LUGARES.boveda:como>=2?LUGARES.horno:LUGARES.banco;rebota(lugar.eco);
}
/** Qué canción le toca a cada momento. */
export function songFor(m:MusicMood,floor:number,variant:string,vagon=tren):Tema|null{
  switch(m){
    case 'off':return null;
    case 'menu':return 'inicio';
    case 'shop':return 'tienda';
    case 'gunvan':return 'camioneta';
    case 'cafe':return 'cafe';
    case 'event':return 'misterio';
    case 'challenge':return variant==='fuga'?'fuga':'reto';
    case 'item':case 'choice':return 'hallazgo';
    case 'treasure':return variant==='calle'?'gloria':'tesoro';
    case 'secret':return 'secreto';
    case 'miniboss':case 'subboss':case 'boss':{const f=variant.split('|')[1];return `jefe_${FAMILIAS.has(f)?f:'command'}` as Tema;}
    default:return vagon>=0?(vagon<2?'tren1':'tren2'):`piso${Math.max(0,Math.min(5,Math.round(floor)))+1}` as Tema;
  }
}
export function setMusic(m:MusicMood,floor=piso,variant=''){
  if(m==='pause'){enterPauseMusic();return;}
  if(enPausa){enPausa=false;ponPausa(false);}
  mood=m;piso=floor;jefe=m==='miniboss'||m==='subboss'||m==='boss'?m:null;fase=jefe?Number(variant.split('|')[3])||0:0;
  // Cada fase del jefe aprieta el paso y sube la canción medio tono.
  ponEstado({prisa:jefe?1+fase*.04:1,sube:jefe?Math.min(3,fase):0,tension:jefe?Math.min(1,PESO[jefe]+fase*.06):m==='challenge'&&variant==='fuga'?1:.12});
  ponCancion(songFor(m,floor,variant));
  if(m==='off'||m==='menu'||variant==='calle')ambiente(null);
}
/** La tensión de la sala, de 0 a 1. El juego la dice en cada cuadro y la banda se acomoda al siguiente tiempo. */
export function setMusicIntensity(value:number){
  ponEstado({tension:jefe?Math.min(1,Math.max(value,PESO[jefe])+fase*.06):value});
  ambiente(lugar.aire,lugar.fuerza);
}
/** En pausa sigue la misma canción, sin batería y como desde el otro cuarto. */
export function enterPauseMusic(_floor=piso){if(mood==='off')return;enPausa=true;ponPausa(true);ambiente(null);}
export function resumePauseMusic(){if(!enPausa)return false;enPausa=false;ponPausa(false);return true;}
export function stopMusic(){setMusic('off');}

// ---------------------------------------------------------------------------
// EFECTOS. `x` es en qué parte de la sala pasó: se oye de ese lado.
// ---------------------------------------------------------------------------
/** Algo que hay que oír por encima de todo: la música se agacha un momento. */
const fuerte=(que:Efecto,ms:number,o:ComoSuena={},agacha=-7)=>{const s=suena(que,o);if(s)importante(ms,agacha);return s;};

/** El cuac de onda. Los tres primeros son los de siempre; sin número sale cualquiera. */
export function playQuack(variant?:number,x?:number){void variant;suena('cuac',{x,juntos:3,cada:40,varia:.05});}
export function playQuackReady(){suena('cuac_listo',{cada:400});}
export function playDash(x?:number){suena('brinco',{x,cada:60});}
export function playDashReady(){suena('brinco_listo',{cada:300});}

const RAPIDAS=new Set(['feather_gun','quack_laser','homing_crumbs','butter_knives','mixer_saw','brulee_torch']);
export function playShoot(weapon='quack_blaster',x?:number){
  suena((`arma_${weapon}`) as Efecto,{x,cada:RAPIDAS.has(weapon)?42:weapon==='breadcrumb_shotgun'?115:weapon==='plasma_baker'?170:52,juntos:weapon==='quack_laser'?3:4,varia:.045});
}
/** El disparo de un guardia: más grave y más apagado que el tuyo, para saber de quién es cada bala sin verla. */
const DE_GUARDIA:Record<string,Efecto>={
  enemy_bullet:'malo_bala',pistol:'malo_bala',buckshot:'malo_escopeta',coin_proj:'malo_moneda',drone_shot:'malo_rayo',rayo:'malo_rayo',dough_ball:'malo_masa',toast:'malo_plato',plato:'malo_plato',carta:'malo_pluma',pluma_buho:'malo_pluma',pluma_cisne:'malo_pluma',
};
export function playEnemyShot(tipo:string,x?:number,lejos=false){const q=lejos?'malo_lejos':DE_GUARDIA[tipo]??'malo_bala';suena(q,{x,cada:q==='malo_bala'?70:95,juntos:3,varia:.06});}

export function playHit(x?:number){suena('golpe',{x,cada:38,juntos:4,varia:.07});}
export function playBossHit(x?:number){suena('golpe_jefe',{x,cada:55,juntos:3,varia:.05});}
export function playMetal(x?:number){suena('metal',{x,cada:60,juntos:3,varia:.06});}
/** La olla de palomitas al tronar. */
export function playPop(x?:number){suena('palomitas',{x,cada:60,juntos:3,varia:.06});}
export function playShield(x?:number){suena('escudo',{x,cada:70,juntos:3,varia:.05});}
export function playCritical(x?:number){suena('critico',{x,cada:70,juntos:3});}
/** Una bala que topó con la pared. */
export function playWallHit(x?:number){suena('pared',{x,cada:45,juntos:4,varia:.1});}
export function playBounce(x?:number){suena('rebote',{x,cada:80,juntos:3,varia:.06});}
export function playReturn(x?:number){suena('regresa',{x,cada:130});}
export function playEnemyDeath(x?:number,maquina=false){suena(maquina?'cae_maquina':'cae',{x,cada:65,juntos:3,varia:.07});}
export function playExplosion(x?:number,tam:'chica'|'normal'|'grande'='normal'){
  const q=tam==='chica'?'truena_chica':tam==='grande'?'truena_grande':'truena';
  if(suena(q,{x,cada:85,juntos:3,varia:.05})&&tam!=='chica')importante(tam==='grande'?700:260,tam==='grande'?-8:-4);
}
/** Se rompió un mueble: suena a lo que era. */
const MATERIAL:Record<string,Efecto>={light:'rompe_ligero',wood:'rompe_madera',metal:'rompe_metal',reinforced:'rompe_metal',structural:'rompe_piedra',glass:'rompe_vidrio'};
export function playBreak(material:string,x?:number){suena(MATERIAL[material]??'rompe_ligero',{x,cada:60,juntos:3,varia:.06});}
export function playHurt(){fuerte('herido',260,{cada:120,juntos:2},-6);}
/** Te queda poca vida: un latido, quedito. */
export function playHeartbeat(){suena('corazon',{cada:500,juntos:1,varia:.01});}
export function playFootstep(x?:number){suena(lugar.pisa,{x,cada:165,juntos:2,varia:.08});}

export function playPickup(){suena('recoge',{cada:70});}
export function playKey(){fuerte('llave',300,{cada:200},-4);}
/** Después de algo importante las monedas se oyen más quedo, para no taparlo. */
export function playCoin(){suena('moneda',{cada:42,juntos:3,varia:.05,db:hayImportante()?-7:0});}
export function playCoins(){suena('monedas',{cada:200,juntos:2});}
export function playHeal(){suena('cura',{cada:150,juntos:2,varia:0});}
export function playEquip(){suena('equipa',{cada:80});}
/** La mesa del taller: tres martillazos que suben, y en el último nivel además brilla. */
export function playTaller(nivel:number){for(let i=0;i<3;i++)suena('metal',{en:i*.13,tono:.72+i*.16,varia:0,db:i===2?1:-3,juntos:5});suena('equipa',{en:.42});if(nivel>=4){importante(900,-5);suena('revela',{en:.5,juntos:1});}}
export function playWeaponSwap(){suena('cambia_arma',{cada:60});}
/** Algo que sale volando de la mano: la granada de pan. */
export function playThrow(x?:number){suena('tira',{x,cada:80});}
export function playDeny(){suena('niega',{cada:110,juntos:1,varia:.01});}
export function playRoomClear(){if(!paso('libre',400))return;importante(900,-5);remata('libre');}
export function playBossWin(){if(!paso('gana',900))return;suena('cae_jefe');importante(2600,-10);espera(3.1);window.setTimeout(()=>remata('jefe'),620);}
/** Perdiste: la trompeta se ríe tantito, y luego empieza la del inicio. */
export function playDefeat(){if(!paso('pierde',900))return;espera(2.9);remata('pierde');}
export function playRarityPickup(rarity:number){if(!paso('rareza',80))return;const r=Math.max(0,Math.min(4,Math.round(rarity)));if(r>1)importante(700+r*120,-5);remata(`premio${r}` as 'premio0');}

export function playStairs(){fuerte('escalera',600);}
export function playDoorLock(){suena('puerta_cierra',{cada:150,juntos:2});}
export function playDoorUnlock(){suena('puerta_abre',{cada:120,juntos:2});}
export function playDoorStyle(style:string){
  suena(style==='boss'?'puerta_cierra':style==='gold'||style==='purple'?'puerta_dorada':style==='green'?'puerta_verde':'puerta_pasa',{cada:90,juntos:2});
}
export function playVan(){suena('camioneta',{cada:800,juntos:1});}
export function playVaultIntroCue(stage:'motor'|'unlock'|'reveal'|'ready') {
  if(stage==='motor')fuerte('motor',500,{cada:300});else if(stage==='unlock')fuerte('cerrojos',600,{cada:300});else if(stage==='reveal')fuerte('revela',800,{cada:300});else suena('autoriza',{cada:300});
}

export function playBossRoar(){fuerte('ruge',1100,{cada:600,juntos:1},-10);}
export function playBossPhase(tier:'mini'|'sub'|'boss'='boss'){fuerte(tier==='mini'?'fase_mini':tier==='sub'?'fase_sub':'fase_jefe',tier==='boss'?800:550,{cada:300,juntos:1},-9);}
/** Un módulo del jefe que se rompe. */
export function playBossPart(x?:number){fuerte('modulo',450,{x,cada:120,juntos:2},-6);}
export function playDanger(kind:'aim'|'charge'|'camera'='aim',x?:number){
  const q=kind==='charge'?'aviso_carga':kind==='camera'?'aviso_camara':'aviso_mira';if(suena(q,{x,cada:220,juntos:2,varia:.015}))importante(380,-4);
}
export function playGuards(){fuerte('guardias_llegan',450,{cada:500,juntos:1},-5);}

export function playUiMove(){suena('ui_mueve',{cada:38,juntos:3,varia:.05});}
export function playUiSelect(){suena('ui_elige',{cada:48,juntos:2,varia:.01});}
export function playUiBack(){suena('ui_regresa',{cada:48,juntos:2,varia:.02});}
export function playUiOpen(){suena('ui_abre',{cada:120,juntos:1});}
export function playStamp(){suena('sello',{cada:200,juntos:2});}

/** La Interferencia de Radio: un zumbido que se cae, como cuando se va la luz. */
export function playApagon(){fuerte('apagon',380,{cada:200},-12);}
/** La alarma del banco, la primera al levantar el Pan Dorado. */
export function playSirena(){fuerte('sirena',700,{cada:900,juntos:1,varia:0},-4);}
/** El segundo que pasa, cuando ya queda poco tiempo para salir. */
export function playTic(){suena('tic',{cada:400,varia:0});}
/** Las patrullas que llegan tarde a la calle. */
export function playPatrullas(){suena('patrullas',{cada:2000,juntos:1,varia:0});}
/** En el techo: la campana que anuncia el puente, la viga que pasa zumbando y una ráfaga de vez en cuando. */
export function playTecho(que:'campana'|'viga'|'viento'){if(que==='viento')suena('viento',{cada:300});else fuerte(que,400,{cada:300,juntos:1},-5);}
/** El enganche del último vagón: cada jalón rechina y al final se suelta de golpe. */
export function playEnganche(que:'jala'|'suelta'){if(que==='jala')suena('jala',{cada:260});else fuerte('suelta',700,{cada:900},-8);}
/** La Rosca de Reyes: el muñequito, la olla que hierve y la tapa que se abre. */
export function playRosca(que:'muneco'|'lista'|'abre'){const q=`r_${que}` as const;if(que==='muneco')fuerte(q,900,{cada:400,varia:0},-9);else suena(q,{cada:400});}
/** Los jefes del tren: maletas, silbato, perforadora, campanas, vapor, freno y caldera. */
export function playJefe(que:'maletas'|'tope'|'silbatazo'|'perfora'|'campana'|'destapa'|'truena'|'vapor'|'silbato'|'freno'|'caldera'|'palanca',x?:number){
  const o:ComoSuena={x,cada:que==='campana'?90:140,juntos:3};
  if(que==='silbato'||que==='freno'||que==='caldera'||que==='perfora')fuerte(que==='silbato'?'silbato':`j_${que}`,450,o,-6);else suena(`j_${que}`,o);
}
/** El tren: el silbato antes del túnel, las ruedas que chillan en la curva y el frenón con todo encima. */
export function playViaje(que:'tunel'|'curva'|'frenon',aviso:boolean){
  if(que==='tunel')fuerte(aviso?'silbato_doble':'tunel',600,{cada:300,varia:.01},-6);else fuerte(aviso?`${que}_aviso`:que,500,{cada:300,varia:.01},aviso?-3:-7);
}
/** Lo usaban versiones viejas del juego: prende o apaga todo el sonido. */
export function setSoundEnabled(v:boolean){volumenes(v?.9:0,.58,.9);}
/** La pelea de los jefes: pisotones, tajos, misiles, el rayo, la lava, la lona y la campana del ring (src/jefes). */
const PELEA:Record<Ruido,[Parameters<typeof suena>[0],number]>={pisoton:['j_truena',-4],mazazo:['j_tope',0],tajo:['j_perfora',-6],clang:['j_tope',-3],motor:['j_caldera',-5],ametralla:['j_palanca',-8],laser:['j_vapor',-6],misil:['tira',0],garra:['j_freno',-8],gruta:['j_truena',-3],zarpazo:['j_perfora',-5],jalon:['j_vapor',-8],estalla:['j_truena',0],hunde:['j_vapor',-6],lona:['j_tope',-1],campana:['j_campana',0],silla:['j_destapa',-3],ruge:['ruge',-6],avienta:['tira',-4],choca:['j_tope',0],monedas:['monedas',-2]};
export function playPelea(que:Ruido,x?:number){const[q,db]=PELEA[que];suena(q,{x,cada:que==='ametralla'?70:130,juntos:3,db});}
