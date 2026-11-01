// A finite, connected road graph. All exits are playable; straight is the quiet default.
export const ROADS=Object.freeze({
 town:{region:'town',name:'まち',length:240,links:{left:'mountain',straight:'roundabout',right:'coast'}},
 roundabout:{region:'town',name:'ぐるっと',length:340,links:{left:'roundabout',straight:'mountain',right:'wash'}},
 mountain:{region:'mountain',name:'やま',length:360,links:{left:'ridge',straight:'tunnel',right:'coast'}},
 ridge:{region:'mountain',name:'うみが みえた',length:280,links:{left:'crossing',straight:'coast',right:'town'}},
 tunnel:{region:'mountain',name:'トンネル',length:300,links:{left:'mountain',straight:'coast',right:'town'}},
 coast:{region:'coast',name:'うみ',length:360,links:{left:'shoreline',straight:'bridge',right:'mountain'}},
 bridge:{region:'coast',name:'ながい はし',length:420,links:{left:'coast',straight:'town',right:'crossing'}},
 shoreline:{region:'coast',name:'くねくね うみ',length:420,links:{left:'bridge',straight:'town',right:'coast'}},
 wash:{region:'town',name:'せんしゃ',length:260,links:{left:'construction',straight:'town',right:'coast'}},
 crossing:{region:'mountain',name:'でんしゃ',length:300,links:{left:'town',straight:'mountain',right:'coast'}},
 construction:{region:'mountain',name:'こうじのみち',length:320,links:{left:'ridge',straight:'mountain',right:'town'}}
});
export const CHOICES=['left','straight','right'];
export const turnFor=c=>c==='left'?-Math.PI/2:c==='right'?Math.PI/2:0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function curve(id,s){const r=ROADS[id];if(s<80)return 0;const u=clamp((s-80)/(r.length-180),0,1);
 if(id==='roundabout')return -2*Math.PI/(r.length-80);
 const approach=clamp((r.length-100-s)/20,0,1);
 if(id==='mountain')return approach*(.009*Math.sin(u*Math.PI*2));
 if(id==='ridge')return approach*(-.004*Math.sin(u*Math.PI*2));
 if(id==='tunnel')return approach*(.0015*Math.sin(u*Math.PI*2));
 if(id==='construction')return approach*(.014*Math.sin(u*Math.PI*4));
 if(id==='shoreline')return approach*(.012*Math.sin(u*Math.PI*2));
 if(id==='coast')return approach*(.004*Math.sin(u*Math.PI*2));
 return approach*(.0004*Math.sin(u*Math.PI*2));
}
function elevation(id,s){const u=clamp((s-80)/(ROADS[id].length-80),0,1),h=id==='mountain'?15:id==='ridge'?23:id==='bridge'?7:0;return h*Math.sin(Math.PI*u)**2}
// Precomputed, immutable, bounded path geometry; turn-in is part of the next road.
const paths=new Map();
for(const id of Object.keys(ROADS))for(const choice of CHOICES){let x=0,z=0,a=0;const pts=[{x,z,a,y:0}];for(let s=1;s<=ROADS[id].length;s++){const q=s-.5;const turn=q<80?turnFor(choice)*Math.PI/160*Math.sin(Math.PI*q/80):0;a+=curve(id,q)+turn;x+=Math.sin(a);z+=Math.cos(a);pts.push({x,z,a,y:elevation(id,s)})}paths.set(id+':'+choice,pts)}
export function pathPoint(id,entry,s){const pts=paths.get(id+':'+entry),v=clamp(s,0,pts.length-1),i=Math.floor(v),f=v-i,a=pts[i],b=pts[Math.min(i+1,pts.length-1)];return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f,a:a.a+(b.a-a.a)*f}}
export class Route {
 constructor(){this.reset()}
 reset(){this.id='town';this.entry='straight';this.s=0;this.origin={x:0,z:0,a:0};this.choice='straight';this.explicit=false;this.history=[];this.visits={town:1,mountain:0,coast:0};this.transitions=0;this.travel=0;this.revision=0;this.lastJunction=null;this.lastChoiceAt=-Infinity}
 get road(){return ROADS[this.id]}
 get remaining(){return this.road.length-this.s}
 get region(){return this.road.region}
 get choosing(){return this.remaining<=125&&(this.id!=='wash'||this.s>=165)}
 select(angle){if(!this.choosing)return false;const c=angle<-.14?'left':angle>.14?'right':Math.abs(angle)<.075?'straight':null;if(!c)return false;this.choice=c;this.explicit=true;this.lastChoiceAt=this.travel;this.revision++;return true}
 world(id,entry,s,origin){const p=pathPoint(id,entry,s);return {x:origin.x+p.x*Math.cos(origin.a)+p.z*Math.sin(origin.a),z:origin.z+p.z*Math.cos(origin.a)-p.x*Math.sin(origin.a),y:p.y,a:origin.a+p.a,id,s,region:ROADS[id].region}}
 at(ahead=0,choice=this.choice){let id=this.id,entry=this.entry,s=this.s+ahead,o=this.origin;for(let n=0;n<5&&s>ROADS[id].length;n++){const end=this.world(id,entry,ROADS[id].length,o);s-=ROADS[id].length;const next=connection(id,n===0?choice:'straight',end);id=next.id;entry=next.entry;o=next.origin;s+=next.start}return this.world(id,entry,Math.max(0,s),o)}
 advance(delta){if(!(delta>0))return;this.s+=delta;this.travel+=delta;while(this.s>=this.road.length){const from=this.id,length=this.road.length,c=this.choice,end=this.world(from,this.entry,length,this.origin),overshoot=this.s-length,at=this.travel-overshoot,next=connection(from,c,end);this.lastJunction={from,choice:c,origin:{x:end.x,z:end.z,a:wrap(end.a)},at};this.id=next.id;this.entry=next.entry;this.origin=next.origin;this.s=overshoot+next.start;this.history.push({from,to:this.id,choice:c,explicit:this.explicit,at});if(this.history.length>24)this.history.shift();this.transitions++;this.visits[this.region]++;this.choice='straight';this.explicit=false;this.revision++}}
 get feature(){if(this.id==='construction')return 'construction';if(this.id==='wash')return this.s<95?'washApproach':this.s<110?'foam':this.s<125?'brush':this.s<140?'water':this.s<155?'dry':'washExit';if(this.id==='crossing')return 'crossing';const u=this.s/this.road.length;if(this.id==='roundabout')return 'roundabout';if(this.id==='mountain')return u<.48?'climb':u<.7?'seaView':'descent';if(this.id==='ridge')return u>.28&&u<.8?'seaView':'climb';if(this.id==='tunnel')return this.s>=55&&this.s<210?'tunnel':this.s>=210&&this.s<260?'opening':'approach';if(this.id==='bridge')return this.s>45&&this.s<365?'bridge':'shore';return this.region==='coast'?'coast':'town'}
}

export function connection(from,choice,end){const id=ROADS[from].links[choice],loop=from==='roundabout'&&id==='roundabout',entry=loop?'straight':choice,start=loop?80:0;return {id,entry,start,origin:{x:end.x-start*Math.sin(end.a),z:end.z-start*Math.cos(end.a),a:wrap(end.a)}}}
