import {EASE} from './motion-tokens.js';
// One reversible image-to-focus transition for prototype and full-screen actions.
// The close control sits centred at the top or bottom edge (where the menu is), so the window leaves a band for it on
// both sides instead of running underneath it.
export const FOCUS_MAX_WIDTH=1200,FOCUS_EDGE_BAND=136;
// A live prototype is used, not looked at, so it takes the viewport up to 1600×900 (leaving at least PROTOTYPE_MARGIN
// on every side, centred on larger screens); Close floats over the window's bottom edge rather than keeping a band of its own.
export const PROTOTYPE_MARGIN=24,PROTOTYPE_DESKTOP_MAX_WIDTH=1600,PROTOTYPE_DESKTOP_MAX_HEIGHT=900;
// Mobile prototypes sit in a centred iPhone 15 shell (393×852 screen + 12px bezel, twin --prototype-phone-bezel) above Close;
// on narrow phone viewports the mocked bezel steps aside for the full-screen window.
export const PROTOTYPE_PHONE_WIDTH=393,PROTOTYPE_PHONE_HEIGHT=852,PROTOTYPE_PHONE_BEZEL=12;
export const PROTOTYPE_PHONE_TOP=16,PROTOTYPE_PHONE_BOTTOM=116;
export const PROTOTYPE_PHONE_BREAKPOINT=PROTOTYPE_PHONE_WIDTH+PROTOTYPE_PHONE_BEZEL*2+PROTOTYPE_MARGIN*2;
export function isMobilePrototypeFrame(device,viewportWidth){
 return device==='mobile'&&viewportWidth>PROTOTYPE_PHONE_BREAKPOINT;
}
export function prototypeArea({width:vw,height:vh},device='desktop'){
 if(isMobilePrototypeFrame(device,vw)){
  const width=PROTOTYPE_PHONE_WIDTH+PROTOTYPE_PHONE_BEZEL*2;
  const availH=Math.max(320,vh-PROTOTYPE_PHONE_TOP-PROTOTYPE_PHONE_BOTTOM);
  const height=Math.min(PROTOTYPE_PHONE_HEIGHT+PROTOTYPE_PHONE_BEZEL*2,availH);
  return {left:Math.round((vw-width)/2),top:Math.round(PROTOTYPE_PHONE_TOP+(availH-height)/2),width,height};
 }
 const width=Math.min(PROTOTYPE_DESKTOP_MAX_WIDTH,Math.max(1,vw-PROTOTYPE_MARGIN*2));
 const height=Math.min(PROTOTYPE_DESKTOP_MAX_HEIGHT,Math.max(1,vh-PROTOTYPE_MARGIN*2));
 return {left:Math.round((vw-width)/2),top:Math.round((vh-height)/2),width,height};
}
export function focusedImageRect({width,height},{width:vw,height:vh},portrait=false){
 const band=Math.min(FOCUS_EDGE_BAND,vh*.18);
 const scale=Math.min((portrait?vw-48:Math.min(FOCUS_MAX_WIDTH,vw-48))/width,(vh-band*2)/height);
 const w=width*Math.max(.01,scale),h=height*Math.max(.01,scale);
 return {left:(vw-w)/2,top:(vh-h)/2,width:w,height:h};
}
// The focus grows out of the control that was pressed, so it reads as coming from the click. One scale, never stretched to the
// control's shape (that would squash the picture), just large enough to cover the control, centred on it.
export function originTransform(origin,target){
 const scale=Math.max(origin.width/target.width,origin.height/target.height,.01);
 const x=origin.left+origin.width/2-(target.left+target.width*scale/2),y=origin.top+origin.height/2-(target.top+target.height*scale/2);
 return `translate(${x}px,${y}px) scale(${scale})`;
}
// It is born at the control's size, so it fades up over the first part of the growth instead of appearing as a solid speck.
export const ORIGIN_FADE_SHARE=.3;
export function descriptionExitTargets(root){
 return [...root.querySelectorAll('.detail>.detail-caption,.detail>.project-client,.detail>h1,.detail>.project-summary,[data-detail-fact],.detail-project-qr,.detail-media-actions,.detail-footer,.story')]
  .sort((a,b)=>b.getBoundingClientRect().top-a.getBoundingClientRect().top);
}
export function mediaExitKeyframes(node,opacity='1'){
 return node.matches?.('.detail-media-actions')
  ?[{opacity,transform:'translateY(0px)'},{opacity:0,transform:'translateY(18px)'}]
  :[{opacity},{opacity:0}];
}
function youtubeEmbedUrl(value){
 const url=new URL(value),host=url.hostname.toLowerCase(),parts=url.pathname.split('/').filter(Boolean);
 const videoId=host==='youtu.be'?parts[0]:['youtube.com','www.youtube.com','m.youtube.com'].includes(host)?url.searchParams.get('v')|| (parts[0]==='embed'?parts[1]:null):null;
 if(!videoId||! /^[A-Za-z0-9_-]{11}$/.test(videoId))return value;
 const embed=new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);embed.searchParams.set('autoplay','1');embed.searchParams.set('playsinline','1');return embed.toString();
}
export class ProjectMediaFocus{
 constructor(root,{dock,duration=()=>400,reduced=()=>false}={}){this.root=root;this.dock=dock;this.duration=duration;this.reduced=reduced;this.animations=[];this.active=false;this.epoch=0;this.resize=()=>{if(this.active&&this.settled)this.layout();};addEventListener('resize',this.resize);}
 // Off a project page there is no `.detail`: the caller (a hero project stage) names the image to grow from and the element to hide.
 open(button,{prototypeUrl,prototypeTitle,prototypeDevice='desktop',detail=button.closest('.detail'),source=detail?.querySelector('.visual img'),visual=detail?.querySelector('.visual')}={}){
  if(this.active)return;
  if(!source)return;
  this.active=true;this.target=true;this.settled=false;this.trigger=button;this.source=source;this.sourceRect=source.getBoundingClientRect();const pressed=button.getBoundingClientRect();this.originRect=pressed.width&&pressed.height?pressed:this.sourceRect;this.portrait=detail?.dataset.cardOrientation==='portrait';
  this.saved={visibility:source.style.visibility,inert:this.root.inert,overflow:document.body.style.overflow};
  const radius=getComputedStyle(source).borderRadius;this.sourceRadius=radius;this.prototypeDevice=prototypeDevice==='mobile'?'mobile':'desktop';
  this.layer=document.createElement('div');this.layer.className='project-media-focus';this.layer.setAttribute('role','dialog');this.layer.setAttribute('aria-modal','true');this.layer.setAttribute('aria-label',prototypeUrl?prototypeTitle||'Project prototype':'Project image full screen');
  // A picture scaled up to a full-screen window only shows a crop of it, so a prototype grows an empty window of surface instead.
  this.image=prototypeUrl?this.prototypeWindow():document.createElement('img');this.image.classList.add('project-media-focus-image');this.image.style.borderRadius=radius;
  if(!prototypeUrl){this.image.src=source.currentSrc||source.src;this.image.alt=source.alt;}
  this.closeButton=document.createElement('button');this.closeButton.className='project-media-focus-close glass-surface';this.closeButton.type='button';this.closeButton.setAttribute('aria-label','Exit full screen');this.closeButton.dataset.tooltip='Exit full screen [Esc]';this.closeButton.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';this.closeButton.onclick=()=>this.close();
  this.closeButton.id='project-media-focus-close';this.layer.setAttribute('aria-owns',this.closeButton.id);
  // Close never travels and is always at the bottom centre: with the menu at the bottom it grows in the dock's own centre; with
  // the menu on top (right-aligned) it appears in place there while the menu fades. Keyboard focus must not pop the tooltip open.
  this.closeButton.dataset.tooltipPointerOnly='';
  const topMenu=document.documentElement.dataset.navPosition==='top';
  this.scrim=document.createElement('div');this.scrim.className='project-media-focus-scrim';this.scrim.setAttribute('aria-hidden','true');
  this.layer.append(this.scrim,this.image);document.body.append(this.layer);
  if(topMenu){this.closeButton.classList.add('is-floating');document.body.append(this.closeButton);}
  else this.dock().el.append(this.closeButton);
  this.prototypeUrl=prototypeUrl;this.prototypeTitle=prototypeTitle||'Interactive project prototype';if(prototypeUrl)this.startPrototype();document.documentElement.classList.add('media-focus-open');this.layout();
  const transform=originTransform(this.originRect,this.rect);
  this.image.style.transformOrigin='0 0';this.image.style.transform=transform;
  this.visual=visual;this.visualVisibility=this.visual.style.visibility;this.root.inert=true;document.body.style.overflow='hidden';
  this.trapFocus=e=>{if(e.key==='Tab'){e.preventDefault();(this.frameShown&&document.activeElement===this.closeButton?this.frame:this.closeButton).focus();}};document.addEventListener('keydown',this.trapFocus);
  const duration=this.reduced()?0:Math.max(80,this.duration());
  this.animations.push(this.scrim.animate([{opacity:0},{opacity:1}],{duration,easing:EASE.settle,fill:'both'}));
  this.imageAnimation=this.image.animate(this.growKeyframes(transform),{duration,easing:EASE.settle,fill:'both'});this.animations.push(this.imageAnimation);
  // The original frame (with any ripple canvas or hover video) leaves with the page rather than vanishing, since nothing flies out of it.
  this.animations.push(this.visual.animate([{opacity:getComputedStyle(this.visual).opacity},{opacity:0}],{duration:duration*.55,easing:EASE.leave,fill:'both'}));
  descriptionExitTargets(this.root).forEach((node,index)=>this.animations.push(node.animate(mediaExitKeyframes(node,getComputedStyle(node).opacity),{duration:duration*.55,delay:Math.min(index*24,duration*.4),easing:EASE.leave,fill:'both'})));
  this.dock().setMediaFocus(true,{duration});
  for(const node of detail?.querySelectorAll(':scope>.liquid-skin,:scope>.surface-effect-layer')??[])this.animations.push(node.animate([{opacity:getComputedStyle(node).opacity},{opacity:0}],{duration,easing:'ease',fill:'both'}));
  this.closeButton.focus({preventScroll:true});this.awaitEnd();
 }
 layout(){
  const size={width:this.source.naturalWidth||this.sourceRect.width,height:this.source.naturalHeight||this.sourceRect.height};
  const mobile=Boolean(this.prototypeUrl)&&isMobilePrototypeFrame(this.prototypeDevice,innerWidth);
  const area=this.prototypeUrl?prototypeArea({width:innerWidth,height:innerHeight},this.prototypeDevice):null;
  if(this.prototypeUrl){
   if(this.image.dataset)this.image.dataset.prototypeDevice=mobile?'mobile':'desktop';
   if(this.sourceRadius!==undefined)this.image.style.borderRadius=mobile?'':this.sourceRadius;
  }
  this.rect=area||focusedImageRect(size,{width:innerWidth,height:innerHeight},this.portrait);
  for(const key of ['left','top','width','height'])this.image.style[key]=this.rect[key]+'px';
  if(!area&&this.source.srcset){this.image.fetchPriority='high';this.image.sizes=Math.ceil(this.rect.width)+'px';this.image.srcset=this.source.srcset;}
  if(this.settled&&this.imageAnimation)this.imageAnimation.effect.setKeyframes(this.growKeyframes(originTransform(this.originRect,this.rect)));
 }
 growKeyframes(transform){return [{transform,opacity:0},{opacity:1,offset:ORIGIN_FADE_SHARE},{transform:'none',opacity:1}];}
 awaitEnd(){const epoch=++this.epoch;Promise.all(this.animations.map(a=>a.finished.catch(()=>{}))).then(()=>{if(epoch!==this.epoch||!this.active)return;if(!this.target){this.destroy();return;}this.settled=true;this.image.style.transform='none';if(this.frame)this.revealPrototype();});}
 // The window is the skeleton: a surface with the card's inner edge and a quick wash, growing while the prototype loads inside
 // it, hidden. The live page fades in only once it has loaded and the window has landed.
 prototypeWindow(){
  const pane=document.createElement('div');pane.className='project-media-focus-window';
  this.wash=document.createElement('div');this.wash.className='project-media-focus-wash';this.wash.setAttribute('aria-hidden','true');pane.append(this.wash);
  return pane;
 }
 startPrototype(){
  this.frame=document.createElement('iframe');this.frame.className='project-media-focus-prototype';this.frame.title=this.prototypeTitle;this.frame.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; web-share');this.frame.setAttribute('allowfullscreen','');
  this.frameLoaded=false;this.frameShown=false;const frame=this.frame;frame.addEventListener('load',()=>{if(frame!==this.frame)return;this.frameLoaded=true;this.revealPrototype();},{once:true});
  frame.src=youtubeEmbedUrl(this.prototypeUrl);this.image.append(frame);this.releaseVideoKeys();
 }
 revealPrototype(){
  if(!this.settled||!this.frameLoaded||this.frameShown)return;this.frameShown=true;this.layer.classList.add('is-prototype-ready');
  const wash=this.wash;this.wash=null;if(this.reduced()){wash.remove();return;}
  this.frame.addEventListener('transitionend',()=>wash.remove(),{once:true});
 }
 // A clicked YouTube player keeps keyboard focus and swallows Escape, so the page could no longer be closed with it. Focus goes back
 // to Close after a click in the video; the player is still driven with the mouse. Interactive prototypes keep their keyboard.
 releaseVideoKeys(){
  if(!this.frame.src.includes('youtube-nocookie.com/embed/'))return;
  this.videoBlur=()=>setTimeout(()=>{if(this.frame&&document.activeElement===this.frame)this.closeButton.focus({preventScroll:true});},0);
  addEventListener('blur',this.videoBlur);
 }
 close(){if(!this.active||!this.target)return;removeEventListener('blur',this.videoBlur);this.target=false;this.settled=false;document.documentElement.classList.remove('media-focus-open');this.closeButton.classList.add('is-leaving');this.dock?.().setMediaFocus(false,{duration:this.duration(),returnFocus:this.trigger});this.frame?.remove();this.frame=null;this.frameShown=false;if(this.reduced()){this.destroy();return;}for(const a of this.animations)a.reverse();this.awaitEnd();}
 destroy(){if(!this.active)return;this.active=false;++this.epoch;removeEventListener('blur',this.videoBlur);document.documentElement.classList.remove('media-focus-open');this.dock?.().setMediaFocus(false,{duration:this.duration()});document.removeEventListener('keydown',this.trapFocus);this.closeButton?.remove();this.animations.forEach(a=>a.cancel());this.animations=[];this.layer.remove();this.visual.style.visibility=this.visualVisibility;this.root.inert=this.saved.inert;document.body.style.overflow=this.saved.overflow;if(this.trigger.isConnected)this.trigger.focus({preventScroll:true});this.frame=null;this.frameShown=false;this.wash=null;}
}
