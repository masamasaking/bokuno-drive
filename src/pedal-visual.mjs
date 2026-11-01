// Display follows actual speed, never the requested tier or pointer-down alone.
export function pedalVisual(state,previousSpeed=state.speed,previousTier=0){
 const speed=Math.max(0,Number(state.speed)||0),roadOffset=(Math.max(0,Number(state.distance)||0)*3)%26;
 if(!state.engineOn)return {motion:'off',tier:0,roadOffset};
 if(speed===0)return {motion:'stopped',tier:0,roadOffset};
 let tier=speed<=8.05?1:speed<=12.05?2:3;if(previousTier===1&&speed<=8.2)tier=1;if(previousTier===2&&speed>8.05&&speed<=12.2)tier=2;
 const change=speed-previousSpeed;
 return {motion:change>.002?'accelerating':change<-.002?'slowing':'moving',tier,roadOffset};
}
