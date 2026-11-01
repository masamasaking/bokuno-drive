// One 4:3 rectangle shared by the photo, canvas, overlays and DOM hit areas.
export function fitViewport({width,height,left=0,top=0,insets={}}){
 const l=Math.max(0,insets.left||0),r=Math.max(0,insets.right||0),t=Math.max(0,insets.top||0),b=Math.max(0,insets.bottom||0);
 const w=Math.max(1,width-l-r),h=Math.max(1,height-t-b),scale=Math.min(w/1448,h/1086);
 return {width:1448*scale,height:1086*scale,left:left+l+(w-1448*scale)/2,top:top+t+(h-1086*scale)/2,scale};
}
