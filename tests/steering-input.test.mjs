import test from 'node:test';
import assert from 'node:assert/strict';
import {wheelPointerAngle,wheelTurnDelta,wheelCrossesHub} from '../src/steering-input.mjs';
test('rim size does not change angular steering sensitivity',()=>{
 for(const size of [480,528,576]){
  const bounds={left:10,top:20,width:size,height:size};
  const point=a=>({clientX:10+size/2+Math.cos(a)*size*.4,clientY:20+size/2+Math.sin(a)*size*.4});
  const delta=wheelTurnDelta(wheelPointerAngle(point(0),bounds),wheelPointerAngle(point(.2),bounds));
  assert.ok(Math.abs(delta-.3)<1e-12);
 }
});
test('crossing hub cannot flip steering and rim motion resumes from a fresh anchor',()=>{
 const b={left:0,top:0,width:500,height:500};
 const hub=wheelPointerAngle({clientX:251,clientY:250},b);
 assert.equal(hub,null);assert.equal(wheelTurnDelta(0,hub),0);assert.equal(wheelTurnDelta(hub,Math.PI),0);
 assert.ok(Math.abs(wheelTurnDelta(Math.PI,Math.PI-.1)+.15)<1e-12);
});
test('angle wrap preserves small clockwise and counterclockwise rim movements',()=>{
 assert.ok(Math.abs(wheelTurnDelta(Math.PI-.05,-Math.PI+.05)-.15)<1e-12);
 assert.ok(Math.abs(wheelTurnDelta(-Math.PI+.05,Math.PI-.05)+.15)<1e-12);
});

test('sparse opposite-rim samples crossing the hub are suppressed, while a normal rim chord is accepted',()=>{
 const b={left:0,top:0,width:500,height:500},point=a=>({clientX:250+210*Math.cos(a),clientY:250+210*Math.sin(a)});
 assert.equal(wheelCrossesHub(point(0),point(Math.PI),b),true);
 assert.equal(wheelCrossesHub(point(.4),point(Math.PI+.3),b),true);
 assert.equal(wheelCrossesHub(point(0),point(.7),b),false);
 assert.equal(wheelCrossesHub(point(Math.PI),point(Math.PI+.1),b),false);
 assert.equal(wheelCrossesHub(null,point(0),b),false);
});
