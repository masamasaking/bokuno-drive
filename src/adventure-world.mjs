import {World} from './world.mjs?rev=reviewed-20261103-r1';
import {ROADS,CHOICES} from './routes.mjs?rev=reviewed-20261103-r1';
import {cameraPoint,screenPoint,clipNear,roadSections,junctionView,branchPoint} from './road-view.mjs?rev=reviewed-20261103-r1';
const W=1448,H=1086;
const rounded=(c,...args)=>{if(typeof c.roundRect==='function')c.roundRect(...args);else c.rect(...args.slice(0,4))};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class AdventureWorld extends World {
 paint(s){if(!s.adventure)return super.paint(s);const {canvas,ctx}=this;ctx.save();ctx.scale(canvas.width/W,canvas.height/H);ctx.clearRect(0,0,W,H);
 const route=s.route,origin=route.at(),yaw=origin.a+s.headingError,skyline=183;
 const project=(offset,z,choice=route.choice,height=0)=>screenPoint(cameraPoint(route.at(z,choice),offset,origin,s.lane,yaw,height),s.look);
 const polygon=(pts,color)=>{if(pts.some(p=>p.depth!==undefined&&p.depth<1))return;ctx.fillStyle=color;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill()};
 const mesh=roadSections(route),junction=mesh.junction,previous=route.lastJunction;
 const background=(state,alpha)=>{ctx.save();ctx.globalAlpha=alpha;this.sky(state,ctx,origin);this.terrain(state,ctx,skyline);ctx.restore()};
 const blend=previous?clamp((route.travel-previous.at)/70,0,1):1;
 if(blend<1){background({region:s.region==='mountain'?'mountain':ROADS[previous.from].region,feature:'',headingError:s.headingError,look:s.look},1);background(s,blend)}else background(s,1);
 // Lay every shoulder first, then the complete joined asphalt surface. A sibling
 // shoulder can no longer erase the road already drawn by another branch.
 const strips=mesh.sections.filter(q=>Math.cos(q.a.a-yaw)>.025||Math.cos(q.b.a-yaw)>.025).map(segment=>({...segment,depth:(cameraPoint(segment.a,0,origin,s.lane,yaw).depth+cameraPoint(segment.b,0,origin,s.lane,yaw).depth)/2})).sort((a,b)=>b.depth-a.depth);
 const strip=(segment,left,right,color)=>{const pts=clipNear([cameraPoint(segment.a,left,origin,s.lane,yaw),cameraPoint(segment.a,right,origin,s.lane,yaw),cameraPoint(segment.b,right,origin,s.lane,yaw),cameraPoint(segment.b,left,origin,s.lane,yaw)]);if(pts.length<3)return;polygon(pts.map(p=>screenPoint(p,s.look)),color)};
 for(const q of strips)strip(q,-6.9,6.9,q.a.id==='bridge'?'#b8b5a7':q.a.region==='coast'?'#d8c99a':'#a5ad83');
 // One shared screen-depth gradient keeps branch joins seamless.
 const asphalt=ctx.createLinearGradient(0,skyline,0,600);asphalt.addColorStop(0,'#788280');asphalt.addColorStop(.42,'#687374');asphalt.addColorStop(1,'#535e60');
 for(const q of strips)strip(q,-5.9,5.9,asphalt);
 // Leave the open junction clear of overlapping center lines and internal edges.
 for(const q of strips){if(!q.mark)continue;for(const side of [-1,1])strip(q,side*5.70,side*5.82,'#eee7ce');if(Math.floor(q.a.travel/5)%2===0)strip(q,-.055,.055,'#e5e0cb')}
 if(s.playMode.roadGuidance&&(route.choosing||route.lastJunction&&route.travel-route.lastJunction.at<45))this.roadArrows(s,ctx);
 // Scenery and traffic are sorted together, far to near; fixed bounded count.
 const objects=[];const first=Math.floor(s.distance/24)*24;
 for(let u=first;u<s.distance+160;u+=24){const z=u-s.distance;if(z<4||junction&&Math.abs(route.travel+z-junction.at)<100)continue;const p=route.at(z),n=Math.floor((s.distance+z)/18);for(const side of [-1,1])objects.push({type:'scenery',z,p,n,side})}
 for(const car of s.traffic){const z=car.z-s.distance;if(z>2&&z<165)objects.push({type:'car',z,car})}
 for(const cone of s.cones){const z=cone.z-s.distance;if(z>2&&z<100)objects.push({type:'cone',z,cone})}
 for(const o of objects)o.depth=o.type==='car'&&this.trafficDepth?this.trafficDepth(s,o.car,o.z):project(0,o.z).depth;if(this.structures)objects.push(...this.structures(s,ctx));objects.sort((a,b)=>b.depth-a.depth);
 for(const o of objects){if(o.type==='structure'){o.draw();continue}if(o.type==='car')this.drawTraffic(s,ctx,project,o.car,o.z);else if(o.type==='cone')this.cone(ctx,project(o.cone.x,o.z));else this.scenery(ctx,project,o)}
 if(!this.structures){this.bridge(s,ctx,project,polygon);this.signal(s,ctx,project);this.tunnel(s,ctx,project)}
 if(route.choosing){if(s.playMode.roadGuidance)this.destinationLandmarks(s,ctx);else this.signs(s,ctx);}
 // A tiny destination emblem, no task score or success/failure instruction.
 ctx.save();ctx.globalAlpha=route.choosing?0:.88;ctx.fillStyle='#163d46';ctx.beginPath();rounded(ctx,835,15,225,40,15);ctx.fill();ctx.fillStyle='#fff9df';ctx.font='bold 23px sans-serif';ctx.textAlign='center';ctx.fillText(route.road.name,947,43);ctx.restore();ctx.restore();
 }
 // Bounded, deterministic light/material cues; no per-frame random grain.
 terrain(s,c,skyline){
  const coast=s.region==='coast',town=s.region==='town',g=c.createLinearGradient(0,skyline,0,600);
  g.addColorStop(0,coast?'#91bec5':town?'#afb69b':'#9ca98b');
  g.addColorStop(.45,coast?'#659ea9':town?'#8b9b79':'#708963');
  g.addColorStop(1,coast?'#477d8b':town?'#6e805d':'#516e4d');
  c.fillStyle=g;c.fillRect(0,skyline,W,600);
  if(coast){
   // Short, soft reflections replace full-width ruler-like stripes.
   c.strokeStyle='#d4e4d744';c.lineWidth=1.5;c.beginPath();
   for(let row=0;row<12;row++){const y=skyline+8+row*row*1.5;for(let col=0;col<4;col++){const x=col*410+(row%2)*91-90;c.moveTo(x,y);c.quadraticCurveTo(x+45+row*3,y-1.5,x+100+row*7,y);}}
   c.stroke();
  }
 }
 drawTraffic(s,c,project,car,z){this.vehicle(c,project(car.lane,z),car)}
 sky(s,c,origin){const coast=s.region==='coast',mountain=s.region==='mountain';const g=c.createLinearGradient(0,0,0,330);g.addColorStop(0,coast?'#83c9e6':'#8bbbd2');g.addColorStop(1,'#f2ebcc');c.fillStyle=g;c.fillRect(0,0,W,600);
 const drift=-s.headingError*520-s.look*180; c.fillStyle='#fff8eaaa';for(const [x,y,r] of [[180,66,38],[460,98,25],[1030,60,32]]){c.beginPath();c.ellipse(x+drift,y,r*2,r*.6,0,0,Math.PI*2);c.fill()}
 if(mountain&&s.feature==='seaView'){c.fillStyle='#76aeba';c.fillRect(520+drift*.18,160,430,23);for(const side of [-1,1]){c.fillStyle='#789573';c.beginPath();c.moveTo(side<0?-100:1600,350);c.lineTo(side<0?-100:1600,155);c.lineTo(side<0?240:1200,105);c.lineTo(side<0?600:870,183);c.lineTo(side<0?600:870,350);c.fill()}}else if(mountain&&!coast){for(let layer=0;layer<2;layer++){const ridge=c.createLinearGradient(0,80,0,270);ridge.addColorStop(0,layer?'#6f8774':'#9aaea5');ridge.addColorStop(1,layer?'#a0b09a':'#c3cbbc');c.fillStyle=ridge;c.beginPath();c.moveTo(-100,250);for(let x=-100;x<=1600;x+=100)c.lineTo(x+drift*(layer+1)*.3,170-60*Math.sin(x/130+layer)**2-layer*15);c.lineTo(1600,350);c.lineTo(-100,350);c.fill()}}
 else if(coast){c.fillStyle='#5eacc1';c.fillRect(0,177,W,200);c.fillStyle='#f4d697';c.beginPath();c.moveTo(0,198);c.quadraticCurveTo(500,187,740,210);c.lineTo(0,270);c.fill();c.fillStyle='#7baca2';c.beginPath();c.moveTo(840+drift,184);c.quadraticCurveTo(990+drift,120,1190+drift,184);c.fill()}
 else {const alpha=c.globalAlpha;c.globalAlpha=alpha*.32;c.drawImage(this.images.landscape,-76+drift*.2,-650,1600,1200);c.globalAlpha=alpha}
 }
 scenery(c,project,o){const {z,p,n,side}=o;const point=project(side*(p.region==='town'?8:8.5),z);if(point.depth<2)return;const k=point.scale; c.save();c.translate(point.x,point.y);
 if(p.id==='tunnel'&&p.s>50&&p.s<215){c.restore();return}
 if(p.id==='bridge'&&p.s>40&&p.s<370){c.restore();return}
 // Small contact shadows anchor scenery without darkening the road.
 c.fillStyle='#263c2926';c.beginPath();c.ellipse(side*k*.45,0,k*1.6,k*.22,0,0,Math.PI*2);c.fill();
 if(p.id==='roundabout'&&side<0){c.fillStyle='#6a9c6e';c.beginPath();c.ellipse(0,-k*.3,k*1.7,k*.6,0,0,Math.PI*2);c.fill();c.fillStyle='#f0cf78';for(let j=-1;j<=1;j++){c.beginPath();c.arc(j*k*.7,-k*.7,k*.12,0,Math.PI*2);c.fill()}}
 else if(p.region==='town'&&n%3!==0){const w=k*(2.5+(n%2)),h=k*(3.6+(n%3));const wall=c.createLinearGradient(-w/2,-h,w/2,0);wall.addColorStop(0,['#e7cfac','#d3d9ce','#dfc4af'][Math.abs(n)%3]);wall.addColorStop(1,['#bea787','#a7b2a5','#bba08d'][Math.abs(n)%3]);c.fillStyle=wall;c.fillRect(-w/2,-h,w,h);c.fillStyle='#35463b18';c.fillRect(w*.3,-h,w*.2,h);c.fillStyle='#f4ebd03d';c.fillRect(-w/2,-h,w*.025,h);c.fillStyle='#777d83';c.beginPath();c.moveTo(-w*.62,-h);c.lineTo(0,-h-k*1.1);c.lineTo(w*.62,-h);c.fill();c.fillStyle='#34443d30';c.fillRect(-w/2,-h,w,k*.12);c.fillStyle='#52717a';for(let row=0;row<2;row++)for(let col=0;col<2;col++){const x=-w*.35+col*w*.45,y=-h+k*.6+row*k*1.3;c.fillRect(x,y,w*.23,k*.7);c.fillStyle='#c5d8ce66';c.fillRect(x,y,w*.23,k*.09);c.fillStyle='#52717a';}c.fillStyle='#7f806f';c.fillRect(-w*.12,-k*1.2,w*.24,k*1.2)}
 else if(p.region==='coast'){if(n%2===0){c.strokeStyle='#827456';c.lineWidth=Math.max(2,k*.22);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(k*.4,-k*2,k*.15,-k*3.4);c.stroke();c.fillStyle='#558d68';for(let j=0;j<5;j++){const a=j*Math.PI*.4;c.beginPath();c.ellipse(Math.cos(a)*k*.8,-k*3.4+Math.sin(a)*k*.35,k*1.1,k*.25,a,0,Math.PI*2);c.fill()}}else{c.fillStyle='#c5b99a';c.beginPath();c.ellipse(0,-k*.25,k*.9,k*.4,0,0,Math.PI*2);c.fill()}}
 else{const h=4200/Math.max(2,point.depth);c.drawImage(this.images.tree,-h/3,-h,h*2/3,h)}c.restore();
 }
 vehicle(c,p,car){if(p.depth<1.5)return;const k=p.scale,w=k*1.8,h=k*(car.kind==='bus'?2.8:2.6);c.save();c.translate(p.x,p.y);c.fillStyle='#24393d55';c.beginPath();c.ellipse(0,0,w*.7,k*.35,0,0,Math.PI*2);c.fill();c.fillStyle='#263b42';c.fillRect(-w*.48,-h*.16,w*.18,h*.22);c.fillRect(w*.3,-h*.16,w*.18,h*.22);c.fillStyle=car.kind==='bus'?'#efc358':'#a2c7c6';c.beginPath();rounded(c,-w/2,-h,w,h,Math.max(2,k*.12));c.fill();c.fillStyle='#46717e';c.fillRect(-w*.38,-h*.88,w*.76,h*.32);if(car.kind==='truck'){c.fillStyle='#e3e8df';c.fillRect(-w*.43,-h*.49,w*.86,h*.32);c.strokeStyle='#a7b8b2';c.lineWidth=Math.max(1,k*.025);c.beginPath();c.moveTo(0,-h*.49);c.lineTo(0,-h*.17);c.stroke()}else {c.fillStyle='#fff3c8';c.fillRect(-w*.45,-h*.45,w*.9,h*.14);c.fillStyle='#365d67';c.font=`bold ${Math.max(5,k*.25)}px sans-serif`;c.textAlign='center';c.fillText('BUS',0,-h*.21)}c.fillStyle=car.speed<1?'#ff8c76':'#bd6555';c.fillRect(-w*.4,-h*.13,w*.14,h*.07);c.fillRect(w*.26,-h*.13,w*.14,h*.07);c.restore()}
 cone(c,p){const k=p.scale;c.save();c.translate(p.x,p.y);c.fillStyle='#e8a45f';c.beginPath();c.moveTo(-k*.3,0);c.lineTo(0,-k*.85);c.lineTo(k*.3,0);c.fill();c.strokeStyle='#fff1d2';c.lineWidth=k*.14;c.beginPath();c.moveTo(-k*.16,-k*.35);c.lineTo(k*.16,-k*.35);c.stroke();c.restore()}
 bridge(s,c,project,polygon){for(let z=145;z>3;z-=6){const p=s.route.at(z);if(p.id!=='bridge'||p.s<45||p.s>365)continue;for(const side of [-1,1]){const a=project(side*6,z),b=project(side*6,z+6);if(a.depth<1||b.depth<1)continue;c.strokeStyle='#e5ded0';c.lineWidth=Math.max(1,a.scale*.09);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x,a.y-a.scale*1.4);c.lineTo(b.x,b.y-b.scale*1.4);c.stroke();if(Math.floor(p.s/6)%9===0){c.strokeStyle='#d2e3df';c.lineWidth=a.scale*.25;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x,a.y-a.scale*5);c.stroke()}}}}
 signal(s,c,project){const z=s.stopLine-s.distance;if(s.passedSignal||z<2||z>105)return;const p=project(0,z),k=clamp(p.scale*.2,.3,1.35),y=p.y-95*k;c.strokeStyle='#8e9d96';c.lineWidth=5*k;c.beginPath();c.moveTo(p.x+80*k,p.y);c.lineTo(p.x+80*k,y);c.lineTo(p.x,y);c.stroke();c.fillStyle='#273e42';c.beginPath();rounded(c,p.x-70*k,y-32*k,140*k,46*k,10*k);c.fill();for(const [i,color] of ['green','yellow','red'].entries()){c.fillStyle=s.light===color?(color==='red'?'#ff7965':'#6ae9a8'):'#526662';c.beginPath();c.arc(p.x+(i-1)*44*k,y-9*k,14*k,0,Math.PI*2);c.fill()}const a=project(-5.5,z),b=project(5.5,z);c.strokeStyle='#f5edd6';c.lineWidth=Math.max(2,p.scale*.15);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}
 tunnel(s,c,project){const r=s.route,next=ROADS[r.id].links[r.choice],entranceGap=r.id==='tunnel'?55-r.s:next==='tunnel'?r.remaining+55:Infinity;
 if(entranceGap>1&&entranceGap<150){const p=project(0,entranceGap),k=clamp(p.scale,0,115);if(p.depth>1){c.fillStyle='#727f77';c.beginPath();rounded(c,p.x-k*7,p.y-k*6,k*14,k*6,k*5);c.fill();c.fillStyle='#253a41';c.beginPath();rounded(c,p.x-k*5.9,p.y-k*5,k*11.8,k*5,k*4);c.fill();c.fillStyle='#eef4d8';c.fillRect(p.x-k*.8,p.y-k*3,k*1.6,k*1.5)}}
 if(r.id==='tunnel'&&r.s>=55&&r.s<210){const progress=(r.s-55)/155,exitScale=.15+.85*progress**3;const openingW=310+800*exitScale,openingTop=105-100*exitScale,cx=clamp(project(0,Math.max(20,210-r.s)).x,200,1248);c.save();c.fillStyle='#20343c';c.beginPath();c.rect(0,0,W,600);c.moveTo(cx-openingW/2,600);c.lineTo(cx+openingW/2,600);c.lineTo(cx+openingW/2,openingTop+50);c.quadraticCurveTo(cx,openingTop-80,cx-openingW/2,openingTop+50);c.closePath();c.fill('evenodd');c.strokeStyle='#5b7376';c.lineWidth=18;for(let i=0;i<3;i++){const v=((r.s/24+i/3)%1),w=500+1200*v;c.beginPath();c.moveTo(cx-w/2,600);c.lineTo(cx-w/2,160-180*v);c.quadraticCurveTo(cx,-120-240*v,cx+w/2,160-180*v);c.lineTo(cx+w/2,600);c.stroke()}c.fillStyle='#ffe9a1';for(let i=0;i<5;i++){const z=12+i*25-(r.s%25),p=project(0,Math.max(3,z),r.choice,4);c.fillRect(p.x-30/Math.max(1,z)*5,Math.max(15,p.y),60/Math.max(1,z)*5,4)}c.restore()}
 }
 icon(c,id,x,y,size){const region=ROADS[id]?.region||id;c.save();c.translate(x,y);c.scale(size/40,size/40);if(id==='tunnel'){c.fillStyle='#8c9c93';c.beginPath();rounded(c,-23,-21,46,42,20);c.fill();c.fillStyle='#31555f';c.beginPath();rounded(c,-13,-13,26,34,12);c.fill();c.fillStyle='#f4d67d';c.fillRect(-3,-9,6,5)}else if(id==='bridge'){c.strokeStyle='#4893a9';c.lineWidth=4;c.beginPath();c.moveTo(-23,15);c.quadraticCurveTo(0,3,23,15);c.stroke();c.strokeStyle='#637d83';c.beginPath();c.moveTo(-22,-3);c.lineTo(22,-3);c.moveTo(-15,-18);c.lineTo(-15,14);c.moveTo(15,-18);c.lineTo(15,14);c.moveTo(-15,-15);c.quadraticCurveTo(0,6,15,-15);c.stroke()}else if(id==='roundabout'){c.strokeStyle='#5a987d';c.lineWidth=7;c.beginPath();c.arc(0,0,16,.2,Math.PI*1.85);c.stroke();c.fillStyle='#5a987d';c.beginPath();c.moveTo(11,-17);c.lineTo(23,-9);c.lineTo(9,-6);c.fill()}else if(region==='mountain'){c.fillStyle='#78aa83';c.beginPath();c.moveTo(-20,15);c.lineTo(-2,-18);c.lineTo(20,15);c.fill();c.fillStyle='#fff1d4';c.beginPath();c.moveTo(-9,-6);c.lineTo(-2,-18);c.lineTo(6,-6);c.fill();if(id==='ridge'){c.strokeStyle='#398fa7';c.lineWidth=5;c.beginPath();c.moveTo(-22,15);c.quadraticCurveTo(-10,4,0,15);c.quadraticCurveTo(10,26,22,15);c.stroke()}}else if(region==='coast'){c.strokeStyle='#469ab2';c.lineWidth=6;for(let yy=-6;yy<=12;yy+=12){c.beginPath();c.moveTo(-22,yy);c.quadraticCurveTo(-11,yy-13,0,yy);c.quadraticCurveTo(11,yy+13,22,yy);c.stroke()}}else{c.fillStyle='#dfaa7d';c.fillRect(-17,-4,34,23);c.fillStyle='#547a82';c.beginPath();c.moveTo(-23,-4);c.lineTo(0,-23);c.lineTo(23,-4);c.fill();c.fillStyle='#fff1d2';c.fillRect(-4,4,8,15)}c.restore()}
 // Paint belongs to the real outgoing roads, never screen-space button cards.
 roadArrows(s,c){const r=s.route,j=r.choosing?{from:r.id,choice:r.choice,origin:r.at(r.remaining)}:r.lastJunction,origin=r.at(),yaw=origin.a+s.headingError;
  // Repeated stencils on the approach stay on the asphalt as the car advances.
  for(const before of (r.choosing?[105,70,35,0]:[])){const z=r.remaining-before;if(z<4||z>75)continue;
   for(const choice of CHOICES){const side=choice==='left'?-1:choice==='right'?1:0,offset=side*2.6;
    const shape=side?[[ -.25,0],[.25,0],[.25,3],[1.15,3],[1.15,2],[2.1,3.6],[1.15,5.2],[1.15,4.2],[-.25,4.2]]:[[-.28,0],[.28,0],[.28,4],[1,4],[0,7],[-1,4],[-.28,4]];
    const pts=clipNear(shape.map(([x,d])=>cameraPoint(r.at(z+d),offset+(side?x*side:x),origin,s.lane,yaw)));
    if(pts.length<3)continue;c.save();c.fillStyle=choice===j.choice?'#fff1a8':'#ede8d5';c.beginPath();pts.map(p=>screenPoint(p,s.look)).forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();c.restore();
   }
  }
  for(const choice of CHOICES){const vertices=[[ -.55,18],[.55,18],[.55,30],[1.6,30],[0,40],[-1.6,30],[-.55,30]];
   const pts=clipNear(vertices.map(([x,z])=>cameraPoint(branchPoint(r,j,choice,z),x,origin,s.lane,yaw)));
   if(pts.length<3)continue;c.save();c.fillStyle=choice===j.choice?'#fff1a8':'#ede8d5';c.beginPath();pts.map(p=>screenPoint(p,s.look)).forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();c.restore();
  }
 }
 destinationPicture(s,c,choice,p,size){this.icon(c,s.route.road.links[choice],p.x,p.y,size)}
 destinationLandmarks(s,c){const r=s.route,j={from:r.id,origin:r.at(r.remaining)},origin=r.at(),yaw=origin.a+s.headingError;
  // Small unframed destination pictures hover over each actual branch in the distance.
  // No text is required to recognise sea, mountain, town or the play destinations.
  for(const choice of CHOICES){const world=branchPoint(r,j,choice,55),p=screenPoint(cameraPoint(world,0,origin,s.lane,yaw,2.7),s.look);
   if(p.depth<8||p.x<45||p.x>1403||p.y<35||p.y>330)continue;
   const size=clamp(p.scale*4,26,44);c.save();c.globalAlpha=.95;this.destinationPicture(s,c,choice,p,size);c.restore();
  }
 }
 signs(s,c){const r=s.route,chosen=r.choice;const x=515,y=20,w=130,h=82;c.save();for(let i=0;i<3;i++){const choice=CHOICES[i],nextId=r.road.links[choice],next=ROADS[nextId],xx=x+i*(w+12);c.fillStyle=choice===chosen?'#fff2bd':'#e4efe5';c.strokeStyle=choice===chosen?'#eac86d':'#82a9a7';c.lineWidth=choice===chosen?5:2;c.beginPath();rounded(c,xx,y,w,h,20);c.fill();c.stroke();this.icon(c,nextId,xx+38,y+29,31);c.strokeStyle='#285a67';c.lineWidth=5;c.lineCap='round';c.lineJoin='round';const ax=xx+96,ay=y+29;c.beginPath();if(choice==='straight'){c.moveTo(ax,ay+19);c.lineTo(ax,ay-18);c.moveTo(ax-12,ay-6);c.lineTo(ax,ay-18);c.lineTo(ax+12,ay-6)}else {const dir=choice==='left'?-1:1;c.moveTo(ax-dir*17,ay+12);c.lineTo(ax-dir*17,ay);c.lineTo(ax+dir*17,ay);c.moveTo(ax+dir*6,ay-11);c.lineTo(ax+dir*17,ay);c.lineTo(ax+dir*6,ay+11)}c.stroke();c.fillStyle='#28535c';c.font='bold 18px sans-serif';c.textAlign='center';c.fillText(r.id==='roundabout'&&choice==='left'?'もう いっしゅう':nextId==='construction'?'こうじ':nextId==='wash'?'せんしゃ':nextId==='crossing'?'でんしゃ':nextId==='shoreline'?'うみのみち':nextId==='ridge'?'みはらし':nextId==='tunnel'?'トンネル':nextId==='bridge'?'はし':nextId==='roundabout'?'ぐるっと':next.region==='town'?'まち':next.region==='mountain'?'やま':'うみ',xx+w/2,y+68)}c.restore()}
}
