// Logo strip under the hero description; the Content Home "Logo strip" switch shows it (data-home-section="logos").
import {EASE,DURATION} from './motion-tokens.js';
// Width and height come from each SVG's viewBox so the strip never reflows while the files load.
export const HERO_LOGOS=Object.freeze([
 {name:'GalaChain',file:'GalaChain.svg',width:108,height:23},
 {name:'Tracr',file:'Tracr.svg',width:64,height:18},
 {name:'PlayStation',file:'PlayStation.svg',width:128,height:24},
 {name:'De Beers',file:'DeBeers.svg',width:130,height:30},
 {name:'Deutsche Bank',file:'Deutsche_Bank.svg',width:117,height:25},
 {name:'Vodafone',file:'Vodafone.svg',width:111,height:22},
 {name:'Kingfisher',file:'Kingfisher.svg',width:84,height:26},
 {name:'The Body Shop',file:'TheBodyShop.svg',width:150,height:21}
]);
// Three identical copies: the track moves by exactly one copy per loop, and three keep the rail filled at the widest content width.
export const HERO_LOGO_COPIES=3;

const listMarkup=(logos,decorative)=>`<ul class="hero-logos-set"${decorative?' aria-hidden="true"':''}>${logos.map(logo=>`<li><img src="assets/logos/${logo.file}" width="${logo.width}" height="${logo.height}" alt="${decorative?'':logo.name}" decoding="async" draggable="false"></li>`).join('')}</ul>`;

export function heroLogosMarkup(logos=HERO_LOGOS){
 if(!logos.length)return '';
 const sets=Array.from({length:HERO_LOGO_COPIES},(_,index)=>listMarkup(logos,index>0)).join('');
 return `<div class="hero-logos" data-home-section="logos" role="region" aria-label="Companies I have worked with"><div class="hero-logos-track">${sets}</div></div>`;
}

