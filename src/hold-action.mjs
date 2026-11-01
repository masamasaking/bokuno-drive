// A short tap is harmless. Leaving, losing contact, or pause cancels the hold.
export function bindHoldAction(button,action,{delay=900,schedule=setTimeout,unschedule=clearTimeout}={}){
 let owner=null,timer=null;const cancel=()=>{if(timer!==null)unschedule(timer);timer=null;owner=null;button.dataset.holding='false'};
 const start=id=>{if(owner!==null)return;owner=id;button.dataset.holding='true';timer=schedule(()=>{timer=null;button.dataset.holding='false';action()},delay)};
 button.addEventListener('pointerdown',e=>{e.preventDefault();if(owner!==null)return;button.setPointerCapture?.(e.pointerId);start(e.pointerId)});
 button.addEventListener('pointermove',e=>{if(e.pointerId!==owner)return;const r=button.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancel()});
 for(const type of ['pointerup','pointercancel','lostpointercapture','pointerleave'])button.addEventListener(type,e=>{if(e.pointerId===owner)cancel()});
 button.addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key))return;e.preventDefault();if(!e.repeat)start('key')});button.addEventListener('keyup',e=>{if(['Enter',' '].includes(e.key)&&owner==='key'){e.preventDefault();cancel()}});button.addEventListener('blur',cancel);button.onclick=e=>e?.preventDefault?.();return {cancel};
}
