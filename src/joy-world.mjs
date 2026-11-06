import {PlayWorld} from './play-world.mjs?rev=reviewed-20261103-r1';
import {ARCHES,PUDDLES} from './joy-drive.mjs?rev=reviewed-20261103-r1';
import {ROADS} from './routes.mjs?rev=reviewed-20261103-r1';
export class JoyWorld extends PlayWorld {
 paint(s){super.paint(s);if(!s.joy)return;const c=this.ctx;c.save();c.scale(this.canvas.width/1448,this.canvas.height/1086);this.weather(s,c);c.restore()}
 roadToys(s,c){const r=s.route,{quad,point,submit}=this.geometry(s,c),next=ROADS[r.id].links[r.choice];
 const at=id=>r.id===id?-r.s:next===id?r.remaining:Infinity;
 const archOffset=at('shoreline');for(const [i,a] of ARCHES.entries()){const z=archOffset+a.s;if(z<.5||z>155)continue;const color=i%2?'#d6bd76':'#83bfc5';for(const side of [-1,1])quad([[side*6.2,z,0],[side*6.5,z,0],[side*6.5,z,3.6],[side*6.2,z,3.6]],color);quad([[-6.5,z,3.35],[6.5,z,3.35],[6.5,z,3.65],[-6.5,z,3.65]],'#95afa5');quad([[a.x-1.8,z,3.35],[a.x+1.8,z,3.35],[a.x+1.8,z,3.65],[a.x-1.8,z,3.65]],color)}
 const waterOffset=at('ridge');for(const p of PUDDLES){const z=waterOffset+p.s;if(z<1||z>155)continue;quad([[p.x-1.6,z-1,0],[p.x+1.5,z-1.2,0],[p.x+1.8,z+1,0],[p.x-1.5,z+1.5,0]],'#78aab5');quad([[p.x-.9,z-.4,.01],[p.x+.7,z-.4,.01],[p.x+.9,z-.1,.01],[p.x-.7,z+.1,.01]],'#d1e4dc')}
 const offset=at('construction');if(offset+155<170&&offset+155>-30){for(let u=85;u<270;u+=24){const z=offset+u;for(const side of [-1,1]){const p=point(side*6.9,z);if(z>1&&p.depth>1.5)submit(z,()=>this.cone(c,p),p.depth)}}
 const z=offset+155,x=10.5;quad([[x-2,z,0],[x+2,z,0],[x+2,z,1],[x-2,z,1]],'#475652');quad([[x-1.8,z,.9],[x+1.4,z,.9],[x+1.4,z,2.5],[x-1.8,z,2.5]],'#e5b755');quad([[x-.8,z,1.8],[x+.8,z,1.8],[x+.8,z,3.2],[x-.8,z,3.2]],'#62919a');const h=3+Math.sin(s.story?s.story.excavatorPhase*3:s.playTime*.8)*.6;quad([[x+1,z,2],[x+3,z,h],[x+3.3,z,h+.3],[x+1,z,2.4]],'#e6bd62');quad([[x+3,z,h],[x+5,z,1],[x+5.3,z,1.2],[x+3.3,z,h+.3]],'#d8aa4f');quad([[x+4.7,z,.7],[x+6,z,.7],[x+6,z,1.3],[x+4.7,z,1.3]],'#6c7770')}
 }
 weather(s,c){c.save();c.beginPath();c.rect(0,0,1448,370);c.clip();
 if(s.nightLevel>.01){c.fillStyle='#20364a';c.globalAlpha=s.nightLevel*.24;c.fillRect(0,0,1448,370);c.globalAlpha=1;c.fillStyle='#f2e6b9';for(const [x,y] of [[340,42],[780,59],[1100,38]]){c.globalAlpha=s.nightLevel*.65;c.beginPath();c.arc(x,y,2.5,0,Math.PI*2);c.fill()}}
 if(s.lightsOn){const g=c.createLinearGradient(0,180,0,370);g.addColorStop(0,'#fff1ad05');g.addColorStop(1,'#fff1ad66');c.globalAlpha=.25+.55*s.nightLevel;c.fillStyle=g;c.beginPath();c.moveTo(260,370);c.lineTo(645,185);c.lineTo(803,185);c.lineTo(1190,370);c.fill()}
 c.globalAlpha=1;if(s.rainWetness>0){c.strokeStyle='#b7dbe2';c.lineWidth=2.5;c.globalAlpha=s.rainWetness;for(let i=0;i<30;i++){const x=(i*179+34)%1448,y=(i*79+s.playTime*22)%400-20;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-8,y+8,x-3,y+17);c.stroke()}}
 if(s.splash>0){c.fillStyle='#b5e3e2';c.globalAlpha=s.splash*.42;for(const side of [-1,1])for(let i=0;i<9;i++){const age=.55-s.splash,x=side<0?i*26:1448-i*26,y=360-(50+i*9)*s.splashSize*Math.sin(Math.min(1,age/.55)*Math.PI);c.beginPath();c.ellipse(x,y,14+s.splashSize*20,7+s.splashSize*14,side*.3,0,Math.PI*2);c.fill()}}
 if(s.archFlash>0){c.globalAlpha=s.archFlash*.8;c.strokeStyle='#ffe8a2';c.lineWidth=10;c.beginPath();c.moveTo(90,350);c.lineTo(90,25);c.lineTo(1358,25);c.lineTo(1358,350);c.stroke()}
 if(s.wipersOn||s.wiperPhase>0){c.globalAlpha=.85;c.strokeStyle='#354746';c.lineWidth=8;c.lineCap='round';const a=-.95+1.9*Math.sin(s.wiperPhase*Math.PI);for(const x of [460,980]){c.beginPath();c.moveTo(x,385);c.lineTo(x+Math.sin(a)*235,385-Math.cos(a)*235);c.stroke()}}c.restore()
 }
 icon(c,id,x,y,size){if(id!=='construction'){super.icon(c,id,x,y,size);return}c.save();c.translate(x,y);c.scale(size/40,size/40);c.fillStyle='#dfb45a';c.fillRect(-18,-2,24,16);c.fillStyle='#5d8c94';c.fillRect(-10,-16,13,14);c.strokeStyle='#dfb45a';c.lineWidth=6;c.beginPath();c.moveTo(3,-6);c.lineTo(15,-15);c.lineTo(23,6);c.stroke();c.restore()}
}
