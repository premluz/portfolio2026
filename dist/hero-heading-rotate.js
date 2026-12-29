// Animated home hero h1 (MOTION.md → Hero heading rotation, setting prem-animated-hero-heading).
// Keeps a static lead line ("Product designer for") above a clipped vertical slot that cycles phrases on compositor
// properties only (transform, opacity, 2px blur crossfade mask). Pauses off-screen, in background tabs, during the
// name intro, and under reduced motion / Animation off.
import {EASE,HERO_ROTATE,NAME_INTRO} from './motion-tokens.js';

export const HERO_ROTATE_LEAD='Product designer for';
export const HERO_ROTATE_PHRASES=Object.freeze([
'data-rich systems',
'AI-native products',
'enterprise platforms'
]);

const accessibleSummary=()=>`${HERO_ROTATE_LEAD} ${HERO_ROTATE_PHRASES.slice(0,-1).join(', ')}, and ${HERO_ROTATE_PHRASES.at(-1)}`;

function buildSlotMarkup(phrase){
 return `<span class="hero-rotate-lead" aria-hidden="true">${HERO_ROTATE_LEAD}</span><span class="hero-rotate-window" data-hero-rotate-slot aria-hidden="true"><span class="hero-rotate-item">${phrase}</span></span>`;
}

function swapPhrase(slot,nextText,animations){
 const current=slot.querySelector('.hero-rotate-item:not(.is-exiting)');
 if(!current)return;
 const incoming=slot.ownerDocument.createElement('span');
 incoming.className='hero-rotate-item';incoming.textContent=nextText;
 current.classList.add('is-exiting');
 slot.append(incoming);
 const blur=`blur(${HERO_ROTATE.blurPx}px)`;
 const out=current.animate(
  [{transform:'translate3d(0,0,0)',opacity:1,filter:'blur(0px)'},{transform:`translate3d(0,-${HERO_ROTATE.travelPct}%,0)`,opacity:0,filter:blur}],
  {duration:HERO_ROTATE.exitMs,easing:EASE.leave,fill:'forwards'}
 );
 const enter=incoming.animate(
  [{transform:`translate3d(0,${HERO_ROTATE.travelPct}%,0)`,opacity:0,filter:blur},{transform:'translate3d(0,0,0)',opacity:1,filter:'blur(0px)'}],
  {duration:HERO_ROTATE.enterMs,delay:HERO_ROTATE.overlapMs,easing:EASE.settle,fill:'backwards'}
 );
 animations.add(out);animations.add(enter);
 out.finished.then(()=>{animations.delete(out);current.remove();},()=>{animations.delete(out);});
 enter.finished.then(()=>{animations.delete(enter);},()=>{animations.delete(enter);});
}

export function mountHeroHeadingRotate(heading,{reduced=()=>false,dwellMs=HERO_ROTATE.dwellMs,firstDwellMs=HERO_ROTATE.firstDwellMs}={}){
 if(!heading)return {setDwell(){},setFirstDwell(){},destroy(){}};
 const originalHTML=heading.innerHTML,originalLabel=heading.getAttribute('aria-label');
 const doc=heading.ownerDocument,html=doc.documentElement;
 const clampDwell=ms=>Math.max(HERO_ROTATE.dwellMinS*1000,Math.min(HERO_ROTATE.dwellMaxS*1000,Number(ms)||HERO_ROTATE.dwellMs));
 const clampFirst=ms=>Math.max(HERO_ROTATE.firstDwellMinS*1000,Math.min(HERO_ROTATE.firstDwellMaxS*1000,Number(ms)||HERO_ROTATE.firstDwellMs));
 let index=0,timer=0,inView=true,dead=false,waitingForIntro=false,rotated=false,dwell=clampDwell(dwellMs),firstDwell=clampFirst(firstDwellMs);
 const animations=new Set();

 heading.classList.add('hero-heading-rotate');
 heading.setAttribute('aria-label',accessibleSummary());
 heading.innerHTML=buildSlotMarkup(HERO_ROTATE_PHRASES[0]);

 const introBusy=()=>html.classList.contains(NAME_INTRO.rootClass)||html.classList.contains(NAME_INTRO.flightClass)||!!heading.querySelector('.name-intro-char')||heading.getAttribute('aria-busy')==='true'||heading.dataset.heroRotateStreaming==='true';
 const canTick=()=>!dead&&!reduced()&&inView&&!doc.hidden&&!heading.closest('.retained-home')&&!heading.closest('.home-view-split');

 const schedule=(delay=dwell)=>{
  clearTimeout(timer);timer=0;
  if(dead||reduced())return;
  timer=setTimeout(tick,delay);
 };
 const tick=()=>{
  timer=0;
  if(!canTick()){if(!dead&&!reduced())schedule(dwell);return;}
  if(introBusy()){waitingForIntro=true;schedule(HERO_ROTATE.enterMs);return;}
  if(waitingForIntro){waitingForIntro=false;schedule(firstDwell);return;}
  const slot=heading.querySelector('[data-hero-rotate-slot]');
  if(!slot){schedule(dwell);return;}
  rotated=true;
  index=(index+1)%HERO_ROTATE_PHRASES.length;
  swapPhrase(slot,HERO_ROTATE_PHRASES[index],animations);
  schedule(dwell+HERO_ROTATE.enterMs+HERO_ROTATE.overlapMs);
 };

 const onVisibility=()=>{if(doc.hidden){clearTimeout(timer);timer=0;}else if(!dead&&!reduced())schedule(dwell);};
 doc.addEventListener('visibilitychange',onVisibility);
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  inView=entries.some(entry=>entry.isIntersecting);
  if(inView&&!timer&&!dead&&!reduced())schedule(dwell);
  else if(!inView){clearTimeout(timer);timer=0;}
 },{threshold:0}):null;
 observer?.observe(heading);
 if(!reduced())schedule(firstDwell);

 return {
  setDwell(nextMs){
   dwell=clampDwell(nextMs);
   if(!dead&&!reduced()&&inView&&!doc.hidden)schedule(dwell);
  },
  setFirstDwell(nextMs){
   firstDwell=clampFirst(nextMs);
   if(!rotated&&!dead&&!reduced()&&inView&&!doc.hidden&&!introBusy())schedule(firstDwell);
  },
  destroy(){
   if(dead)return;dead=true;clearTimeout(timer);timer=0;
   doc.removeEventListener('visibilitychange',onVisibility);observer?.disconnect();
   for(const animation of animations)animation.cancel();animations.clear();
   heading.classList.remove('hero-heading-rotate');
   if(originalLabel===null)heading.removeAttribute('aria-label');else heading.setAttribute('aria-label',originalLabel);
   heading.innerHTML=originalHTML;
  }
 };
}
