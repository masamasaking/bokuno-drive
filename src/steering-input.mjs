// Keep sensitivity independent of rim size. Inside the hub, polar angles are
// unstable: discard that sample and re-anchor when the finger leaves the hub.
export function wheelPointerAngle(point,bounds){
 const x=point.clientX-bounds.left-bounds.width/2,y=point.clientY-bounds.top-bounds.height/2;
 if(Math.hypot(x,y)<Math.min(bounds.width,bounds.height)*.12)return null;
 return Math.atan2(y,x);
}
export function wheelTurnDelta(previous,next,gain=1.5){
 if(previous===null||next===null)return 0;
 let delta=next-previous;
 if(delta>Math.PI)delta-=2*Math.PI;
 if(delta< -Math.PI)delta+=2*Math.PI;
 return delta*gain;
}

// Sparse pointer events can jump from one side of the rim to the other without
// sampling the hub. Reject a segment that intersects it, then re-anchor normally.
export function wheelCrossesHub(previous,next,bounds){
 if(!previous)return false;
 const cx=bounds.left+bounds.width/2,cy=bounds.top+bounds.height/2;
 const x=previous.clientX-cx,y=previous.clientY-cy,dx=next.clientX-previous.clientX,dy=next.clientY-previous.clientY;
 const length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,-(x*dx+y*dy)/length)):0;
 return Math.hypot(x+t*dx,y+t*dy)<Math.min(bounds.width,bounds.height)*.12;
}
