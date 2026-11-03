import {LongDrive} from './long-drive.mjs?rev=reviewed-20261103-r1';
import {Route,ROADS} from './routes.mjs?rev=reviewed-20261103-r1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class AdventureDrive extends LongDrive {
 reset(){super.reset();this.adventure=true;this.route=new Route();this.headingError=0;this.traffic=[{id:'bus',kind:'bus',z:52,lane:-2,baseLane:-2,speed:6.8,desired:6.8},{id:'truck',kind:'truck',z:94,lane:2,baseLane:2,speed:9.5,desired:9.5}];this.trafficAssist=false;this.junctionAssist=false;this.region='town';this.feature='town';this.trafficCycles=0}
 get routeCones(){if(!this.route)return [];const list=id=>id==='town'?[{s:80,x:-1.8}]:id==='coast'?[{s:145,x:1.8}]:[];const start=this.distance-this.route.s,next=ROADS[this.route.id].links[this.route.choice];return [...list(this.route.id).map(c=>({z:start+c.s,x:c.x})),...list(next).map(c=>({z:start+this.route.road.length+c.s,x:c.x}))]}
 get cones(){return this.routeCones.filter(c=>c.z>this.distance-2)}
 recycleTraffic(car){car.z=this.distance+(car.kind==='bus'?175:190);car.speed=car.desired;const spawnCone=this.routeCones.find(c=>Math.abs(c.z-car.z)<24&&Math.abs(c.x-car.baseLane)<1.25);car.lane=car.baseLane+Math.sign(car.baseLane)*1.35*(spawnCone?clamp((24-Math.abs(spawnCone.z-car.z))/12,0,1):0);this.trafficCycles++}
 selectRoute(angle){const before=this.route.choice;this.route.select(angle);if(this.route.choice!==before){const fork=this.distance+this.route.remaining;for(const car of this.traffic)if(car.z>fork&&car.z-this.distance<165)this.recycleTraffic(car)}}
 get cruiseSpeed(){let target=super.cruiseSpeed;if(!this.route||target===0)return target;const remaining=this.route.remaining;
 if(remaining<105){const cap=Math.sqrt(5.5**2+2*1.5*Math.max(0,remaining-22));target=Math.min(target,cap)}
 if(this.route.s<75&&this.route.entry!=='straight')target=Math.min(target,8);
 if(this.route.id==='roundabout')target=Math.min(target,7);
 for(const car of (this.traffic||[]).filter(c=>c.onRoute!==false)){const gap=car.z-this.distance;if(gap>0&&Math.abs(car.lane-this.lane)<1.85)target=Math.min(target,Math.sqrt(Math.max(0,car.speed**2+2*1.6*(gap-8))))}
 return target;
 }
 begin(kind,...args){const ok=super.begin(kind,...args);if(ok&&kind==='wheel')this.drag.routeTurned=Math.abs(this.angle)>.14;return ok}
 steer(id,delta){const owns=this.drag?.kind==='wheel'&&this.drag.id===id;super.steer(id,delta);if(owns&&Math.abs(delta)>.005){if(Math.abs(this.angle)>.14)this.drag.routeTurned=true;if(Math.abs(this.angle)>.14||this.drag.routeTurned)this.selectRoute(this.angle)}}
 tick(dt){dt=clamp(dt,0,.05);if(this.blocked||this.outside){super.tick(dt);return}const before=this.distance,oldLane=this.lane,departedBefore=this.hasDeparted;
 // Keep signal stops out of the roundabout, tunnel interior and bridge span.
 const signalAhead=this.stopLine-this.distance;
 if(signalAhead>=0&&signalAhead<170){const at=this.route.at(signalAhead);if(this.play&&(at.id==='wash'||at.id==='crossing'||at.s<85||ROADS[at.id].length-at.s<135)||at.id==='roundabout'||at.id==='tunnel'&&at.s>=45&&at.s<=230||at.id==='bridge'&&at.s>=45&&at.s<=365){this.signalIndex++;this.light='red';this.redWait=0;this.passedSignal=false;this.remind()}}
 if(this.engineOn){for(const car of this.traffic){
  const cone=this.routeCones.find(c=>Math.abs(c.z-car.z)<24&&Math.abs(c.x-car.baseLane)<1.25);
  const blend=cone?clamp((24-Math.abs(cone.z-car.z))/12,0,1):0;
  const desiredLane=car.baseLane+Math.sign(car.baseLane)*1.35*blend;
  let lane=clamp(desiredLane,car.lane-1.1*dt,car.lane+1.1*dt);
  if(Math.abs(car.z-this.distance)<7&&Math.abs(lane-this.lane)<1.85)lane=car.lane;
  car.lane=lane;
  const stop=car.onRoute!==false&&!this.passedSignal&&this.light==='red'&&car.z<this.stopLine?this.stopLine-1:Infinity;
  const coneStop=cone&&cone.z>car.z&&Math.abs(car.lane-cone.x)<1.25?cone.z-3:Infinity;
  const behind=car.onRoute!==false&&car.z<this.distance&&Math.abs(car.lane-this.lane)<1.85;
  const featureStop=this.trafficStopFor?this.trafficStopFor(car):(this.trafficStopAt??Infinity);
  const trafficStop=Math.min(stop,coneStop,car.onRoute!==false?featureStop:Infinity,behind?this.distance-7:Infinity);
  const target=Math.min(car.desired,behind?Math.sqrt(Math.max(0,this.speed**2+2*1.6*(this.distance-car.z-8))):Infinity,Math.sqrt(Math.max(0,2*2.4*(Math.min(stop,coneStop,car.onRoute!==false?featureStop:Infinity)-car.z))));
  car.speed=clamp(target,car.speed-3.2*dt,car.speed+2*dt);car.z=Math.max(car.z,Math.min(trafficStop,car.z+car.speed*dt));
  if(car.z<this.distance-42||car.z>this.distance+200)this.recycleTraffic(car);
 }}
 super.tick(dt);
 this.trafficAssist=false;
 for(const car of this.traffic){if(car.onRoute===false)continue;let gap=car.z-this.distance;
 // Never permit a lateral swipe through a neighbouring vehicle.
 if(Math.abs(gap)<8&&Math.abs(oldLane-car.lane)>=1.85&&Math.abs(this.lane-car.lane)<1.85){const side=Math.sign(oldLane-car.lane)|| (car.lane<0?1:-1);this.lane=clamp(car.lane+side*1.85,-3.5,3.5);this.trafficAssist=true}
 if(gap>0&&gap<9&&Math.abs(this.lane-car.lane)<1.85&&this.speed<.03&&!this.passedSignal&&this.light==='red'&&this.distance>=this.stopAt-15){this.moving=false;this.speed=0;this.guide='red'}
 if(gap>0&&gap<7&&Math.abs(this.lane-car.lane)<1.85){this.distance=Math.max(before,car.z-7);this.speed=Math.min(this.speed,car.speed);this.trafficAssist=true;if(this.speed<.03&&this.light==='red'&&this.distance>=this.stopAt-15){this.moving=false;this.speed=0}}
 }
 if(!departedBefore&&this.distance===before&&this.lane===oldLane)this.hasDeparted=false;this.route.advance(this.distance-before);
 const active=this.drag?.kind==='wheel'||this.inputAge<.6;
 if(!this.play&&this.route.choosing&&active&&Math.abs(this.angle)>.14){const choice=this.angle<0?'left':'right';if(!this.route.explicit||this.route.choice!==choice)this.selectRoute(this.angle)}
 // Camera yaw follows the child's steering. Road orientation then carries the turn.
 const yawTarget=this.moving?clamp(this.angle*.24+(active?0:this.lane*.012),-.28,.28):0;
 this.headingError+=(yawTarget-this.headingError)*Math.min(1,dt*4);
 this.region=this.route.region;this.feature=this.route.feature;this.junctionAssist=this.route.remaining<105&&this.speedLevel>1;
 }
 pause(){super.pause();this.headingError=0}
 forward(){super.forward();this.headingError=0}
}
