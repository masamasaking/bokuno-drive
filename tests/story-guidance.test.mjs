import test from 'node:test';
import assert from 'node:assert/strict';
import {StoryBook,MISSIONS} from '../src/story.mjs';
import {JoyDrive} from '../src/joy-drive.mjs';
import {missionHint,renderMissionHint} from '../src/story-guidance.mjs';
for(const kind of Object.keys(MISSIONS))test(kind+' guidance follows acceptance, destination, stop, exchange and safety priority',()=>{
 const s=new JoyDrive(),b=new StoryBook(s);assert.equal(missionHint(s,b),null);b.accept(kind);
 assert.equal(missionHint(s,b).phase,'accepted');s.enter();s.engineOn=true;s.guide='';s.notice='';s.hasDeparted=true;
 assert.equal(missionHint(s,b).phase,'pickup');const t=b.target;s.route.id=t.road;s.route.s=t.at;s.moving=true;s.speed=5;
 assert.equal(missionHint(s,b).phase,'stop');assert.equal(s.speed,5);assert.equal(b.mission.stage,'pickup');
 s.moving=false;s.speed=0;assert.equal(missionHint(s,b).phase,'wait');for(let i=0;i<15;i++)b.tick(.05);
 assert.equal(b.mission.stage,'loaded');assert.equal(missionHint(s,b).phase,'exchange');
 s.guide='red';assert.equal(missionHint(s,b),null);s.guide='';b.celebrate=0;
 assert.equal(missionHint(s,b).picture,b.target.picture);assert.equal(missionHint(s,b).phase,'loaded');
 b.mission.guided=false;assert.equal(missionHint(s,b),null);b.mission.guided=true;s.blocked=true;assert.equal(missionHint(s,b),null);
});
test('waiting is not promised before movement is permitted; album hides accepted cue',()=>{
 const s=new JoyDrive(),b=new StoryBook(s);b.accept('passenger');b.openAlbum();assert.equal(missionHint(s,b),null);b.closeAlbum();s.enter();s.engineOn=true;s.guide='';s.notice='';s.route.id=b.target.road;s.route.s=b.target.at;b.mission.needsPickupMotion=true;assert.equal(missionHint(s,b).phase,'pickup');
});
test('status live region changes only when its meaningful message changes',()=>{
 let writes=0;const node={dataset:{},set innerHTML(v){writes++}};const hint={phase:'stop',picture:'bread',text:'ブレーキで とまろう'};renderMissionHint(node,hint);renderMissionHint(node,hint);assert.equal(writes,1);renderMissionHint(node,null);assert.equal(node.hidden,true);
});

test('passing the destination explains a return trip and reacquisition restores stopping guidance',()=>{const s=new JoyDrive(),b=new StoryBook(s);b.accept('bread');s.enter();s.engineOn=true;s.guide='';s.notice='';s.hasDeparted=true;s.route.id=b.target.road;s.route.s=b.target.at+24;assert.equal(missionHint(s,b).phase,'passed');s.route.s=b.target.at-20;s.moving=true;s.speed=5;assert.equal(missionHint(s,b).phase,'stop');assert.equal(s.speed,5)});
