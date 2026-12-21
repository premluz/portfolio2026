import {FollowCursor} from './drag-cursor.js';

// Content › Portfolio › Click-through, per project. A project switched off (NDA work) keeps its Home cards and
// exploded hero on Home: clicks and keyboard activation are stopped before any route handler hears them, and the
// shared circular cursor reads "NDA" under a lock instead of opening anything.
export const NDA_CURSOR_LABEL='NDA';
export const LOCK_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
export const READ_MORE_CURSOR_LABEL='Read more';
// The surfaces that link through to a project page from Home; header and text links keep working.
export const PROJECT_LINK_SELECTOR='.homepage-layout :is([data-content-card],.project-card[href],.exploded-view-copy,.exploded-view-scene,.hero-project-read)';
export const HERO_READ_LINK_SELECTOR='.homepage-layout :is(.exploded-view-copy,.exploded-view-scene)';
const routeOf=link=>link.dataset.contentCard||link.getAttribute('href')?.replace(/^#/,'')||'';

export function lockedProjectLink(target,isLocked){
 const link=target?.closest?.(PROJECT_LINK_SELECTOR);
 return link&&isLocked(routeOf(link))?link:null;
}
export function heroReadLink(target,isLocked){
 const link=target?.closest?.(HERO_READ_LINK_SELECTOR);
 return link&&!isLocked(routeOf(link))?link:null;
}
export class ProjectClickThrough{
 constructor(root,{isLocked,readCursor=()=>false,doc=globalThis.document,win=globalThis.window}){
  this.root=root;this.isLocked=isLocked;this.readCursor=readCursor;this.follower=new FollowCursor({doc,win});this.link=null;this.mode=null;
  this.handlers={
   click:e=>{if(lockedProjectLink(e.target,this.isLocked)){e.preventDefault();e.stopPropagation();return;}if(this.mode==='read')this.clear();},
   pointermove:e=>this.track(e),
   pointerleave:()=>this.clear(),
   pointerdown:e=>{if(e.button===0&&this.link)this.follower.press(true);},
   pointerup:()=>this.follower.press(false)
  };
  for(const [type,fn] of Object.entries(this.handlers))root.addEventListener(type,fn,type==='click');
 }
 track(e){
  if(e.pointerType!=='mouse')return;
  const locked=lockedProjectLink(e.target,this.isLocked);
  if(locked){
   this.setActive(locked,'nda');
   this.follower.show(e.clientX,e.clientY,NDA_CURSOR_LABEL,{icon:LOCK_ICON});this.follower.move(e.clientX,e.clientY);
   return;
  }
  const readable=this.readCursor()?heroReadLink(e.target,this.isLocked):null;
  if(readable){
   this.setActive(readable,'read');
   this.follower.show(e.clientX,e.clientY,READ_MORE_CURSOR_LABEL);this.follower.move(e.clientX,e.clientY);
   return;
  }
  this.clear();
 }
 setActive(link,mode){
  if(link===this.link&&mode===this.mode)return;
  if(this.link){delete this.link.dataset.clickThrough;delete this.link.dataset.heroReadCursor;}
  this.link=link;this.mode=mode;
  if(mode==='nda')link.dataset.clickThrough='off';else link.dataset.heroReadCursor='on';
 }
 clear(){if(!this.link)return;delete this.link.dataset.clickThrough;delete this.link.dataset.heroReadCursor;this.link=null;this.mode=null;this.follower.hide();}
 destroy(){this.clear();for(const [type,fn] of Object.entries(this.handlers))this.root.removeEventListener(type,fn,type==='click');}
}
