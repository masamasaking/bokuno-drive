// One physical press is one action; a fresh second press is accepted immediately.
export function bindPedal(el,{state,brake,act}){
 let pointer=null;const cancel=()=>{pointer=null;if(brake)state.brakeHeld=false};
 el.addEventListener('pointerdown',e=>{e.preventDefault();if(pointer!==null||state.blocked||state.outside)return;pointer=e.pointerId;if(brake)state.brakeHeld=true;el.setPointerCapture(e.pointerId);act()});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(pointer===e.pointerId)cancel()});
 el.addEventListener('click',e=>{if(e.detail===0)act()});
 el.addEventListener('keydown',e=>{if(e.repeat&&['Space','Enter'].includes(e.code))e.preventDefault()});return {cancel};
}
