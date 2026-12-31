import { CONTROL_ROWS, DEFAULT_BINDINGS } from './controls';
import type { GameEngine } from './types';

export function beginControlCapture(e:GameEngine,index=e.controlIndex){
  e.controlIndex=Math.max(0,Math.min(CONTROL_ROWS.length-1,index));
  e.controlResetConfirm=false;
  e.controlCapture=true;
}

export function requestControlReset(e:GameEngine){
  e.controlCapture=false;
  e.controlResetConfirm=true;
}

export function cancelControlReset(e:GameEngine){
  e.controlResetConfirm=false;
}

export function resetControls(e:GameEngine){
  e.bindings={...DEFAULT_BINDINGS};
  e.controlCapture=false;
  e.controlResetConfirm=false;
  e.controlIndex=0;
}
