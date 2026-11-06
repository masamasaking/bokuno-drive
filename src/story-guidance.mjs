import {pictureSVG} from './story-icons.mjs?rev=reviewed-20261103-r1';
export const JOB_LABELS=Object.freeze({bread:'パンを<br>とどける',passenger:'おむかえ',helmet:'こうじへ<br>とどける'});
const places={bread:'パンやさん',home:'おうち',busStop:'バスてい',kiosk:'うみの おみせ',depot:'ヘルメットの うけとり',worksite:'こうじげんば'};
export function offerPicture(kind,picture,resume=false){return pictureSVG(picture)+'<span class="storyChoiceLabel">'+(resume?'つづきを する':JOB_LABELS[kind])+'</span>'}
// Presentation only: never changes speed, mission progress or stopping thresholds.
export function missionHint(state,story){
 const m=story.mission,t=story.target;
 if(state.blocked||story.albumOpen||story.canOffer)return null;
 if(!state.outside&&(state.notice||Math.abs(state.look)>.06||state.guide&&!['go','stop'].includes(state.guide)))return null;
 if(story.celebrate>0&&!state.outside)return {picture:story.definition.cargo+'Joy',text:m.stage==='complete'?'ありがとう！':m.kind==='passenger'?'のったよ！':'うけとったよ！',phase:'exchange'};
 if(!m.guided||!t)return null;
 if(state.outside)return {picture:story.definition.picture,text:'きまった！ ドアから のろう',phase:'accepted'};
 if(!state.engineOn)return null;
 const near=state.route.id===t.road&&t.at-state.route.s<35&&t.at-state.route.s>-24;
 if(state.route.id===t.road&&t.at-state.route.s<=-24)return {picture:t.picture,text:'とおりすぎたよ みちを まわろう',phase:'passed'};
 if(near&&!m.needsPickupMotion&&state.hasDeparted){
  if(state.moving||state.speed>0)return {picture:t.picture,text:'ブレーキで とまろう',phase:'stop'};
  return {picture:story.definition.cargo,text:m.stage==='loaded'?'そのまま まってね':m.kind==='passenger'?'のるまで まってね':'うけとるよ まってね',phase:'wait'};
 }
 return {picture:t.picture,text:places[m.stage==='pickup'?story.definition.pickup:story.definition.dropoff]+'へ',phase:m.stage};
}
export function renderMissionHint(node,hint){node.hidden=!hint;if(!hint)return;const key=hint.phase+':'+hint.picture+':'+hint.text;if(node.dataset.hint===key)return;node.dataset.hint=key;node.dataset.phase=hint.phase;node.innerHTML=pictureSVG(hint.picture)+'<span>'+hint.text.split(' ').map(word=>'<span class="storyWord">'+word+'</span>').join(' ')+'</span>';}
