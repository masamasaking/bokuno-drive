// A badge is acknowledged only after the complete tile was exposed in the
// scrolling viewport during this visit. Opening or hiding the album is not reading.
export function visibleStickerIds(grid){
 const box=grid.getBoundingClientRect?.();if(!box||box.width<=0||box.height<=0)return [];
 return [...(grid.querySelectorAll?.('[data-sticker]')||[])].filter(tile=>{
  const r=tile.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=box.top-1&&r.bottom<=box.bottom+1&&r.left>=box.left-1&&r.right<=box.right+1;
 }).map(tile=>tile.dataset.sticker);
}
export function stickerAlbum({album,grid,closeButton,nextButton,openButton,resumeButton,engineButton,unread}){
 const viewed=new Set();let visible=false,fresh=false;
 const tiles=()=>[...(grid.querySelectorAll?.('[data-sticker]')||[])];
 const pending=()=>tiles().find(tile=>unread.has(tile.dataset.sticker)&&!viewed.has(tile.dataset.sticker));
 function observe(){if(album.hidden)return;for(const id of visibleStickerIds(grid))if(unread.has(id))viewed.add(id);nextButton.hidden=!pending();}
 function next(){const tile=pending();if(!tile)return;const r=tile.getBoundingClientRect(),g=grid.getBoundingClientRect();grid.scrollTop+=r.top-g.top;observe();}
 grid.addEventListener?.('scroll',observe,{passive:true});
 globalThis.window?.addEventListener?.('resize',observe);
 nextButton.onclick=()=>{next();grid.focus?.({preventScroll:true})};
 return {
  start(){viewed.clear();fresh=true},
  acknowledge(){observe();for(const id of viewed)unread.delete(id);viewed.clear()},
  sync({blocked,outside,changed=false}){
   if(album.hidden){if(visible){if(blocked)resumeButton.focus?.();else if(outside)openButton.focus?.();else engineButton.focus?.()}visible=false;return;}
   if(!visible){visible=true;if(fresh){fresh=false;if(pending())next();else grid.scrollTop=0;}closeButton.focus?.({preventScroll:true});observe();}
   else if(changed)observe();
  },
 };
}
