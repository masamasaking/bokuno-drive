// Characterization: SPEC states model runs at the normal (29) tier of A≈243 s, B≈192 s, C≈271 s.
// The autopilot mirrors tests/story.test.mjs (follow guidance, one brake near the target, relaunch on green or before a signal).
import test from 'node:test';import assert from 'node:assert/strict';
import {ready,step} from './helpers.mjs';
function modelRun(kind){const {s,b}=ready(kind);let seconds=1.35,lastStage=b.mission.stage,stopKey='',maxLevel=1;s.accelerate();
 for(let i=0;i<12000&&b.mission.stage!=='complete';i++){
  if(s.route.choosing&&b.direction)s.selectRoute(b.direction==='left'?-.7:b.direction==='right'?.7:0);
  const t=b.target,gap=t?.at-s.route.s,key=b.mission.stage+':'+s.route.transitions;
  if(t&&s.route.id===t.road&&gap<14&&gap>-18&&s.moving&&stopKey!==key){s.brake();stopKey=key}
  if(!s.moving&&b.celebrate===0&&(!t||s.route.id!==t.road||Math.abs(gap)>=18||b.mission.stage!==lastStage)&&(s.light==='green'||s.distance<s.stopAt-15))s.accelerate();
  step(s,b);seconds+=.05;lastStage=b.mission.stage;maxLevel=Math.max(maxLevel,s.speedLevel);
  if(!s.moving&&b.celebrate===0&&b.mission.stage==='loaded'&&s.route.id==='roundabout')s.accelerate();
 }
 return {stage:b.mission.stage,seconds,distance:s.distance,maxLevel}}
for(const [kind,label,expected,distance] of [['bread','A',243.35,1756.2],['passenger','B',192.2,1411.5],['helmet','C',271.05,1891.4]]){
 test(`char: model run ${label} (${kind}) completes in ${expected}s at the normal tier`,()=>{
  const r=modelRun(kind);assert.equal(r.stage,'complete');assert.equal(r.maxLevel,1);
  assert.ok(Math.abs(r.seconds-expected)<.5,`${r.seconds}`);assert.ok(Math.abs(r.distance-distance)<1,`${r.distance}`);
 });
}
