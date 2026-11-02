export function journeyUI({state,activity,sync,extras}){
 const $=s=>document.querySelector(s),game=$('#game');
 $('#outsideHandle').onclick=()=>{activity();if(state.enter()){extras.resume();sync()}};
 $('#exitHandle').onclick=()=>{activity();if(state.exit())extras.reset();sync()};
 for(const gear of ['P','R','D'])$('#gear'+gear).onclick=()=>{if(!state.playMode.manualGears)return;activity();const changed=state.gear!==gear;if(state.shift(gear)&&changed){extras.shiftFeedback();$('#gear'+gear).classList.add('engaged');setTimeout(()=>$('#gear'+gear).classList.remove('engaged'),350)}sync()};
 $('#engineStart').onclick=()=>{activity();if(state.toggleEngine()){if(state.engineStarting)extras.startEngine();else extras.reset()}sync()};
 $('#outsideSay').onclick=()=>$('#say').click();
 return {update(){game.dataset.manualGears=String(state.playMode.manualGears);game.dataset.turnSignals=String(state.playMode.turnSignals);for(const id of ['gearGate','meterGear'])$('#'+id).hidden=!state.playMode.manualGears;for(const gear of ['P','R','D'])$('#gear'+gear).disabled=!state.playMode.manualGears;for(const id of ['signalChoices','meterSignals'])$('#'+id).hidden=!state.playMode.turnSignals;game.dataset.outside=String(state.outside);game.dataset.phase=state.phase;game.dataset.gear=state.gear;game.dataset.light=state.light;game.dataset.reverseProgress=state.reverseProgress.toFixed(3);game.dataset.parked=String(state.parkedOnce);
 $('#engineStart').setAttribute('aria-pressed',String(state.engineOn));$('#engineStart span').textContent=state.engineStarting?'ブルル…':state.engineOn?(state.hasDeparted?'ついた':'けす'):'つける';$('#engineStart').disabled=state.hasDeparted;$('#engineStart').setAttribute('aria-label',state.engineStarting?'始動をやめる':state.engineOn?(state.hasDeparted?'エンジン作動中':'エンジンをけす'):'エンジンをかける');
 $('#horn').disabled=!state.engineOn;for(const id of ['leftSignal','rightSignal'])$('#'+id).disabled=!state.engineOn||!state.playMode.turnSignals;
 $('#speedMeter').setAttribute('aria-hidden',String(!state.engineOn));
 $('#gearR').hidden=Boolean(state.longDrive);
 $('#outsideScene').hidden=!state.outside;$('#outsideText').textContent=state.parkedOnce?'できたね！ また のろう':'ドアから のろう';
 const exterior=state.parkedOnce?'assets/exterior-parked-public.png':'assets/exterior-driver-public.png';if($('#outsideScene img').getAttribute('src')!==exterior)$('#outsideScene img').src=exterior;
 $('#rearView').hidden=state.gear!=='R'||state.outside;$('#gearP').setAttribute('aria-pressed',String(state.gear==='P'));$('#gearR').setAttribute('aria-pressed',String(state.gear==='R'));$('#gearD').setAttribute('aria-pressed',String(state.gear==='D'));
 $('#tripMark').textContent=state.phase==='parked'?'🌼':state.phase==='lot'||state.phase==='reverse'?'🅿':'🚦';
 $('#tripMark').hidden=state.outside||Boolean(state.longDrive);$('#parkCelebrate').hidden=true;$('#meterGear').textContent=state.gear;
 }};
}
