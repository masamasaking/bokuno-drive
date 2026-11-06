import {Signals,isHornTap} from './signals.mjs?rev=reviewed-20261103-r1';
export function accessories({state,activity,isSound}){
 const $=s=>document.querySelector(s),game=$('#game'),horn=$('#horn'),signals=new Signals();
 let context,voices=[],press=null,seenHorn=false,seenSignal=false,extra='',guideNext='horn',hornTimer;
 const hand=$('#hand').cloneNode(true);hand.id='extraHand';hand.setAttribute('aria-hidden','true');game.append(hand);
 function silence(){for(const o of voices){try{const t=context.currentTime;o.envelope.gain.cancelScheduledValues(t);o.envelope.gain.setTargetAtTime(0,t,.004);o.stop(t+.02)}catch{}}voices=[];game.dataset.effectVoices='0';game.dataset.effect='silent'}
 function tone(kind){if(!isSound()||state.blocked)return;try{
 context??=new AudioContext();context.resume();const now=context.currentTime;
 if(kind.startsWith('wash-')){const o=context.createBufferSource(),g=context.createGain(),filter=context.createBiquadFilter(),duration=.9,buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.4;o.buffer=buffer;filter.type='lowpass';filter.frequency.value=kind==='wash-brush'?280:kind==='wash-water'?1500:700;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.025,now+.06);g.gain.linearRampToValueAtTime(0,now+duration);o.envelope=g;o.connect(filter);filter.connect(g);g.connect(context.destination);o.onended=()=>{o.disconnect?.();filter.disconnect?.();g.disconnect?.();voices=voices.filter(v=>v!==o);game.dataset.effectVoices=String(voices.length);if(!voices.length)game.dataset.effect='silent'};voices.push(o);o.start(now);o.stop(now+duration);
 }else if(kind==='engine'){
 // Low, pulsing starter -> engine catches -> brief settling rumble, no beep.
 const attach=(source,offset,duration,level,cutoff)=>{
  const g=context.createGain(),filter=context.createBiquadFilter(),a=now+offset,b=a+duration;
  filter.type='lowpass';filter.frequency.value=cutoff;
  g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(level,a+.025);
  g.gain.setValueAtTime(level,Math.max(a+.025,b-.08));g.gain.linearRampToValueAtTime(0,b);
  source.envelope=g;source.connect(filter);filter.connect(g);g.connect(context.destination);
  source.onended=()=>{source.disconnect?.();filter.disconnect?.();g.disconnect?.();voices=voices.filter(v=>v!==source);game.dataset.effectVoices=String(voices.length);if(!voices.length)game.dataset.effect='silent'};
  voices.push(source);source.start(a);source.stop(b);
 };
 for(let i=0;i<7;i++)for(const [frequency,level] of [[48,.035],[135,.012]]){
  const o=context.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(frequency+i*3,now+i*.105);attach(o,i*.105,.12,level,650);
 }
 for(const [frequency,level] of [[82,.045],[164,.012]]){
  const o=context.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(frequency,now+.65);o.frequency.linearRampToValueAtTime(frequency*1.45,now+.85);o.frequency.linearRampToValueAtTime(frequency*.75,now+1.55);attach(o,.65,.95,level,700);
 }
 const noise=context.createBufferSource(),buffer=context.createBuffer(1,Math.ceil(context.sampleRate*1.6),context.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.5;
 noise.buffer=buffer;attach(noise,0,1.6,.018,1000);
 }else{
 const pulses=kind==='horn'?[[0,.12],[.19,.30]]:kind==='arch'?[[0,.11],[.13,.11]]:kind==='crossing'?[[0,.14],[.24,.14]]:[[0,.045]];
 for(const [offset,duration] of pulses)for(const frequency of kind==='horn'?[350,440]:kind==='arch'?[660]:kind==='crossing'?[520,780]:[900]){
 const o=context.createOscillator(),g=context.createGain(),filter=context.createBiquadFilter();
 if(kind==='horn'){o.setPeriodicWave(context.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.38,.2,.09,.04])))}else o.type='sine';
 const start=now+offset,end=start+duration,level=kind==='horn'?.06:kind==='crossing'?.016:.025;
 o.frequency.setValueAtTime(frequency,start);if(kind==='horn')o.frequency.linearRampToValueAtTime(frequency*.985,end);
 filter.type='lowpass';filter.frequency.value=kind==='horn'?1700:2400;
 g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(level,start+.02);g.gain.setValueAtTime(level,Math.max(start+.02,end-.05));g.gain.linearRampToValueAtTime(0,end);
 o.envelope=g;o.connect(filter);filter.connect(g);g.connect(context.destination);o.start(start);o.stop(end);voices.push(o);
 o.onended=()=>{o.disconnect?.();filter.disconnect?.();g.disconnect?.();voices=voices.filter(v=>v!==o);game.dataset.effectVoices=String(voices.length);if(!voices.length)game.dataset.effect='silent'};
 }}game.dataset.effectVoices=String(voices.length);game.dataset.effect=kind;game.dataset.effectCount=String(Number(game.dataset.effectCount||0)+1);
 }catch{silence();game.dataset.effect='unavailable'}}
 function guide(){if(!state.playMode.turnSignals){extra=seenHorn?'':'horn';game.dataset.extraGuide=extra;return}extra=!seenHorn?'horn':!seenSignal?'signal':guideNext;guideNext=extra==='horn'?'signal':'horn';game.dataset.extraGuide=extra}
 function honk(){if(state.blocked||!state.engineOn)return;activity();silence();seenHorn=true;game.dataset.extraGuide='';horn.classList.add('pressed');clearTimeout(hornTimer);hornTimer=setTimeout(()=>horn.classList.remove('pressed'),160);tone('horn')}
 horn.addEventListener('pointerdown',e=>{e.preventDefault();if(state.blocked||!state.engineOn||press)return;if(state.drag?.kind==='look'&&!state.drag.activeLook)state.end(state.drag.id);activity();horn.classList.add('pressed');press={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),moved:false};horn.setPointerCapture(e.pointerId)});
 horn.addEventListener('pointermove',e=>{if(press?.id!==e.pointerId)return;if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>=14){if(!press.moved)state.begin('wheel',e.pointerId,press.x,press.y);press.moved=true;horn.classList.remove('pressed');state.steer(e.pointerId,(e.clientX-press.x)/180);press.x=e.clientX;press.y=e.clientY}});
 horn.addEventListener('pointerup',e=>{if(press?.id!==e.pointerId)return;const tap=isHornTap(press,e.clientX,e.clientY,performance.now());state.end(e.pointerId);press=null;horn.classList.remove('pressed');if(tap)honk()});
 for(const type of ['pointercancel','lostpointercapture'])horn.addEventListener(type,e=>{if(press?.id===e.pointerId){state.end(e.pointerId);press=null;horn.classList.remove('pressed')}});
 horn.addEventListener('click',e=>{if(e.detail===0)honk()});
 for(const [id,side] of [['leftSignal',-1],['rightSignal',1]])$('#'+id).onclick=()=>{if(!state.playMode.turnSignals||state.blocked||!state.engineOn)return;signals.select(side);seenSignal=true;game.dataset.extraGuide='';activity();tone('click');paint()};
 function paint(){if(game.dataset.extraGuide){const target=game.dataset.extraGuide==='horn'?horn:$('#rightSignal'),r=target.getBoundingClientRect(),b=game.getBoundingClientRect();hand.style.left=((r.left+r.width*.5-b.left)/b.width*100-2.7)+'%';hand.style.top=((r.top+r.height*.5-b.top)/b.height*100)+'%'}game.dataset.signal=String(signals.side);game.dataset.signalLit=String(signals.lit);$('#meterLeft').classList.toggle('lit',signals.side===-1&&signals.lit);$('#meterRight').classList.toggle('lit',signals.side===1&&signals.lit);$('#leftSignal').setAttribute('aria-pressed',String(signals.side===-1));$('#rightSignal').setAttribute('aria-pressed',String(signals.side===1))}
 function pause(){signals.pause();press=null;silence();horn.classList.remove('pressed');game.dataset.extraGuide='';paint()}
 game.dataset.extraGuide='';
 return {playEvent(kind){if(state.engineOn&&!state.blocked)tone(kind)},startEngine(){silence();tone('engine')},shiftFeedback(){tone('click')},silence,pause,resume(){signals.resume()},reset(){pause();signals.reset();seenHorn=false;seenSignal=false;paint()},guide,tick(dt){if(signals.tick(dt,state.angle,state.moving))tone('click');paint()}};
}
