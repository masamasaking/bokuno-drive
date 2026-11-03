import {ROADS,CHOICES,connection} from './routes.mjs?rev=reviewed-20261103-r1';
export const ROAD_WIDTH=5.9,NEAR=1.2;
// Clip in camera space, before perspective division. Never drop a whole strip
// merely because its inside edge crossed behind the camera during a turn.
export function clipNear(points,near=NEAR){const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],ai=a.depth>=near,bi=b.depth>=near;if(ai)out.push(a);if(ai!==bi){const t=(near-a.depth)/(b.depth-a.depth);out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,depth:near})}}return out}
export function cameraPoint(p,offset,origin,lane,yaw,height=0){const x=p.x+offset*Math.cos(p.a)-origin.x-lane*Math.cos(origin.a),z=p.z-offset*Math.sin(p.a)-origin.z+lane*Math.sin(origin.a);return {x:x*Math.cos(yaw)-z*Math.sin(yaw),depth:x*Math.sin(yaw)+z*Math.cos(yaw),y:800-(p.y-origin.y)*120-height*820}}
export function screenPoint(p,look=0){const d=Math.max(NEAR,p.depth);return {x:724-look*260+p.x*820/d,y:183+p.y/d,depth:p.depth,scale:820/d}}
export function junctionView(route){if(route.lastJunction&&route.travel-route.lastJunction.at<150)return {...route.lastJunction,passed:route.travel-route.lastJunction.at};if(route.remaining<170){const end=route.at(route.remaining);return {from:route.id,choice:route.choice,origin:{x:end.x,z:end.z,a:end.a},at:route.travel+route.remaining,passed:-route.remaining}}return null}
export function branchPoint(route,junction,choice,s){const next=connection(junction.from,choice,junction.origin);return route.world(next.id,next.entry,s+next.start,next.origin)}
export function roadSections(route){const sections=[],j=junctionView(route);const append=(sample,start,end,branch=false)=>{for(let z=start;z<end;z+=2){const a=sample(z),b=sample(Math.min(z+2,end));sections.push({a,b,branch,mark:!j||((a.travel<j.at-8||a.travel>j.at+85)&&(b.travel<j.at-8||b.travel>j.at+85))})}};
 append(z=>({...route.at(z),travel:route.travel+z}),0,172);
 if(j){for(const choice of CHOICES){if(choice===j.choice)continue;append(z=>({...branchPoint(route,j,choice,z),travel:j.at+z}),Math.max(0,j.passed-14),Math.min(172,172+j.passed),true)}}
 return {sections,junction:j};}
