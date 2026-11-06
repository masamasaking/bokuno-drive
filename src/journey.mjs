import {Drive} from './drive.mjs?rev=reviewed-20261103-r1';
export const STOP_LINE=60,STOP_AT=54,LOT_AT=108;
export const CONES=[{z:24,x:-.9},{z:86,x:.9}];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class Journey extends Drive {
 get cruiseSpeed(){return 8}
 get acceleration(){return 2.1}
 get deceleration(){return 3.2}
 get avoidanceSpeed(){return 1.2}
 get stopAt(){return STOP_AT} get stopLine(){return STOP_LINE} get lotAt(){return LOT_AT} get cones(){return CONES}
 reset(){super.reset();Object.assign(this,{outside:true,phase:'start',gear:'P',light:'red',redWait:0,passedSignal:false,reverseProgress:0,parkingSteered:false,parkedOnce:false,trip:0,guide:'enter',notice:'',speed:0,carX:0,heading:0,obstacleWait:0,avoided:0,inputAge:99,inputSign:0,parkStage:0,parkGesture:null,successWait:0,departedBay:false,assistSide:0,assistCone:-1})}
 enter(){if(this.blocked||!this.outside)return false;this.outside=false;this.look=0;this.remind();return true}
 exit(){if(this.blocked||this.outside)return false;if(this.moving){this.notice='stopFirst';return false}if(this.gear!=='P'){this.guide='parkGear';return false}if(this.distance>0&&!['start','lot','parked'].includes(this.phase)){this.notice='stayInside';return false}this.outside=true;this.drag=null;this.guide='enter';return true}
 shift(gear){if(this.blocked||this.outside||this.moving||!['P','R','D'].includes(gear)){if(this.moving)this.notice='stopFirst';return false}if(gear==='R'&&!['lot','reverse','parked'].includes(this.phase)){this.notice='laterReverse';return false}this.gear=gear;this.notice='';if(gear==='R'&&this.phase==='lot'){this.phase='reverse';this.parkingSteered=false;this.parkStage=0}if(gear==='P'&&this.phase==='reverse'&&this.reverseProgress===0)this.phase='lot';this.remind();return true}
 accelerate(){if(this.outside||this.gear==='P'||this.blocked||this.brakeHeld||Math.abs(this.look)>.06||this.drag?.activeLook){this.remind();return false}if(this.phase==='lot'&&this.gear==='D'){if(!this.departedBay){this.guide='reverseGear';return false}this.trip++;this.phase='drive';this.distance=0;this.carX=0;this.heading=0;this.speed=0;this.light='red';this.redWait=0;this.passedSignal=false;this.parkedOnce=false;this.departedBay=false;this.avoided=0}if(this.gear==='R'&&!this.parkingSteered&&this.reverseProgress<1){this.guide='reverseWheel';return false}if(!this.passedSignal&&this.light==='red'&&this.distance>=this.stopAt){this.guide='red';return false}if(this.phase==='parked'&&this.gear==='R'){this.remind();return false}this.moving=true;if(this.phase==='start')this.phase='drive';this.guide='';return true}
 brake(){super.brake();this.speed=0;this.remind()}
 pause(){super.pause();this.speed=0}
 begin(...args){if(this.outside)return false;return super.begin(...args)}
 steer(id,delta){const owns=this.drag?.kind==='wheel'&&this.drag.id===id;super.steer(id,delta);if(owns&&Math.abs(delta)>.015){this.inputAge=0;this.inputSign=Math.sign(delta);if(this.gear==='R'&&Math.abs(delta)>.06&&this.drag!==this.parkGesture){this.parkingSteered=true;this.parkGesture=this.drag}}this.remind()}
 forward(){super.forward();this.speed=0;this.remind()}
 resume(){super.resume();this.remind()}
 remind(){if(this.outside){this.guide='enter';return}if(Math.abs(this.look)>.06){this.guide='front';return}if(this.successWait>0&&this.phase==='parked'){this.guide='done';return}if(this.gear==='P'){this.guide=this.phase==='parked'?'exit':this.phase==='lot'?'reverseGear':'driveGear';return}if(!this.passedSignal&&this.light==='red'&&this.distance>=this.stopAt){this.guide='red';return}if(this.phase==='parked'&&this.gear!=='D'){this.guide='parkGear';return}if(this.gear==='R'){this.guide=!this.parkingSteered?'reverseWheel':this.moving?'':'go';return}if(this.phase==='lot'){this.guide='reverseGear';return}this.guide=this.moving?'':'go'}
 tick(dt){dt=clamp(dt,0,.05);if(this.blocked||this.outside)return;this.inputAge+=dt;const d=this.distance,l=this.lane;super.tick(dt);this.distance=d;this.lane=l;this.curve=0;if(!this.moving)this.speed=0;
 if(this.successWait>0){this.successWait=Math.max(0,this.successWait-dt);if(!this.successWait)this.remind()}
 if(['reverse','parked'].includes(this.phase)||this.phase==='lot'&&this.reverseProgress>0){this.tickParking(dt);return}
 if(this.moving){
 const cone=this.cones.find(c=>c.z>this.distance-2),gap=cone?cone.z-this.distance:999;
 const active=this.drag?.kind==='wheel'||this.inputAge<.6;
 const entryLane=this.lane;
 let desiredLane=this.lane+this.angle*this.speed*dt*.65;
 if(cone&&gap<8.5&&gap>-2&&Math.abs(this.lane-cone.x)>=1.25)desiredLane=this.lane<cone.x?Math.min(desiredLane,cone.x-1.250001):Math.max(desiredLane,cone.x+1.250001);
 this.lane=clamp(desiredLane,-3.5,3.5);
 let unsafe=cone&&Math.abs(this.lane-cone.x)<1.25;
 let remaining=(!this.passedSignal&&this.light==='red'?this.stopAt:this.lotAt)-this.distance;
 this.guide='';
 const coneApproach=Math.max(16,this.speed*this.speed/(2*3.2)+6);
 if(unsafe&&gap<coneApproach&&gap>0){
 if(this.assistCone!==cone.z){this.assistCone=cone.z;this.assistSide=Math.sign(this.lane-cone.x)||1;this.obstacleWait=0}
 if(active&&Math.abs(this.angle)>.07)this.assistSide=Math.sign(this.angle);else if(this.obstacleWait===0)this.assistSide=Math.sign(this.lane-cone.x)||this.assistSide;
 if(!active)this.guide=this.assistSide>0?'avoidRight':'avoidLeft';
 this.obstacleWait+=dt;
 // Crawl while steering; assistance is only allowed after the child's input rests.
 if(!this.braking&&gap<10&&(active||this.obstacleWait>2.5)){
 const side=active?Math.sign(this.angle)||this.assistSide:this.assistSide;
 const yawSide=side*.42;this.lane=clamp(this.lane+yawSide*this.speed*dt,-3.5,3.5);
 }
 if(gap<8.5&&gap>-2&&Math.abs(entryLane-cone.x)>=1.25)this.lane=entryLane<cone.x?Math.min(this.lane,cone.x-1.250001):Math.max(this.lane,cone.x+1.250001);
 unsafe=Math.abs(this.lane-cone.x)<1.25;
 if(unsafe)remaining=Math.min(remaining,Math.max(0,gap-3));
 }else this.obstacleWait=0;
 if(!this.passedSignal&&this.light==='red'&&this.distance>this.stopAt-15)this.guide='stop';
 const target=Math.min(unsafe&&gap<coneApproach?Math.min(this.avoidanceSpeed,this.cruiseSpeed):this.cruiseSpeed,Math.sqrt(Math.max(0,2*2.4*remaining)));
 const deceleration=target<this.cruiseSpeed?Math.max(3.2,this.deceleration):this.deceleration;
 this.speed=clamp(target,this.speed-deceleration*dt,this.speed+this.acceleration*dt);this.speed=Math.max(0,this.speed);
 const old=this.distance;this.distance+=this.speed*dt;
 // Last-resort longitudinal guard never slides a stationary car sideways.
 if(unsafe&&gap>0&&this.distance>cone.z-3){this.distance=cone.z-3;this.speed=0;this.moving=false;this.guide='go'}
 if(remaining<.035&&(!unsafe||gap<=0))this.distance=(!this.passedSignal&&this.light==='red'?this.stopAt:this.lotAt);
 if(this.distance>this.lotAt-12)this.lane*=Math.exp(-dt*1.2);
 this.avoided=this.cones.filter(c=>this.distance>c.z+2).length;
 }
 if(!this.passedSignal&&this.distance>=this.stopAt&&this.light==='red'){this.distance=this.stopAt;this.moving=false;this.speed=0;this.guide='red';this.redWait+=dt;if(this.redWait>=4){this.light='green';this.guide='go'}}
 if(this.distance>this.stopLine+3)this.passedSignal=true;
 if(this.distance>=this.lotAt){this.distance=this.lotAt;this.phase='lot';this.moving=false;this.speed=0;this.lane=0;this.guide='reverseGear'}
 }
 tickParking(dt){if(!this.moving)return;const direction=this.gear==='R'?1:this.gear==='D'?-1:0;this.speed=Math.min(1.15,this.speed+dt*.7);this.reverseProgress=clamp(this.reverseProgress+direction*this.speed*dt/6,0,1);if(direction<0){this.parkedOnce=false;this.successWait=0;this.phase='reverse'}
 const p=this.reverseProgress,active=this.drag?.kind==='wheel'||this.inputAge<.5;
 if(active){this.heading=clamp(this.heading-direction*this.angle*this.speed*dt*.75,-.6,.6);this.carX-=direction*this.speed*Math.sin(this.heading)*dt}
 else {const desired=-3.6*(3*p*p-2*p*p*p);this.heading+=(Math.atan((this.carX-desired)*1.4)-this.heading)*dt*2;this.carX+=(desired-this.carX)*Math.min(1,dt*(1+6*p*p))}
 this.distance=this.lotAt-6*p;this.lane=0;this.guide='';
 if(direction>0&&this.parkStage===0&&p>=.45){this.reverseProgress=.45;this.distance=this.lotAt-2.7;this.parkStage=1;this.parkingSteered=false;this.moving=false;this.speed=0;this.guide='reverseWheel';return}
 if(p>=1){this.phase='parked';this.parkedOnce=true;this.moving=false;this.speed=0;this.carX=-3.6;this.heading=0;this.angle=0;this.successWait=2.2;this.guide='done'}
 else if(p<=0&&direction<0){this.phase='lot';this.moving=false;this.speed=0;this.carX=0;this.heading=0;this.parkingSteered=false;this.departedBay=true;this.guide='reverseGear'}
 }
}
