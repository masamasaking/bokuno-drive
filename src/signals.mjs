export class Signals {
 constructor(){this.reset()}
 reset(){this.side=0;this.phase=0;this.armed=false;this.blocked=false}
 select(side){if(this.blocked)return;this.side=this.side===side?0:side;this.phase=0;this.armed=false}
 pause(){this.reset();this.blocked=true}
 resume(){this.blocked=false}
 tick(dt,angle,moving){if(this.blocked||!this.side)return false;if(moving&&angle*this.side>.35)this.armed=true;if(this.armed&&Math.abs(angle)<.1){this.side=0;this.armed=false;return false}const before=Math.floor(this.phase/.45);this.phase+=Math.min(dt,.05);return Math.floor(this.phase/.45)!==before}
 get lit(){return !!this.side&&Math.floor(this.phase/.45)%2===0&&!this.blocked}
}
export function isHornTap(start,x,y,time){return !!start&&Math.hypot(x-start.x,y-start.y)<14&&!start.moved}
