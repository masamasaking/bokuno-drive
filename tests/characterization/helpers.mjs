// Shared synthetic fixtures for characterization tests. No real personal data; storage is an in-memory Map.
import {StoryBook} from '../../src/story.mjs';
import {JoyDrive} from '../../src/joy-drive.mjs';
export const DT=.05;
export const memory=()=>{const map=new Map();return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),map}};
export const step=(s,b,n=1)=>{for(let i=0;i<n;i++){s.tick(DT);b?.tick(DT)}};
// Engine needs 1.3s (26 ticks of .05 plus float tolerance); existing suites use 27 ticks.
export function ready(kind='bread',storage=memory()){const s=new JoyDrive(),b=new StoryBook(s,{storage});b.accept(kind);s.enter();s.startEngine();step(s,b,27);s.shift('D');return {s,b,storage}}
// Same teleport fixture as tests/story.test.mjs: stationary, departed, signals out of the way.
export function place(s,id,at){s.hasDeparted=true;s.hardStop();s.route.id=id;s.route.s=at;s.route.travel=at;s.distance=at;s.signalIndex=100;s.passedSignal=true;s.guide='';s.notice='';s.look=0}
export const near=(a,b,eps=1e-9)=>Math.abs(a-b)<=eps;
