// Characterization: numeric thresholds of driving helpers as implemented in public4.
import test from 'node:test';import assert from 'node:assert/strict';
import {pedalVisual} from '../../src/pedal-visual.mjs';
import {Signals} from '../../src/signals.mjs';
import {fitViewport} from '../../src/viewport.mjs';
import {isPortrait,PauseCoordinator} from '../../src/pause-coordinator.mjs';
import {bindHoldAction} from '../../src/hold-action.mjs';
import {SPEEDS} from '../../src/long-drive.mjs';
import {ready,step,near} from './helpers.mjs';

test('char: junction assistance caps at 5.5 m/s (19.8 km/h) within 22 m of the fork; gas override lifts it',()=>{
 const {s}=ready();s.traffic=[];s.route.id='town';s.speedLevel=3;s.junctionOverrideFor=-1;
 for(const remaining of [22,10,0]){s.route.s=240-remaining;assert.ok(near(s.cruiseSpeed,5.5),String(remaining));assert.ok(s.slowReasons.includes('junction'))}
 s.route.s=240-60;assert.ok(near(s.cruiseSpeed,Math.sqrt(5.5**2+3*38)));
 s.route.s=240-105;assert.equal(s.cruiseSpeed,SPEEDS[3]);assert.deepEqual(s.slowReasons,[]);
 s.route.s=240-22;s.junctionOverrideFor=s.route.transitions;assert.equal(s.cruiseSpeed,SPEEDS[3]);
});
test('char: junction gas override does not lift the following-traffic cap; brake re-arms assistance',()=>{
 const {s}=ready();s.route.id='town';s.route.s=240-22;s.speedLevel=3;s.junctionOverrideFor=s.route.transitions;
 s.traffic=[{id:'t',kind:'truck',z:s.distance+10,lane:s.lane,baseLane:s.lane,speed:0,desired:0,onRoute:true}];
 assert.ok(near(s.cruiseSpeed,Math.sqrt(3.2*2)));assert.deepEqual(s.slowReasons,['traffic']);
 s.moving=true;s.speed=5;s.brake();assert.equal(s.junctionOverrideFor,-1);
});
test('char: engine OFF is refused after departure, but allowed again after exit and re-entry (hasDeparted resets)',()=>{
 const {s,b}=ready();s.accelerate();step(s,b,40);s.brake();step(s,b,40);s.shift('P');
 assert.equal(s.hasDeparted,true);assert.equal(s.toggleEngine(),false);
 const d=s.distance;assert.ok(d>0);assert.equal(s.exit(),true);s.enter();assert.equal(s.hasDeparted,false);assert.equal(s.distance,d);
 s.startEngine();step(s,b,27);assert.equal(s.engineOn,true);assert.equal(s.stopEngine(),true);assert.equal(s.engineOn,false);
});
test('char: pedal picture tiers switch at 8.05 / 12.05 m/s with 8.2 / 12.2 hysteresis',()=>{
 const st=v=>({engineOn:true,speed:v,distance:0});
 assert.equal(pedalVisual(st(8.05),8.05).tier,1);assert.equal(pedalVisual(st(8.06),8.06).tier,2);
 assert.equal(pedalVisual(st(12.05),12.05).tier,2);assert.equal(pedalVisual(st(12.06),12.06).tier,3);
 assert.equal(pedalVisual(st(8.2),8.2,1).tier,1);assert.equal(pedalVisual(st(8.21),8.21,1).tier,2);
 assert.equal(pedalVisual(st(12.2),12.2,2).tier,2);assert.equal(pedalVisual(st(12.21),12.21,2).tier,3);
 assert.equal(pedalVisual(st(5),5-.0021).motion,'accelerating');assert.equal(pedalVisual(st(5),5-.002).motion,'moving');assert.equal(pedalVisual(st(5),5+.0021).motion,'slowing');
 assert.deepEqual(pedalVisual({engineOn:false,speed:3,distance:10}),{motion:'off',tier:0,roadOffset:4});
 assert.deepEqual(pedalVisual({engineOn:true,speed:0,distance:9}),{motion:'stopped',tier:0,roadOffset:1});
});
test('char: indicator blinks with a 0.45 s half period and frame step is clamped to 0.05 s',()=>{
 const g=new Signals();g.select(1);let toggles=0;const lit=[];for(let i=0;i<20;i++){if(g.tick(.05,0,false))toggles++;lit.push(g.lit)}
 // 1.0 s total -> boundaries crossed at 0.45 and 0.90
 assert.equal(toggles,2);assert.equal(lit[6],true);assert.equal(lit[9],false);assert.equal(lit[18],true);
 const h=new Signals();h.select(-1);h.tick(10,0,false);assert.ok(near(h.phase,.05));
});
test('char: 4:3 viewport is 1448x1086 scaled and centred inside safe-area insets',()=>{
 assert.deepEqual(fitViewport({width:1448,height:1086}),{width:1448,height:1086,left:0,top:0,scale:1});
 const v=fitViewport({width:1200,height:600,insets:{left:20,right:20,top:10,bottom:-5}});
 assert.ok(near(v.scale,590/1086));assert.ok(near(v.height,590));assert.ok(near(v.top,10));assert.ok(near(v.left,20+(1160-v.width)/2));
});
test('char: portrait detection prefers orientation type, then angle, only on touch devices',()=>{
 assert.equal(isPortrait({touch:true,type:'portrait-primary',width:2000,height:10}),true);
 assert.equal(isPortrait({touch:true,type:'landscape-primary',width:10,height:2000}),false);
 assert.equal(isPortrait({touch:true,angle:180,width:2000,height:10}),true);
 assert.equal(isPortrait({touch:true,angle:-90,width:10,height:2000}),false);
 assert.equal(isPortrait({touch:false,type:'portrait-primary',width:2000,height:10}),false);
 assert.equal(isPortrait({width:100,height:100}),false);
});
test('char: only a portrait-first pause captures drive intent {level, override}',()=>{
 const mk=()=>{const {s}=ready();s.accelerate();s.accelerate();step(s,null,40);return s};
 {const s=mk(),p=new PauseCoordinator(s);assert.equal(s.speedLevel,2);p.add('portrait');assert.deepEqual(p.intent,{level:2,override:-1});assert.equal(p.add('portrait'),false)}
 {const s=mk(),p=new PauseCoordinator(s);p.add('blur');assert.equal(p.intent,null);p.add('portrait');assert.equal(p.intent,null);assert.equal(p.clearPortrait(),false)}
 {const s=mk(),p=new PauseCoordinator(s);p.add('portrait');p.add('manual');assert.equal(p.intent,null)}
});
test('char: reset hold defaults to 900 ms and fires once',()=>{
 const h={};let delay=null,fire=null,calls=0;const button={dataset:{},addEventListener(t,f){(h[t]??=[]).push(f)},setPointerCapture(){},getBoundingClientRect:()=>({left:0,right:10,top:0,bottom:10})};
 bindHoldAction(button,()=>calls++,{schedule:(fn,ms)=>{delay=ms;fire=fn;return 1},unschedule(){}});
 for(const f of h.pointerdown)f({pointerId:1,preventDefault(){}});assert.equal(delay,900);assert.equal(button.dataset.holding,'true');fire();assert.equal(calls,1);assert.equal(button.dataset.holding,'false');
});