const LOOP='hero-logos-scroll';
const GLIDE_DECAY_MS=180,MIN_GLIDE_VELOCITY=0.01,STALE_VELOCITY_MS=80,VELOCITY_BLEND=0.6;
const loopOf=track=>track.getAnimations().find(animation=>animation.animationName===LOOP);
const wrapPhase=(time,duration)=>((time%duration)+duration)%duration;
// Moving the strip to another parent (the retained home layer during a project transition, and back) restarts its CSS
// loop, which snapped the logos to the first one. Call before the move; the returned function puts the loop back where it was.
export function holdHeroLogoPhase(root){
 const saved=[...root.querySelectorAll('.hero-logos-track')].map(track=>[track,loopOf(track)?.currentTime]).filter(([,time])=>time!=null);
 return ()=>{for(const [track,time] of saved){const loop=loopOf(track);if(loop)loop.currentTime=time;}};
}
// Drag scrubs the CSS marquee's own currentTime so releasing resumes the endless loop from the exact pixel with no jump.
function startLogoGlide(loop,velocity,msPerPx,duration,{requestFrame,cancelFrame,now}){
 let vx=velocity,last=now(),frame=0;
 const step=timestamp=>{
  const dt=Math.max(0,timestamp-last);last=timestamp;
  vx*=Math.exp(-dt/GLIDE_DECAY_MS);
  if(Math.abs(vx)<=MIN_GLIDE_VELOCITY){frame=0;return;}
  loop.currentTime=wrapPhase((Number(loop.currentTime)||0)-vx*dt*msPerPx,duration);
  frame=requestFrame(step);
 };
 frame=requestFrame(step);
 return ()=>{if(frame){cancelFrame(frame);frame=0;}};
}
export function mountHeroLogoDrag(root,{requestFrame=globalThis.requestAnimationFrame?.bind(globalThis),cancelFrame=globalThis.cancelAnimationFrame?.bind(globalThis),now=()=>performance.now()}={}){
 if(!root)return ()=>{};
 let active=null,stopGlide=null;
 const cancelGlide=()=>{stopGlide?.();stopGlide=null;};
 const onDown=event=>{
  if(event.pointerType==='mouse'&&event.button!==0)return;
  const strip=event.target?.closest?.('.hero-logos'),track=strip?.querySelector?.('.hero-logos-track');
  const loop=track&&loopOf(track),duration=Number(loop?.effect?.getTiming?.().duration),copyWidth=(track?.scrollWidth||0)/HERO_LOGO_COPIES;
  if(!loop||!(duration>0)||!(copyWidth>0))return;
  cancelGlide();loop.pause();
  strip.setPointerCapture?.(event.pointerId);strip.dataset.dragging='true';
  active={strip,loop,duration,msPerPx:duration/copyWidth,pointerId:event.pointerId,startX:event.clientX,lastX:event.clientX,lastAt:event.timeStamp,vx:0,startTime:wrapPhase(Number(loop.currentTime)||0,duration)};
 };
 const onMove=event=>{
  if(!active||event.pointerId!==active.pointerId)return;
  const dt=event.timeStamp-active.lastAt;
  if(dt>0)active.vx=active.vx*(1-VELOCITY_BLEND)+((event.clientX-active.lastX)/dt)*VELOCITY_BLEND;
  active.lastX=event.clientX;active.lastAt=event.timeStamp;
  active.loop.currentTime=wrapPhase(active.startTime-(event.clientX-active.startX)*active.msPerPx,active.duration);
 };
 const onEnd=event=>{
  if(!active||event.pointerId!==active.pointerId)return;
  const {strip,loop,duration,msPerPx,vx,lastAt}=active;active=null;
  strip.releasePointerCapture?.(event.pointerId);delete strip.dataset.dragging;
  loop.play();
  if(requestFrame&&cancelFrame&&Math.abs(vx)>MIN_GLIDE_VELOCITY&&event.timeStamp-lastAt<STALE_VELOCITY_MS)stopGlide=startLogoGlide(loop,vx,msPerPx,duration,{requestFrame,cancelFrame,now});
 };
 root.addEventListener('pointerdown',onDown);root.addEventListener('pointermove',onMove);root.addEventListener('pointerup',onEnd);root.addEventListener('pointercancel',onEnd);
 return ()=>{cancelGlide();if(active){delete active.strip.dataset.dragging;active.loop.play();active=null;}root.removeEventListener('pointerdown',onDown);root.removeEventListener('pointermove',onMove);root.removeEventListener('pointerup',onEnd);root.removeEventListener('pointercancel',onEnd);};
}
// The logos arrive one after another, left to right, like the hero lines above them. Steps shrink to fit the phase so
// none is dropped; logos still behind the strip's edge arrive with the last visible one.
export function staggerHeroLogos(strip,{delay=0,duration,step:explicitStep=null,lift=0,scale=1,track=animation=>animation}){
 const bounds=strip.getBoundingClientRect();
 const items=[...strip.querySelectorAll('.hero-logos-set li')].map(item=>({item,rect:item.getBoundingClientRect()}));
 const shown=items.filter(({rect})=>rect.right>bounds.left&&rect.left<bounds.right).sort((a,b)=>a.rect.left-b.rect.left).map(({item})=>item);
 const step=explicitStep??(shown.length>1?Math.min(DURATION.staggerStep,duration*DURATION.staggerSpan/(shown.length-1)):0);
 const last=delay+Math.max(0,shown.length-1)*step;
 const from=[lift?`translateY(${lift}px)`:'',scale!==1?`scale(${scale})`:''].filter(Boolean).join(' ');
 const frames=from?[{opacity:0,transform:from},{opacity:1,transform:'none'}]:[{opacity:0},{opacity:1}];
 return items.map(({item})=>{const index=shown.indexOf(item);return track(item.animate(frames,{duration,delay:index<0?last:delay+index*step,easing:EASE.settle,fill:'backwards'})).finished;});
}
