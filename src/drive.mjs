import {FULL_PLAY} from './play-mode.mjs?rev=reviewed-20261103-r1';
export class Drive {
 constructor({playMode=FULL_PLAY}={}){this.playMode=Object.freeze({...FULL_PLAY,...playMode});this.reset()}
 reset(){Object.assign(this,{moving:false,angle:0,look:0,distance:0,lane:0,curve:0,drag:null,blocked:false,guide:'wheel',brakeHeld:false,turnSeen:false})}
 accelerate(){if(this.blocked||this.brakeHeld||Math.abs(this.look)>.06||this.drag?.activeLook)return false;this.moving=true;this.guide='stop';return true}
 brake(){this.moving=false;this.guide=Math.abs(this.look)>.06?'front':null}
 pause(){this.moving=false;this.drag=null;this.brakeHeld=false;this.blocked=true}
 resume(){this.blocked=false;this.guide=Math.abs(this.look)>.06?'front':'go'}
 begin(kind,id,x,y){if(this.blocked||this.drag)return false;this.drag={kind,id,x,y,initialLook:this.look,activeLook:false};return true}
 steer(id,delta){if(this.drag?.kind!=='wheel'||this.drag.id!==id)return;this.angle=Math.max(-1,Math.min(1,this.angle+delta));if(Math.abs(this.angle)>.16){this.turnSeen=true;this.guide=this.moving?'stop':'go'}}
 glance(id,x,y){const d=this.drag;if(d?.kind!=='look'||d.id!==id)return false;if(!d.activeLook){if(Math.abs(x-d.x)<16||Math.abs(x-d.x)<Math.abs(y-d.y))return false;d.activeLook=true;this.moving=false}this.look=Math.max(-.65,Math.min(.65,d.initialLook+(x-d.x)/500));this.guide=Math.abs(this.look)>.06?'front':'go';return true}
 end(id){if(this.drag?.id===id)this.drag=null}
 forward(){this.moving=false;this.look=0;this.guide='go'}
 remind(){this.guide=Math.abs(this.look)>.06?'front':this.moving?'stop':this.turnSeen?'go':'wheel'}
 tick(dt){dt=Math.min(Math.max(dt,0),.05);if(this.drag?.kind!=='wheel')this.angle*=Math.exp(-dt*2.3);this.curve+=(this.angle*.65-this.curve)*Math.min(1,dt*2);if(this.moving&&!this.blocked){this.distance+=dt*2.2;this.lane=Math.max(-.7,Math.min(.7,this.lane+this.angle*dt*.45))}}
}
export function sceneryPositions(distance,spacing=10,count=20){const first=Math.floor(distance/spacing);return Array.from({length:count},(_,i)=>{const index=first+i;return {index,z:index*spacing+8-distance}}).filter(o=>o.z>1)}
