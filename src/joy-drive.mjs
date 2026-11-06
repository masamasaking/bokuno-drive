import {PlayDrive} from './play-drive.mjs?rev=reviewed-20261103-r1';
export const ARCHES=Object.freeze([105,150,195,240,285].map((s,i)=>({s,x:i%2?1.8:-1.8})));
export const PUDDLES=Object.freeze([{s:85,x:-1.8},{s:115,x:1.8},{s:145,x:-1.8}]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class JoyDrive extends PlayDrive {
 reset(){super.reset();this.joy=true;this.lightsWanted=false;this.wipersWanted=false;this.wiperPhase=0;this.rainWetness=0;this.nightLevel=0;this.archFlash=0;this.archEvent=0;this.splash=0;this.splashSize=0;this.weatherHint='';this.slidePosition=0;this.slideVelocity=0;this.slideTarget=0}
 toggleSlide(){if(!this.outside||this.blocked)return false;this.slideTarget=this.slideTarget?0:1;return true}
 enter(){const okay=super.enter();if(okay){this.slideTarget=0;this.slidePosition=0;this.slideVelocity=0}return okay}
 get lightsOn(){return this.engineOn&&this.lightsWanted}
 get wipersOn(){return this.engineOn&&this.wipersWanted&&!this.blocked&&!this.outside}
 get rainy(){return this.route.id==='ridge'}
 toggleLights(){if(!this.engineOn||this.blocked||this.outside)return false;this.lightsWanted=!this.lightsWanted;return true}
 toggleWipers(){if(!this.engineOn||this.blocked||this.outside)return false;this.wipersWanted=!this.wipersWanted;if(this.wipersWanted)this.wiperPhase=0;return true}
 electricalReset(){this.lightsWanted=false;this.wipersWanted=false;this.wiperPhase=0;this.rainWetness=0;this.archFlash=0;this.splash=0;this.weatherHint=''}
 stopEngine(){const okay=super.stopEngine();if(okay)this.electricalReset();return okay}
 exit(){const okay=super.exit();if(okay)this.electricalReset();return okay}
 tick(dt){dt=clamp(dt,0,.05);if(this.outside&&!this.blocked){const d=this.slideTarget-this.slidePosition,want=Math.sign(d)*Math.min(1.4,Math.abs(d)*7);this.slideVelocity+=(want-this.slideVelocity)*Math.min(1,dt*12);const next=this.slidePosition+this.slideVelocity*dt;this.slidePosition=clamp(next,0,1);if(Math.abs(d)<.0005){this.slidePosition=this.slideTarget;this.slideVelocity=0}}const id=this.route.id,before=this.route.s,active=!this.blocked&&!this.outside;super.tick(dt);if(!active)return;
 this.nightLevel+=((this.route.id==='bridge'?1:0)-this.nightLevel)*Math.min(1,dt*.8);
 if(!this.engineOn){this.electricalReset();return}
 this.archFlash=Math.max(0,this.archFlash-dt);this.splash=Math.max(0,this.splash-dt);
 if(id===this.route.id&&this.route.s>before){if(id==='shoreline')for(const a of ARCHES)if(before<a.s&&this.route.s>=a.s&&Math.abs(this.lane-a.x)<1.65){this.archFlash=.45;this.archEvent++}
 if(id==='ridge')for(const p of PUDDLES)if(before<p.s&&this.route.s>=p.s&&Math.abs(this.lane-p.x)<1.6){this.splash=.55;this.splashSize=clamp(this.speed/(60/3.6),.15,1)}}
 const wet=this.rainy||this.feature==='water';this.rainWetness=clamp(this.rainWetness+(wet?.11:-.16)*dt,0,.45);
 if(this.wipersOn){const prev=this.wiperPhase;this.wiperPhase=(prev+dt/1.4)%1;if(prev<.5&&this.wiperPhase>=.5)this.rainWetness=.015}else this.wiperPhase=Math.max(0,this.wiperPhase-dt*2);
 this.weatherHint=this.guide?'':this.nightLevel>.5&&!this.lightsOn?'lights':wet&&!this.wipersWanted?'wipers':'';
 }
}
