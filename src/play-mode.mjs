// Product defaults are selected at app bootstrap, not via a child-facing switch.
// Keep the original controls available for a future play mode.
export const FULL_PLAY = Object.freeze({manualGears:true,turnSignals:true,junctionSlowdown:true,roadGuidance:false});
export const SIMPLE_PLAY = Object.freeze({manualGears:false,turnSignals:false,junctionSlowdown:false,roadGuidance:true});
export const DEFAULT_PLAY = SIMPLE_PLAY;
export function visibleGuide(state,guide){return !state.playMode.manualGears&&['driveGear','parkGear','reverseGear'].includes(guide)?'':guide}
