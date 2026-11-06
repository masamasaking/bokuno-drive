// Characterization: pins the exact constants and data tables of the current build (reviewed-20261103-r1) as they are today.
import test from 'node:test';import assert from 'node:assert/strict';
import {SPEEDS,ENGINE_START_SECONDS,SIGNAL_SPACING,SPEED_BUILD} from '../../src/long-drive.mjs';
import {ROADS,CHOICES} from '../../src/routes.mjs';
import {STICKERS,MISSIONS,LANDMARKS,STORAGE_KEY} from '../../src/story.mjs';
import {ARCHES,PUDDLES} from '../../src/joy-drive.mjs';

test('char: speed tiers are 0/8/12/16.67 m/s and the meter shows 0/29/43/60',()=>{
 assert.deepEqual(SPEEDS.slice(0,3),[0,8,12]);assert.equal(SPEEDS[3],60/3.6);
 // app.mjs renders Math.round(speed*3.6) in #speedNumber.
 assert.deepEqual(SPEEDS.map(v=>Math.round(v*3.6)),[0,29,43,60]);
});
test('char: engine start, signal spacing and build id',()=>{
 assert.equal(ENGINE_START_SECONDS,1.3);assert.equal(SIGNAL_SPACING,900);assert.equal(SPEED_BUILD,'reviewed-20261103-r1');
});
test('char: road graph snapshot (11 roads, lengths, regions, links)',()=>{
 assert.deepEqual(CHOICES,['left','straight','right']);
 const snap=Object.fromEntries(Object.entries(ROADS).map(([id,r])=>[id,[r.region,r.length,r.links.left,r.links.straight,r.links.right]]));
 assert.deepEqual(snap,{
  town:['town',240,'mountain','roundabout','coast'],
  roundabout:['town',340,'roundabout','mountain','wash'],
  mountain:['mountain',360,'ridge','tunnel','coast'],
  ridge:['mountain',280,'crossing','coast','town'],
  tunnel:['mountain',300,'mountain','coast','town'],
  coast:['coast',360,'shoreline','bridge','mountain'],
  bridge:['coast',420,'coast','town','crossing'],
  shoreline:['coast',420,'bridge','town','coast'],
  wash:['town',260,'construction','town','coast'],
  crossing:['mountain',300,'town','mountain','coast'],
  construction:['mountain',320,'ridge','mountain','town'],
 });
});
test('char: exactly 22 sticker ids in this order and category split 11/4/4/3',()=>{
 assert.deepEqual(STICKERS.map(x=>x.id),['place:town','place:roundabout','place:mountain','place:ridge','place:tunnel','place:coast','place:bridge','place:shoreline','place:wash','place:crossing','place:construction','vehicle:bus','vehicle:truck','vehicle:excavator','vehicle:train','experience:wash','experience:wipers','experience:night','experience:crossing','delivery:bread','delivery:passenger','delivery:helmet']);
 const count={};for(const x of STICKERS)count[x.kind]=(count[x.kind]||0)+1;
 assert.deepEqual(count,{place:11,vehicle:4,experience:4,delivery:3});
});
test('char: missions A/B/C pickup, dropoff and waypoints',()=>{
 assert.deepEqual(Object.keys(MISSIONS),['bread','passenger','helmet']);
 assert.deepEqual(MISSIONS.bread,{pickup:'bread',dropoff:'home',cargo:'bread',picture:'breadHome',waypoints:['mountain','coast','bridge','town']});
 assert.deepEqual(MISSIONS.passenger,{pickup:'busStop',dropoff:'kiosk',cargo:'passenger',picture:'passengerSea',waypoints:['roundabout','mountain','tunnel','coast']});
 assert.deepEqual(MISSIONS.helmet,{pickup:'depot',dropoff:'worksite',cargo:'helmet',picture:'helmetWork',waypoints:['mountain','ridge','town','roundabout','wash','construction']});
 const lm=Object.fromEntries(Object.entries(LANDMARKS).map(([k,v])=>[k,v.road+'@'+v.at]));
 assert.deepEqual(lm,{bread:'roundabout@100',home:'town@45',busStop:'town@100',kiosk:'coast@180',depot:'town@100',worksite:'construction@180'});
 // Current data: the bus stop and the helmet depot share the same spot.
 assert.equal(lm.busStop,lm.depot);
});
test('char: localStorage key and joy toy positions',()=>{
 assert.equal(STORAGE_KEY,'sienta-story-v1');
 assert.deepEqual(ARCHES.map(a=>[a.s,a.x]),[[105,-1.8],[150,1.8],[195,-1.8],[240,1.8],[285,-1.8]]);
 assert.deepEqual(PUDDLES.map(p=>[p.s,p.x]),[[85,-1.8],[115,1.8],[145,-1.8]]);
});
