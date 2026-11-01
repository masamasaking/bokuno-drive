// Only a portrait-only pause may restore prior drive intent automatically.
export class PauseCoordinator {
 constructor(state){this.state=state;this.reasons=new Set();this.intent=null}
 add(reason){if(this.reasons.has(reason))return false;if(this.reasons.size===0){const s=this.state;this.intent=reason==='portrait'&&s.moving&&s.speed>0&&s.engineOn&&s.gear==='D'&&!s.brakeHeld&&s.brakeStage!=='stop'?{level:s.speedLevel,override:s.junctionOverrideFor}:null}else if(reason!=='portrait')this.intent=null;this.reasons.add(reason);this.state.pause();return true}
 clearPortrait(){if(!this.reasons.delete('portrait'))return false;if(this.reasons.size)return false;const intent=this.intent;this.intent=null;this.state.resume();if(intent&&this.state.engineOn&&this.state.gear==='D'&&!this.state.outside){const allowed=this.state.accelerate();this.state.junctionOverrideFor=intent.override;if(allowed)this.state.speedLevel=intent.level}return true}
 manualResume(){for(const reason of this.reasons)if(reason!=='portrait')this.reasons.delete(reason);this.intent=null;if(this.reasons.size)return false;this.state.resume();return true}
 reset(){this.reasons.clear();this.intent=null}
}
export function isPortrait({touch=false,type,angle,width,height}){if(touch&&typeof type==='string')return type.startsWith('portrait');if(touch&&typeof angle==='number')return Math.abs(angle)%180===0;return height>width}
