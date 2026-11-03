import {AdventureWorld} from './adventure-world.mjs?rev=reviewed-20261103-r1';
import {ROADS} from './routes.mjs?rev=reviewed-20261103-r1';
import {cameraPoint,screenPoint,clipNear} from './road-view.mjs?rev=reviewed-20261103-r1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const trainPose=clock=>({visible:clock!==null&&clock>=1&&clock<=12.5,lead:-90+(clock-1)*24,tail:-90+(clock-1)*24-26.8});
export class PlayWorld extends AdventureWorld {
 geometry(s,c){const origin=s.route.at(),yaw=origin.a+s.headingError;
 const camera=(x,z,h=0)=>cameraPoint(s.route.at(z),x,origin,s.lane,yaw,h);
 const point=(x,z,h=0)=>screenPoint(camera(x,z,h),s.look);
 const submit=(z,draw,depth=point(0,z).depth)=>{if(this.sceneCommands)this.sceneCommands.push({type:'structure',z,depth,draw});else draw()};
 const quad=(vertices,color)=>{const pts=clipNear(vertices.map(([x,z,h=0])=>camera(x,z,h)));if(pts.length<3)return;const screen=pts.map(p=>screenPoint(p,s.look));submit(vertices.reduce((n,p)=>n+p[1],0)/vertices.length,()=>{c.fillStyle=color;c.beginPath();screen.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill()},pts.reduce((n,p)=>n+p.depth,0)/pts.length)};return {point,quad,submit};

 }
 trafficDepth(s,car,z){if(!car.world)return this.geometry(s,this.ctx).point(0,z).depth;const origin=s.route.at();return cameraPoint(car.world,car.lane,origin,s.lane,origin.a+s.headingError).depth}
 structures(s,c){this.sceneCommands=[];try{this.bridge(s,c);this.signal(s,c);this.tunnel(s,c);this.crossing(s,c);this.washStructure(s,c);this.roadToys?.(s,c);return this.sceneCommands}finally{this.sceneCommands=null}}
 bridge(s,c){const {quad}=this.geometry(s,c);for(let z=145;z>3;z-=6){const p=s.route.at(z);if(p.id!=='bridge'||p.s<45||p.s>365)continue;for(const side of [-1,1]){quad([[side*6,z,1.3],[side*6,z+6,1.3],[side*6,z+6,1.5],[side*6,z,1.5]],'#e5ded0');quad([[side*5.9,z,0],[side*6.1,z,0],[side*6.1,z,1.5],[side*5.9,z,1.5]],'#d2e3df')}}}
 drawTraffic(s,c,project,car,z){if(!car.world){super.drawTraffic(s,c,project,car,z);return}const origin=s.route.at(),point=screenPoint(cameraPoint(car.world,car.lane,origin,s.lane,origin.a+s.headingError),s.look);c.save();c.globalAlpha=clamp((165-z)/20,0,1);this.vehicle(c,point,car);if(car.path?.choosing&&car.intent!=='straight'&&Math.floor(s.playTime*3)%2===0&&point.depth>2){const k=point.scale,side=car.intent==='left'?-1:1;c.fillStyle='#ffd56b';c.beginPath();c.arc(point.x+side*k*.68,point.y-k*.4,k*.12,0,Math.PI*2);c.fill()}c.restore()}
 signal(s,c){const z=s.stopLine-s.distance,post=z+10;if(post<.5||post>155)return;const {point,quad,submit}=this.geometry(s,c);
 // A roadside fixture: base, pole and lamp use one world position and scale.
 quad([[-7.55,post,0],[-7.35,post,0],[-7.35,post,2.15],[-7.55,post,2.15]],'#81948f');
 quad([[-8.9,post,1.75],[-6,post,1.75],[-6,post,2.55],[-8.9,post,2.55]],'#28434a');
 for(const [i,color] of ['green','yellow','red'].entries()){const p=point(-8.35+i*.9,post,2.15);if(p.depth<1.2)continue;submit(post,()=>{c.fillStyle=s.light===color?(color==='red'?'#ff7965':color==='green'?'#6ae9a8':'#f7d465'):'#526662';c.beginPath();c.arc(p.x,p.y,p.scale*.29,0,Math.PI*2);c.fill()},p.depth)}
 if(z>0)quad([[-5.65,z,0],[5.65,z,0],[5.65,z+.24,0],[-5.65,z+.24,0]],'#f5edd6');
 }
 tunnel(s,c){const r=s.route,next=ROADS[r.id].links[r.choice];if(r.id!=='tunnel'&&next!=='tunnel')return;const offset=r.id==='tunnel'?-r.s:r.remaining,start=offset+55,end=offset+210;if(start>165||end<0)return;const {point,quad,submit}=this.geometry(s,c);
 // Walls and ceiling are road geometry; the exit remains the real open road.
 for(let z=Math.min(end,165);z>Math.max(start,-4);z-=8){const near=Math.max(start,z-8);if(z<0)continue;for(const side of [-1,1])quad([[side*6.2,near,0],[side*6.2,z,0],[side*6.2,z,4.5],[side*6.2,near,4.5]],Math.floor((z-offset)/8)%2?'#42585d':'#3b5057');quad([[-6.2,near,4.5],[6.2,near,4.5],[6.2,z,4.5],[-6.2,z,4.5]],'#263c45')}
 if(start>0&&start<165){for(const side of [-1,1])quad([[side*6.8,start,0],[side*24,start,0],[side*19,start,7],[side*8,start,8],[side*6.8,start,4.9]],'#73896e');quad([[-8,start,4.9],[8,start,4.9],[8,start,8],[-8,start,8]],'#73896e')}
 for(const z of [start,end]){if(z>165)continue;for(const side of [-1,1])quad([[side*6.2,z,0],[side*6.8,z,0],[side*6.8,z,4.9],[side*6.2,z,4.9]],'#8c9d92');quad([[-6.8,z,4.5],[6.8,z,4.5],[6.8,z,4.9],[-6.8,z,4.9]],'#8c9d92')}
 for(let u=65;u<210;u+=20){const z=offset+u;if(z<1||z>160)continue;quad([[-.7,z,4.35],[.7,z,4.35],[.7,z+.8,4.35],[-.7,z+.8,4.35]],'#fff1b8');const p=point(0,z,4.35);if(p.depth>2){submit(z,()=>{c.save();c.globalAlpha=.12;c.fillStyle='#ffe8a4';c.beginPath();c.ellipse(p.x,p.y,p.scale*1.6,p.scale*.3,0,0,Math.PI*2);c.fill();c.restore()},p.depth)}}
 }
 paint(s){super.paint(s);if(!s.play)return;const c=this.ctx;c.save();c.scale(this.canvas.width/1448,this.canvas.height/1086);this.washWindow(s,c);c.restore()}
 crossing(s,c){const r=s.route,next=ROADS[r.id].links[r.choice];if(r.id!=='crossing'&&next!=='crossing')return;const offset=r.id==='crossing'?-r.s:r.remaining,z=offset+170;if(z>160||z<-8)return;const {quad,point,submit}=this.geometry(s,c);
 for(const zz of [z-1.5,z+1.5])quad([[-35,zz,0],[35,zz,0],[35,zz+.12,0],[-35,zz+.12,0]],'#b3beb7');
 const clock=r.id==='crossing'?s.crossing.clock:null;const closed=clock!==null&&clock<7.2;const angle=clock===null||clock>=7.2?Math.PI/2:clock<.7?(1-clock/.7)*Math.PI/2:clock<6.2?0:(clock-6.2)/1*Math.PI/2;
 for(const side of [-1,1]){const x=side*6.2;quad([[x-.12,z-5,0],[x+.12,z-5,0],[x+.12,z-5,2.7],[x-.12,z-5,2.7]],'#d7b757');const p=point(x,z-5,2.5);if(p.depth>1.2){submit(z-5,()=>{c.fillStyle=closed&&Math.floor(s.playTime*4)%2===0?'#ff795e':'#5b6865';c.beginPath();c.arc(p.x,p.y,p.scale*.22,0,Math.PI*2);c.fill()},p.depth)}
 for(let i=0;i<8;i++){const t0=i/8,t1=(i+1)/8,x0=x-side*6*t0*Math.cos(angle),x1=x-side*6*t1*Math.cos(angle),h0=.9+6*t0*Math.sin(angle),h1=.9+6*t1*Math.sin(angle);quad([[x0,z-5,h0],[x1,z-5,h1],[x1,z-5,h1+.13],[x0,z-5,h0+.13]],i%2?'#364b50':'#e7c55e')}}
 // Four visibly different cars, wheels and couplers; the full tail clears
 // the road before the barriers rise. Warning precedes the visible arrival.
 const train=trainPose(clock);if(train.visible){const lead=train.lead;for(let i=0;i<4;i++){const x=lead-i*7,body=['#d6e8df','#c4d9e4','#eed7a5','#d6e8df'][i];quad([[x-5.8,z+.2,.3],[x,z+.2,.3],[x,z+.2,2.7],[x-5.8,z+.2,2.7]],body);quad([[x-5.8,z,.75],[x,z,.75],[x,z,1.15],[x-5.8,z,1.15]],i%2?'#679eb0':'#4aa4a3');if(i===0)quad([[x,z,.3],[x+.8,z,.6],[x+.6,z,2.1],[x,z,2.7]],'#80b8bb');for(let j=0;j<3;j++){quad([[x-5.2+j*1.7,z,1.4],[x-4+j*1.7,z,1.4],[x-4+j*1.7,z,2.3],[x-5.2+j*1.7,z,2.3]],'#446c7c');const window=point(x-4.6+j*1.7,z-.02,1.75);if(window.depth>1.2)submit(z,()=>{c.fillStyle='#d8d9b5';c.beginPath();c.arc(window.x,window.y,window.scale*.12,0,Math.PI*2);c.fill()},window.depth)}for(const xx of [x-4.8,x-1]){const wheel=point(xx,z-.05,.26);if(wheel.depth>1.2)submit(z,()=>{c.fillStyle='#34494c';c.beginPath();c.arc(wheel.x,wheel.y,wheel.scale*.27,0,Math.PI*2);c.fill();c.fillStyle='#9aaea9';c.beginPath();c.arc(wheel.x,wheel.y,wheel.scale*.10,0,Math.PI*2);c.fill()},wheel.depth)}if(i<3)quad([[x-7,z,.45],[x-5.8,z,.45],[x-5.8,z,.65],[x-7,z,.65]],'#52696a')}}

 }
 washStructure(s,c){const r=s.route,next=ROADS[r.id].links[r.choice];if(r.id!=='wash'&&next!=='wash')return;const offset=r.id==='wash'?-r.s:r.remaining;if(offset+95>165||offset+155<-2)return;const {quad,point,submit}=this.geometry(s,c);
 // One recognisable open-ended wash bay, not isolated floating gates.
 for(let u=95;u<155;u+=5){const z=offset+u;quad([[-6.4,z,4.1],[6.4,z,4.1],[6.4,z+5,4.1],[-6.4,z+5,4.1]],'#6b9898');for(const side of [-1,1])quad([[side*6.4,z,0],[side*6.4,z+5,0],[side*6.4,z+5,3.2],[side*6.4,z,3.2]],u<125?'#a0c4bd':'#bad4cb')}
 for(const [i,u] of [95,110,125,140,155].entries()){const z=offset+u;for(const side of [-1,1])quad([[side*5.8,z,0],[side*6.4,z,0],[side*6.4,z,4.2],[side*5.8,z,4.2]],'#89beb6');quad([[-6.4,z,3.8],[6.4,z,3.8],[6.4,z,4.3],[-6.4,z,4.3]],i===4?'#84b894':'#9dcfc4');const p=point(0,z,3.35);if(p.depth>1.2&&z<150)submit(z,()=>{c.save();c.translate(p.x,p.y);c.scale(p.scale*.55,p.scale*.55);c.strokeStyle='#e8f5da';c.fillStyle='#e8f5da';c.lineWidth=.18;if(i===0){c.fillRect(-1.2,-.2,2.4,.7);for(const [x,y] of [[-.9,-1],[0,-1.35],[.9,-1]]){c.beginPath();c.arc(x,y,.25,0,Math.PI*2);c.fill()}}else if(i===4){c.beginPath();c.moveTo(0,.6);c.lineTo(0,-1);c.moveTo(-.7,-.3);c.lineTo(0,-1);c.lineTo(.7,-.3);c.stroke()}else {for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(j*.6,-1);c.lineTo(j*.6+.2,.5);c.stroke()}}c.restore()},p.depth)}
 // Spray nozzles, working side brushes and visible dryer fans belong to places.
 for(const u of [98,102,128,133]){const z=offset+u;for(const side of [-1,1]){quad([[side*5.7,z,2.9],[side*6,z,2.9],[side*6,z,3.3],[side*5.7,z,3.3]],'#557d85');quad([[side*5.7,z,3],[side*2.7,z+1,1],[side*2.9,z+1,1],[side*5.8,z,3]],u<110?'#e2f1e0':'#a5d9df')}}
 for(const side of [-1,1]){const z=offset+117;for(let i=0;i<14;i++){const x=side*(5.15+.32*Math.sin(s.playTime*6+i*.7));quad([[x-.22,z+i*.25,.1],[x+.22,z+i*.25,.1],[x+.22,z+i*.25,3.5],[x-.22,z+i*.25,3.5]],i%2?'#6f9fba':'#b5d1dd')}const fan=point(side*4.9,offset+145,3.1);if(fan.depth>1.2)submit(offset+145,()=>{c.save();c.translate(fan.x,fan.y);c.rotate(s.playTime*4);c.fillStyle='#608b90';for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);c.beginPath();c.ellipse(fan.scale*.3,0,fan.scale*.4,fan.scale*.12,0,0,Math.PI*2);c.fill()}c.restore()},fan.depth)}
 }
 washWindow(s,c){const r=s.route;if(r.id!=='wash'||r.s<95||r.s>=155)return;const v=s.washVisual;c.save();c.beginPath();c.rect(0,0,1448,365);c.clip();
 // Foam stays on the glass during brushing, then visibly washes away with distance.
 if(v.foam>0){c.fillStyle='#f2fff0';c.globalAlpha=.30*v.foam;for(let i=0;i<32;i++){const x=(i*137+38)%1448,y=(i*71)%350;c.beginPath();c.arc(x,y,22+i%4*9,0,Math.PI*2);c.fill()}}
 if(v.brush){c.globalAlpha=.35;c.strokeStyle='#8bb9ce';c.lineWidth=15;for(const side of [-1,1])for(let i=0;i<8;i++){const edge=side<0?0:1448,x=edge+(side<0?1:-1)*(25+i*16+20*Math.sin(s.playTime*6+i));c.beginPath();c.moveTo(x,15);c.quadraticCurveTo(x+side*20,180,x,365);c.stroke()}}
 if(v.water){c.strokeStyle='#b7e7e8';c.lineWidth=4;c.globalAlpha=.45;for(let i=0;i<26;i++){const x=i*57,y=(s.playTime*180+i*31)%440-60;c.beginPath();c.moveTo(x,y);c.lineTo(x-9,y+70);c.stroke()}}
 if(r.feature==='dry'){c.strokeStyle='#f0f7df';c.globalAlpha=.35*(1-v.dry);c.lineWidth=3;for(let i=0;i<6;i++){const y=40+i*48;c.beginPath();c.moveTo(150,y);c.quadraticCurveTo(700,y+Math.sin(s.playTime*3+i)*14,1300,y);c.stroke()}}c.restore();
 }

 icon(c,id,x,y,size){if(!['wash','crossing','shoreline'].includes(id)){super.icon(c,id,x,y,size);return}c.save();c.translate(x,y);c.scale(size/40,size/40);c.strokeStyle='#4d8c99';c.fillStyle='#8fc7bd';c.lineWidth=4;if(id==='wash'){c.fillRect(-17,-2,34,19);c.fillStyle='#4f8191';c.fillRect(-10,-12,20,12);c.fillStyle='#eaf9ed';for(const [xx,yy] of [[-18,-18],[0,-23],[18,-17]]){c.beginPath();c.arc(xx,yy,5,0,Math.PI*2);c.fill()}}else if(id==='crossing'){c.fillRect(-20,-14,40,29);c.fillStyle='#4f8191';c.fillRect(-14,-9,11,10);c.fillRect(3,-9,11,10);c.strokeStyle='#536e73';c.beginPath();c.moveTo(-23,20);c.lineTo(23,20);c.stroke()}else{c.beginPath();c.moveTo(-18,20);c.bezierCurveTo(25,7,-25,-7,18,-20);c.stroke()}c.restore()}
}
