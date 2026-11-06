// Characterization: automatic pickup/dropoff exchange window, offers and save format as they behave today.
import test from 'node:test';import assert from 'node:assert/strict';
import {StoryBook,STICKERS,STORAGE_KEY} from '../../src/story.mjs';
import {JoyDrive} from '../../src/joy-drive.mjs';
import {memory,step,ready,place} from './helpers.mjs';

const ticksToLoad=(at,limit=40)=>{const {s,b}=ready('bread');place(s,'roundabout',at);let n=0;while(b.mission.stage==='pickup'&&n<limit){step(s,b);n++}return {stage:b.mission.stage,n}};

test('char: exchange window is open for gap in (-24, 36) metres, both ends exclusive',()=>{
 // bakery is roundabout@100; gap = 100 - s
 assert.equal(ticksToLoad(64).stage,'pickup');        // gap 36
 assert.equal(ticksToLoad(64.01).stage,'loaded');     // gap 35.99
 assert.equal(ticksToLoad(123.99).stage,'loaded');    // gap -23.99
 assert.equal(ticksToLoad(124).stage,'pickup');       // gap -24
});
test('char: dwell is 0.70 s, i.e. the 14th 0.05 s tick performs the exchange',()=>{
 assert.equal(ticksToLoad(100).n,14);
 const {s,b}=ready('bread');place(s,'roundabout',100);step(s,b,13);assert.equal(b.mission.stage,'pickup');step(s,b);assert.equal(b.mission.stage,'loaded');
});
test('char: pictorial "stop" arrival cue uses a 35 m window (narrower than the 36 m exchange window)',()=>{
 const {s,b}=ready('bread');
 for(const [at,want] of [[64,''],[64.5,''],[65.01,'stop'],[123.99,'stop'],[124,'']]){place(s,'roundabout',at);s.moving=true;s.speed=3;assert.equal(b.arrivalGuide,want,'s='+at)}
});
test('char: exchange also happens while stopped in P and when the job is unguided (free choice)',()=>{
 {const s=new JoyDrive(),b=new StoryBook(s,{storage:memory()});b.accept('bread');s.enter();s.startEngine();step(s,b,27);assert.equal(s.gear,'P');place(s,'roundabout',100);step(s,b,15);assert.equal(b.mission.stage,'loaded')}
 {const s=new JoyDrive(),b=new StoryBook(s,{storage:memory()});b.accept('bread');s.enter();step(s,b);s.exit();step(s,b);assert.equal(b.freely(),true);assert.equal(b.mission.guided,false);assert.equal(b.mission.stage,'pickup');s.enter();s.startEngine();step(s,b,27);s.shift('D');place(s,'roundabout',100);step(s,b,15);assert.equal(b.mission.stage,'loaded');assert.equal(b.direction,null)}
});
test('char: free driving with no job (idle) never exchanges',()=>{
 const s=new JoyDrive(),b=new StoryBook(s,{storage:memory()});assert.equal(b.freely(),true);assert.equal(b.mission.stage,'idle');s.enter();s.startEngine();step(s,b,27);s.shift('D');place(s,'roundabout',100);step(s,b,30);assert.equal(b.mission.stage,'idle');assert.equal(b.target,null);
});
test('char: fresh book defaults and job rotation bread -> passenger -> helmet -> bread',()=>{
 const b=new StoryBook(new JoyDrive());assert.deepEqual(b.mission,{kind:'bread',stage:'idle',guided:true,needsPickupMotion:false,waypoints:[]});assert.equal(b.saveAvailable,false);assert.equal(b.nextKind,'bread');
 for(const [kind,next] of [['bread','passenger'],['passenger','helmet'],['helmet','bread']]){b.mission={kind,stage:'complete',guided:false,waypoints:[]};assert.equal(b.nextKind,next)}
});
test('char: offers cannot be accepted inside the car while moving or while stopped mid-job',()=>{
 const {s,b}=ready('bread');s.accelerate();step(s,b,5);assert.equal(b.canOffer,false);assert.equal(b.accept('helmet'),false);
 s.brake();step(s,b,40);assert.equal(s.moving,false);assert.equal(b.canOffer,false);assert.equal(b.mission.kind,'bread');
});
test('char: accept after departure flags needsPickupMotion; first real motion clears it',()=>{
 const {s,b}=ready('bread');place(s,'town',45);b.mission={kind:'bread',stage:'complete',guided:false,waypoints:[]};b.completionOffer=true;b.offerDismissed=false;b.celebrate=0;
 assert.equal(b.accept('passenger'),true);assert.equal(b.mission.needsPickupMotion,true);
 s.accelerate();step(s,b,3);assert.equal(b.mission.needsPickupMotion,false);
});
test('char: exact saved JSON shape is version 1 with stickers and mission',()=>{
 const storage=memory(),b=new StoryBook(new JoyDrive(),{storage});b.accept('helmet');b.award('vehicle:train');
 assert.deepEqual(JSON.parse(storage.map.get(STORAGE_KEY)),{version:1,stickers:['vehicle:train'],mission:{kind:'helmet',stage:'pickup',guided:true,needsPickupMotion:false,waypoints:[]}});
});
test('char: saves up to 16384 characters load; 16385 are ignored',()=>{
 const base=JSON.stringify({version:1,stickers:['vehicle:bus'],mission:{kind:'passenger',stage:'loaded'}});
 for(const [len,loaded] of [[16384,true],[16385,false]]){const storage=memory();storage.setItem(STORAGE_KEY,base+' '.repeat(len-base.length));const b=new StoryBook(new JoyDrive(),{storage});assert.equal(b.stickers.has('vehicle:bus'),loaded);assert.equal(b.mission.stage,loaded?'loaded':'idle')}
});
test('char: load normalisation rules (idle drops kind, unknown waypoints filtered, max 8 kept)',()=>{
 const load=mission=>{const storage=memory();storage.setItem(STORAGE_KEY,JSON.stringify({version:1,stickers:[],mission}));return new StoryBook(new JoyDrive(),{storage}).mission};
 assert.deepEqual(load({kind:'helmet',stage:'idle'}),{kind:'bread',stage:'idle',guided:true,needsPickupMotion:false,waypoints:[]});
 assert.equal(load({kind:'toString',stage:'pickup'}).kind,'bread');
 assert.equal(load({kind:'helmet',stage:'bogus'}).stage,'idle');
 assert.deepEqual(load({kind:'helmet',stage:'loaded',guided:false,needsPickupMotion:'yes',waypoints:['town','nowhere',3,'coast','town','town','town','town','town','town','town']}),{kind:'helmet',stage:'loaded',guided:false,needsPickupMotion:false,waypoints:['town','coast','town','town','town','town','town','town']});
});
test('char: any save holding a subset of the current 22 ids (e.g. a 20-id legacy set) keeps all of them',()=>{
 const legacy=STICKERS.map(x=>x.id).filter(id=>id!=='delivery:passenger'&&id!=='delivery:helmet');assert.equal(legacy.length,20);
 const storage=memory();storage.setItem(STORAGE_KEY,JSON.stringify({version:1,stickers:[...legacy,'place:moon'],mission:{stage:'idle'}}));
 assert.deepEqual([...new StoryBook(new JoyDrive(),{storage}).stickers],legacy);
});
