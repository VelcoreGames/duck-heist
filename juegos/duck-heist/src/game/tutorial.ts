import type { GameEngine } from './types';
import { permanentSnapshot } from './progress';
import { alcanza } from '../taller/taller';

export type TutorialAction='map'|'wheel'|'dash'|'taller';
export function completeTutorial(e:GameEngine,action:TutorialAction) {
  if(e.tutorial[action]) return;
  e.tutorial[action]=true;
  if(e.tutorialHint?.kind===action) e.tutorialHint=null;
  if(!e.testing) try{localStorage.setItem('duckheist_save',JSON.stringify(permanentSnapshot(e)));}catch{/* Storage may be disabled. */}
}
/** El de cambiar de arma sale dos veces por atraco, con un minuto en medio, y solo cuando no hay pelea: a media pelea estorba. */
function tocaConsejo(e:GameEngine) {
  const c=e.run.consejoArma??={veces:0,desde:60};
  if(c.veces>=2||e.run.time<c.desde||e.contents.get(e.currentKey)?.enemies.length) return false;
  c.veces++;c.desde=e.run.time+3600;return true;
}
export function updateTutorial(e:GameEngine) {
  if(e.tutorialHint && --e.tutorialHint.timer<=0) e.tutorialHint=null;
  if(e.tutorialHint) return;
  // El del taller también le sale a quien ya jugaba: la mesa es nueva para todos. Solo junto a una mesa y si ya alcanza para algo.
  if(!e.tutorial.taller&&e.run.consejoTaller!==e.map.floorIndex&&e.contents.get(e.currentKey)?.taller&&alcanza(e)) {e.run.consejoTaller=e.map.floorIndex;e.tutorialHint={kind:'taller',timer:360};return;}
  if(!e.tutorialRun) return;
  if(!e.tutorial.map&&!e.tutorial.mapShown && e.seenRoomKeys.length>=3) {
    e.tutorial.mapShown=true;e.tutorialHint={kind:'map',timer:330};
    if(!e.testing)try{localStorage.setItem('duckheist_save',JSON.stringify(permanentSnapshot(e)));}catch{/* Optional storage. */}
  } else if(!e.tutorial.wheel&&e.player.weapons[1]&&tocaConsejo(e)) e.tutorialHint={kind:'wheel',timer:240};
  else if(!e.tutorial.dash&&e.run.time===150) e.tutorialHint={kind:'dash',timer:240};
}