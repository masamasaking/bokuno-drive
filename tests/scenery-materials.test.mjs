import test from 'node:test';
import assert from 'node:assert/strict';
import {AdventureWorld} from '../src/adventure-world.mjs';
test('terrain material stays deterministic and bounded over long drives',()=>{
 const calls=[];const c=new Proxy({createLinearGradient(...args){calls.push(['gradient',...args]);return {addColorStop(...a){calls.push(['stop',...a])}}}},{get(t,k){return t[k]??((...a)=>{for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n));calls.push([k,...a])})},set(t,k,v){calls.push([k,typeof v==='object'?'gradient':v]);t[k]=v;return true}});
 const w=new AdventureWorld({getContext:()=>c},{});
 for(const region of ['town','coast','mountain']){
  calls.length=0;w.terrain({region,playTime:0,distance:0},c,183);const first=JSON.stringify(calls);assert.ok(calls.length<120);
  calls.length=0;w.terrain({region,playTime:36000,distance:1e8},c,183);assert.equal(JSON.stringify(calls),first);
 }
});
