import {FollowCursor} from './drag-cursor.js';
// On a project page the screen edges are page turns: the left band goes to the previous project, the right band to the next,
// The top band used to go back; at the owner's request it is off (height 0) so only the sides turn pages, and Back stays
// in the header. Set backHeight above 0 to bring it back. The shared labelled cursor names what a click there will do.
export const DETAIL_EDGE=Object.freeze({side:.12,backHeight:0});
export const DETAIL_EDGE_LABELS=Object.freeze({previous:'Previous',next:'Next',back:'Back'});
export const DETAIL_EDGE_COMMANDS=Object.freeze({previous:'project.previous',next:'project.next',back:'navigation.back'});
// Controls, media and draggable carousels keep their own pointer meaning; an edge never steals a click from them.
const OWN_POINTER='a,button,input,select,textarea,label,summary,iframe,video,[contenteditable],[role="button"],[data-gallery-viewport],[data-card-rail-viewport],[data-hero-carousel],#dock,#settings,dialog';
export function detailEdgeZone({x,y},{width,height}){
 if(y<height*DETAIL_EDGE.backHeight)return 'back';
 if(x<width*DETAIL_EDGE.side)return 'previous';
 if(x>width*(1-DETAIL_EDGE.side))return 'next';
 return null;
}
// After a page turn the pointer is usually still resting in an edge, and no pointer event will say so: re-check where it is
// once the new page is ready, giving the route this many frames to finish.
export const DETAIL_EDGE_REFRESH_FRAMES=90;
export class DetailEdgeCursor{
 // `active` says whether a project page is showing and free to navigate (no transition or full-screen focus running).
 // `dispatch` returns the command's promise, which settles once the new page is in.
 constructor(root,{active,dispatch,doc=globalThis.document,win=globalThis.window}){
  this.root=root;this.active=active;this.dispatch=dispatch;this.doc=doc;this.win=win;this.zone=null;this.pointer=null;this.frame=0;
  this.follower=new FollowCursor({doc,win});if(!this.follower.available)return;
  this.handlers={pointermove:e=>this.track(e),pointerleave:()=>{this.pointer=null;this.clear();},pointerdown:e=>{if(e.button===0&&this.zone)this.follower.press(true);},click:e=>this.activate(e)};
  this.release=()=>this.follower.press(false);
  for(const [type,fn] of Object.entries(this.handlers))root.addEventListener(type,fn);
  for(const type of ['pointerup','pointercancel'])win.addEventListener(type,this.release);
 }
 zoneFor(e){
  if(e.pointerType&&e.pointerType!=='mouse')return null;
  if(!this.active()||e.target?.closest?.(OWN_POINTER))return null;
  return detailEdgeZone({x:e.clientX,y:e.clientY},{width:this.win.innerWidth,height:this.win.innerHeight});
 }
 track(e){
  if(!e.pointerType||e.pointerType==='mouse')this.pointer={x:e.clientX,y:e.clientY};
  const zone=this.zoneFor(e);
  if(!zone){this.clear();return;}
  this.zone=zone;this.root.dataset.detailEdge=zone;
  this.follower.show(e.clientX,e.clientY,DETAIL_EDGE_LABELS[zone]);this.follower.move(e.clientX,e.clientY);
 }
 clear(){if(!this.zone)return;this.zone=null;delete this.root.dataset.detailEdge;this.follower.hide();}
 activate(e){
  const zone=this.zoneFor(e);if(!zone||e.defaultPrevented)return;
  // A drag to select text ends in a click; it is a selection, not a page turn.
  if(String(this.win.getSelection?.()??'').length)return;
  e.preventDefault();
  Promise.resolve(this.dispatch(DETAIL_EDGE_COMMANDS[zone])).then(()=>this.refresh(DETAIL_EDGE_REFRESH_FRAMES));
 }
 // Re-read the zone under the resting pointer, as if it had just moved there.
 refresh(frames=0){
  this.win.cancelAnimationFrame?.(this.frame);this.frame=0;
  if(!this.pointer)return;
  if(!this.active()){if(frames>0)this.frame=this.win.requestAnimationFrame(()=>this.refresh(frames-1));else this.clear();return;}
  const {x,y}=this.pointer;
  this.track({clientX:x,clientY:y,target:this.doc.elementFromPoint?.(x,y)??null});
 }
 destroy(){
  this.clear();this.follower.destroy();this.win.cancelAnimationFrame?.(this.frame);
  if(!this.handlers)return;
  for(const [type,fn] of Object.entries(this.handlers))this.root.removeEventListener(type,fn);
  for(const type of ['pointerup','pointercancel'])this.win.removeEventListener(type,this.release);
 }
}
