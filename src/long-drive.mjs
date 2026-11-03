import {Journey} from './journey.mjs?rev=reviewed-20261103-r1';
export const SPEED_BUILD='reviewed-20261103-r1';
export const ENGINE_START_SECONDS=1.3;
export const SPEEDS=[0,8,12,60/3.6];
export const SIGNAL_SPACING=900,SCENERY_SPACING=600;
// Continuous world coordinates; only the nearby traffic/scenery window is generated.
export function roadCenter(z){return 18*Math.sin(z/140)+8*Math.sin(z/65)}
export function roadSlope(z){return 18/140*Math.cos(z/140)+8/65*Math.cos(z/65)}
export function nearbyCones(distance){const first=Math.max(0,Math.floor((distance-24)/180));return Array.from({length:3},(_,i)=>{const n=first+i;return {z:24+n*180,x:n%2?1.1:-1.1}}).filter(c=>c.z>distance-2&&Math.abs(((c.z-240+450)%900+900)%900-450)>30)}
export class LongDrive extends Journey {
 reset(){super.reset();Object.assign(this,{longDrive:true,engineOn:false,engineStarting:false,engineStartRemaining:0,hasDeparted:false,speedLevel:1,braking:false,brakeStage:null,brakeRate:0,signalIndex:0,signalsPassed:0,elapsedDrive:0,avoidVoiceCount:0,lastAvoidZ:-1,theme:0,themeBlend:0})}
 get cruiseSpeed(){return this.brakeStage==='stop'?0:SPEEDS[this.speedLevel]}
 get acceleration(){return 4}
 get deceleration(){return this.braking?this.brakeRate:3.2}
 get avoidanceSpeed(){return 3}
 get stopLine(){return 240+this.signalIndex*SIGNAL_SPACING}
 get stopAt(){return this.stopLine-6}
 get lotAt(){return Infinity}
 get cones(){return nearbyCones(this.distance)}
 enter(){return super.enter()}
 startEngine(){if(this.blocked||this.outside||this.engineOn||this.engineStarting)return false;this.engineStarting=true;this.engineStartRemaining=ENGINE_START_SECONDS;this.remind();return true}
 stopEngine(){if(this.blocked||this.outside||this.hasDeparted)return false;this.engineStarting=false;this.engineStartRemaining=0;this.engineOn=false;this.hardStop();this.gear='P';this.notice='';this.remind();return true}
 toggleEngine(){return this.engineOn||this.engineStarting?this.stopEngine():this.startEngine()}
 accelerate(){if(this.blocked)return false;if(!this.engineOn){this.remind();return false;}if(!this.playMode.manualGears&&this.gear==='P'&&!this.outside)this.shift('D');if(Math.abs(this.look)>.06||this.drag?.activeLook){this.guide='front';return false}if(this.brakeHeld){this.guide='';return false}if(!this.moving&&!this.passedSignal&&this.light==='red'&&this.redWait>0&&this.distance>=this.stopAt-15){this.guide='red';return false}const cone=this.cones.find(c=>c.z>this.distance);const heldByCone=this.speed<=.5&&cone&&cone.z-this.distance<=3.5&&Math.abs(this.lane-cone.x)<1.25;const brakeTier=this.brakeStage==='stop'?0:this.speedLevel;const level=this.moving&&!heldByCone?(this.braking?Math.min(3,Math.max(brakeTier+1,SPEEDS.findIndex(v=>v>=this.speed-1e-6))):Math.min(3,this.speedLevel+1)):1;const ok=super.accelerate();if(ok){this.speedLevel=level;this.clearBrake()}return ok}
 clearBrake(){this.braking=false;this.brakeStage=null;this.brakeRate=0}
 brake(){
  if(this.blocked||this.outside)return;
  if(!this.engineOn||this.gear==='P'){this.remind();return}
  if(!this.moving||this.speed<=0){this.hardStop();if(Math.abs(this.look)<=.06)this.guide='';return}
  // Step below both the current target and actual speed: no acceleration on braking.
  if(this.brakeStage!=='stop'){
   const tier=Math.min(this.speedLevel-1,this.speed>12?2:this.speed>8?1:0);
   const target=SPEEDS[tier];
   this.brakeStage=tier?'slow':'stop';this.braking=true;this.speedLevel=Math.max(1,tier);
   this.brakeRate=tier?(this.speed-target)/(tier===2?1.3:1.25):Math.max(8,this.speed)/1.35;
  }
  if(Math.abs(this.look)<=.06)this.guide='';
 }
 hardStop(){super.brake();this.clearBrake();this.speedLevel=1}
 pause(){if(this.engineStarting){this.engineStarting=false;this.engineStartRemaining=0;this.gear='P'}super.pause();this.clearBrake();this.speedLevel=1}
 forward(){super.forward();this.clearBrake();this.speedLevel=1}
 glance(...args){const changed=super.glance(...args);if(changed){this.speed=0;this.clearBrake();this.speedLevel=1}return changed}
 begin(kind,...args){if(kind==='wheel'&&this.drag?.kind==='look')this.drag=null;return super.begin(kind,...args)}
 shift(gear){if(gear===this.gear)return false;if(gear==='R')return false;if(gear==='D'&&!this.engineOn){this.remind();return false}if(gear==='P'&&!this.blocked&&!this.outside)this.hardStop();return super.shift(gear)}
 exit(){if(this.blocked||this.outside)return false;if(this.moving){this.notice='stopFirst';return false}if(!this.playMode.manualGears)this.gear='P';if(this.gear!=='P'){this.guide='parkGear';return false}this.outside=true;this.engineOn=false;this.engineStarting=false;this.engineStartRemaining=0;this.hasDeparted=false;this.drag=null;this.look=0;this.guide='enter';return true}
 remind(){super.remind();if(this.outside||Math.abs(this.look)>.06)return;if(!this.engineOn){this.guide=this.engineStarting?'engineStarting':'engine';return}if(this.gear==='P'){if(!this.playMode.manualGears)this.guide='go';else return}if(this.brakeHeld){this.guide='';return}if(!this.moving&&!this.passedSignal&&this.light==='red'&&this.distance>=this.stopAt-15){this.guide='red';return}}
 countAvoid(){if(this.guide.startsWith('avoid')){const z=this.cones.find(c=>c.z>this.distance)?.z;if(z!==undefined&&z!==this.lastAvoidZ){this.lastAvoidZ=z;this.avoidVoiceCount++}}}
 tick(dt){if(this.blocked||this.outside)return;
 // A fresh/latched accelerator can gently move sideways around a near cone.
 // Braking, pausing or looking stops this escape too; no stationary drift.
 dt=Math.max(0,Math.min(dt,.05));if(this.engineStarting){this.engineStartRemaining=Math.max(0,this.engineStartRemaining-dt);if(this.engineStartRemaining<=1e-9){this.engineStartRemaining=0;this.engineStarting=false;this.engineOn=true;if(!this.playMode.manualGears)this.gear='D';this.remind()}return}if(!this.engineOn)return;const previousDistance=this.distance,previousLane=this.lane;const cone=this.cones.find(c=>c.z>this.distance);
 if(this.moving&&!this.braking&&cone&&cone.z-this.distance<=3.5&&Math.abs(this.lane-cone.x)<1.25){
 this.inputAge+=dt;this.obstacleWait+=dt;const active=this.drag?.kind==='wheel'||this.inputAge<.6;
 if(this.drag?.kind!=='wheel')this.angle*=Math.exp(-dt*2.3);
 const side=active&&Math.abs(this.angle)>.03?Math.sign(this.angle):Math.sign(this.lane-cone.x)||this.assistSide||1;
 if(active||this.obstacleWait>2.5)this.lane=Math.max(-3.5,Math.min(3.5,this.lane+side*.65*dt));
 if(this.lane!==previousLane)this.hasDeparted=true;this.speed=0;this.guide=!active&&this.obstacleWait>2.5?(side>0?'avoidRight':'avoidLeft'):'';this.countAvoid();return;
 }
 if(!this.moving&&!this.passedSignal&&this.light==='red'&&this.distance>=this.stopAt-15&&this.distance<this.stopAt){this.redWait+=dt;this.guide='red';if(this.redWait>=4){this.light='green';this.guide='go'}}
 super.tick(dt);if(this.distance>previousDistance)this.hasDeparted=true;if(this.braking){this.guide='';if(this.speed<=0){this.moving=false;this.clearBrake()}else if(this.brakeStage==='slow'&&this.speed<=this.cruiseSpeed)this.clearBrake()}if(!this.moving){this.speedLevel=1;this.clearBrake()}if(this.guide.startsWith('avoid'))this.guide='';if(this.guide==='stop'&&this.signalsPassed>0)this.guide='';if(Math.abs(this.look)>.06)this.guide='front';this.countAvoid();if(this.moving)this.elapsedDrive+=Math.min(dt,.05);if(this.passedSignal&&this.distance>this.stopLine+30){this.signalsPassed++;this.signalIndex++;this.passedSignal=false;this.light='red';this.redWait=0}if(this.gear==='P')this.remind();this.theme=Math.floor(this.distance/SCENERY_SPACING)%3;this.themeBlend=Math.max(0,Math.min(1,(this.distance%SCENERY_SPACING-450)/150));}
}
