// One circular labelled cursor ("Drag", "Next", ...) shared by every surface that uses it, shown only on devices with real hover.
// It trails the pointer through a lerp so it reads as a soft object rather than a second arrow.
export const dragCursorMotion=Object.freeze({follow:.12,settle:.1});
// What the shared node currently reads. Kept with the node, not per user: several surfaces write to the one element, so a
// per-user cache left another surface's label ("NDA", "Next") on a carousel's "Drag" cursor.
let shared=null,sharedLabel=null,sharedIcon=null;
function cursorNode(doc){
 if(shared?.isConnected)return shared;
 sharedLabel=sharedIcon=null;
 shared=doc.createElement('div');shared.id='dragCursor';shared.className='drag-cursor';shared.setAttribute('aria-hidden','true');
 doc.body.append(shared);return shared;
}
export class FollowCursor{
 constructor({doc=globalThis.document,win=globalThis.window}={}){
  this.win=win;this.frame=0;this.current=null;
  this.available=!!win?.matchMedia?.('(hover: hover)')?.matches;
  if(this.available)this.cursor=cursorNode(doc);
 }
 get visible(){return !!this.current;}
 // `icon` is trusted module markup (an inline SVG constant) drawn above the label; callers never pass content text.
 show(x,y,label,{icon=''}={}){
  if(!this.cursor)return;
  if(sharedLabel!==label||sharedIcon!==icon){sharedLabel=label;sharedIcon=icon;if(icon)this.cursor.innerHTML=`<span class="drag-cursor-icon">${icon}</span><span>${label}</span>`;else this.cursor.textContent=label;}
  if(!this.current){this.target=this.current={x,y};this.paint();this.cursor.classList.remove('is-leaving');this.cursor.classList.add('is-visible');}
 }
 move(x,y){if(!this.current)return;this.target={x,y};this.wake();}
 hide(){if(!this.cursor)return;this.current=null;this.cursor.classList.remove('is-visible','is-pressed');this.cursor.classList.add('is-leaving');}
 // Press feedback: the circle presses in while the button is held and springs back on release, like the glass buttons.
 press(down){if(this.cursor)this.cursor.classList.toggle('is-pressed',down&&!!this.current);}
 paint(){this.cursor.style.translate=`${this.current.x}px ${this.current.y}px`;}
 wake(){
  if(this.frame)return;
  this.frame=this.win.requestAnimationFrame(()=>{
   this.frame=0;if(!this.current)return;const dx=this.target.x-this.current.x,dy=this.target.y-this.current.y;
   this.current={x:this.current.x+dx*dragCursorMotion.follow,y:this.current.y+dy*dragCursorMotion.follow};this.paint();
   if(Math.hypot(dx,dy)>dragCursorMotion.settle)this.wake();
  });
 }
 destroy(){this.win?.cancelAnimationFrame?.(this.frame);this.frame=0;this.hide();}
}
export class DragCursor{
 constructor(node,{doc=globalThis.document,win=globalThis.window,enabled=()=>true}={}){
  this.node=node;this.doc=doc;this.enabled=enabled;this.cleanups=[];
  this.follower=new FollowCursor({doc,win});if(!this.follower.available)return;
  const active=()=>this.doc?.documentElement?.dataset?.carouselDragCursor==='on'&&this.enabled();
  const listen=(type,fn)=>{node.addEventListener(type,fn);this.cleanups.push(()=>node.removeEventListener(type,fn));};
  listen('pointerenter',e=>{if(e.pointerType!=='mouse'||!active())return;this.follower.show(e.clientX,e.clientY,'Drag');});
  listen('pointermove',e=>{if(e.pointerType!=='mouse')return;if(!active()){this.hide();return;}if(!this.follower.visible)this.follower.show(e.clientX,e.clientY,'Drag');this.follower.move(e.clientX,e.clientY);});
  listen('pointerleave',e=>{if(e.pointerType!=='mouse')return;this.hide();});
  // A drag can end outside the carousel, so the release is heard on the window.
  const release=()=>this.follower.press(false);
  listen('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||!active())return;this.follower.press(true);});
  for(const type of ['pointerup','pointercancel']){win.addEventListener(type,release);this.cleanups.push(()=>win.removeEventListener(type,release));}
 }
 hide(){this.follower.hide();}
 destroy(){this.follower.destroy();this.cleanups.forEach(fn=>fn());this.cleanups=[];}
}
