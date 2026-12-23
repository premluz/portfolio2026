// Name intro (MOTION.md → Name intro, setting prem-name-intro): on the first load of home the name streams in large,
// centred, letter by letter; it holds a beat, dips, then flies along an arc into the header, where the real name takes
// over in the same frame. The page then lands in one tight stagger, the hero h1 streaming smoothly per grapheme.
// Any key, click or wheel during the intro settles everything at once (MOTION.md principle 8).
import {EASE,DISTANCE,NAME_INTRO} from './motion-tokens.js';
import {streamEdgeText} from './text-stream-edge.js';
import {revealDuration,revealGap,graphemes} from './text-stream-engine.js';
import {headingRevealOptions,readTextEffects} from './text-effects-settings.js';
import {staggerHeroLogos} from './hero-logos.js';

const SKIP_EVENTS=['pointerdown','keydown','wheel','hashchange'];
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
// The text's own box, not its element's: a stacked name is a full-width block.
const textRect=node=>{const range=document.createRange();range.selectNodeContents(node);return range.getBoundingClientRect();};
const shown=node=>!!node&&node.getClientRects().length>0;

function tintColor(style,index){
 if(style.tint==='single')return `var(--text-effect-${style.color})`;
 if(style.tint==='multi')return `var(--text-effect-prism-${index%4+1})`;
 return null;
}

// Wraps every text node inside `container` into one inline span per grapheme up front, so the browser never
// re-shapes kerning pairs or line wraps while letters fade in on the compositor.
function wrapGraphemes(root,container){
 const chars=[],walker=root.createTreeWalker(container,NodeFilter.SHOW_TEXT),nodes=[];
 for(let node=walker.nextNode();node;node=walker.nextNode())nodes.push(node);
 for(const node of nodes){
  const fragment=root.createDocumentFragment();
  for(const glyph of graphemes(node.nodeValue||'')){
   const span=root.createElement('span');span.className='name-intro-char';span.textContent=glyph;
   fragment.append(span);chars.push(span);
  }
  node.replaceWith(fragment);
 }
 return chars;
}

function animateChars(chars,{style,timing,delay=0,track}){
 const gap=revealGap(chars.length,timing);
 return Promise.allSettled(chars.map((char,index)=>{
  const tint=tintColor(style,index);
  const frames=tint?[{opacity:0,color:tint},{offset:.45,opacity:.85,color:tint},{opacity:1,color:'inherit'}]:[{opacity:0},{opacity:1}];
  return track(char.animate(frames,{duration:timing.fade,delay:delay+index*gap,easing:EASE.settle,fill:'backwards'})).finished;
 }));
}

function buildStage(root,target){
 const stage=root.createElement('div'),word=root.createElement('span');
 stage.className='name-intro-stage';stage.setAttribute('aria-hidden','true');word.className='name-intro-word';
 // Tracking is matched in em, so the landed copy sets exactly as the header name does.
 const style=getComputedStyle(target),tracking=(parseFloat(style.letterSpacing)||0)/parseFloat(style.fontSize);
 stage.style.setProperty('--name-intro-tracking',`${tracking}em`);
 stage.append(word);root.body.append(stage);return {stage,word};
}

// The transform that lays the large copy's text box exactly over the header name's text box, origin at the word's corner.
function flightGeometry(word,target){
 const box=word.getBoundingClientRect(),text=textRect(word),goal=textRect(target),scale=goal.width/text.width;
 return {box,scale,x:goal.left-box.left-(text.left-box.left)*scale,y:goal.top-box.top-(text.top-box.top)*scale};
}

// Horizontal and vertical legs run on different curves, so the path bends into an arc; a centred dip first is the wind-up.
function fly(stage,word,target,track){
 const {box,scale,x,y}=flightGeometry(word,target),duration=NAME_INTRO.travelMs,swell=NAME_INTRO.anticipationScale-1;
 const dipX=-swell*box.width/2,dipY=NAME_INTRO.anticipationPx-swell*box.height/2;
 track(stage.animate([
  {transform:'none',easing:EASE.standard},
  {offset:NAME_INTRO.anticipation,transform:`translateX(${dipX}px)`,easing:EASE.glide},
  {transform:`translateX(${x}px)`}
 ],{duration,fill:'forwards'}));
 return track(word.animate([
  {transform:'none',easing:EASE.standard},
  {offset:NAME_INTRO.anticipation,transform:`translateY(${dipY}px) scale(${NAME_INTRO.anticipationScale})`,easing:EASE.swoop},
  {transform:`translateY(${y}px) scale(${scale})`}
 ],{duration,fill:'forwards'})).finished;
}

function streamName(root,word,text,track){
 const {style}=headingRevealOptions(readTextEffects()),timing=NAME_INTRO.stream,duration=revealDuration(graphemes(text).length,timing);
 track(word.animate([{transform:`translateY(${NAME_INTRO.riseEm}em) scale(${NAME_INTRO.riseScale})`},{transform:'none'}],{duration,easing:EASE.settle}));
 if(style.effect==='scramble')return new Promise(resolve=>{const finish=streamEdgeText(word,text,{style,timing,onComplete:resolve});track({cancel:finish});});
 word.textContent=text;
 const chars=wrapGraphemes(root,word);
 return animateChars(chars,{style,timing,track});
}

// Streams the hero h1 in place without changing white-space or line balance; restores original markup on finish or skip.
function streamHeroHeading(root,heading,delay,track){
 const markup=heading.innerHTML,text=heading.textContent.replace(/\s+/g,' ').trim(),{style,timing}=headingRevealOptions(readTextEffects());
 if(style.effect==='scramble'){
  let finish=null,timer=0,done=false;
  const restore=()=>{if(done)return;done=true;clearTimeout(timer);finish?.();heading.innerHTML=markup;heading.style.opacity='';heading.removeAttribute('aria-busy');};
  heading.style.opacity='0';track({cancel:restore});
  return new Promise(resolve=>{timer=setTimeout(()=>{if(done)return;heading.style.opacity='';finish=streamEdgeText(heading,text,{style,timing,onComplete:()=>{restore();resolve();}});},delay);});
 }
 const accessible=root.createElement('span'),visual=root.createElement('span');
 accessible.className='sr';accessible.textContent=text;visual.setAttribute('aria-hidden','true');
 for(const child of [...heading.childNodes])visual.append(child.cloneNode(true));
 const chars=wrapGraphemes(root,visual);
 heading.replaceChildren(accessible,visual);
 let done=false;
 const restore=()=>{if(done)return;done=true;heading.innerHTML=markup;};
 track({cancel:restore});
 return animateChars(chars,{style,timing,delay,track}).then(restore);
}

// Each element rises the page's lift and fades in, holding hidden until its step begins.
function rise(node,delay,track,{from='none'}={}){
 const keyframes=[{opacity:0,transform:`translateY(${DISTANCE.lift}px) ${from}`.trim()},{opacity:1,transform:'none'}];
 return track(node.animate(keyframes,{duration:NAME_INTRO.landDuration,delay,easing:EASE.settle,fill:'backwards'})).finished;
}

// Pre-fetches and decodes the avatar bitmap during the name stream so its border never paints before its pixels.
function warmAvatar(root){
 const img=root.querySelector('header .brand-avatar');
 if(!img)return {done:true,promise:Promise.resolve()};
 img.fetchPriority='high';img.decoding='sync';
 const state={done:false,promise:null},mark=()=>{state.done=true;};
 const loaded=img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});});
 state.promise=loaded.then(()=>img.naturalWidth>0?img.decode?.().catch(()=>{}):undefined).then(mark,mark);
 return state;
}

function revealAvatar(avatar,ready,track){
 const from=`scale(${NAME_INTRO.avatarScale})`;
 if(ready.done)return rise(avatar,0,track,{from});
 const hold=track(avatar.animate([{opacity:0},{opacity:0}],{duration:1,fill:'both'}));
 let cancelled=false;
 track({cancel(){cancelled=true;hold.cancel();}});
 return ready.promise.then(()=>{hold.cancel();if(!cancelled)return rise(avatar,0,track,{from});});
}

function landPage(root,main,track,avatarReady){
 const step=NAME_INTRO.landStep,header=root.querySelector('header'),hero=main.querySelector('.home-hero');
 const avatar=header?.querySelector('.brand'),role=header?.querySelector('.brand-role'),dock=root.querySelector('#dock');
 const promises=[];
 if(shown(avatar))promises.push(revealAvatar(avatar,avatarReady,track));
 if(shown(role))promises.push(rise(role,step,track));
 if(shown(dock))promises.push(track(dock.animate([{opacity:0},{opacity:1}],{duration:NAME_INTRO.landDuration,delay:step,easing:EASE.settle,fill:'backwards'})).finished);
 if(hero){
  const badge=hero.querySelector('.badge'),heading=hero.querySelector('h1'),strapline=hero.querySelector('.hero-strapline'),copy=hero.querySelector('[data-hero-copy]'),logos=hero.querySelector('.hero-logos');
  let cursor=step;
  if(shown(badge)){promises.push(rise(badge,cursor,track));cursor+=step;}
  if(shown(heading)){promises.push(streamHeroHeading(root,heading,cursor,track));cursor+=step;}
  if(shown(strapline)){promises.push(rise(strapline,cursor,track));cursor+=step;}
  if(shown(copy)){promises.push(rise(copy,cursor,track));cursor+=step;}
  if(shown(logos))promises.push(...staggerHeroLogos(logos,{delay:cursor,duration:NAME_INTRO.landDuration,step:NAME_INTRO.logoStep,lift:DISTANCE.exitDrop,scale:NAME_INTRO.logoScale,track}));
 }
 const rest=[...main.querySelectorAll('.homepage-layout>*')].filter(node=>node!==hero&&shown(node));
 rest.forEach((node,index)=>promises.push(rise(node,Math.min((index+3)*step,NAME_INTRO.landMaxDelay),track)));
 return Promise.allSettled(promises);
}

/** Hides the page under the intro until play(); returns null (and hides nothing) when there is no header name to land on. */
export function prepareNameIntro(root=document,{main=root.querySelector('#main')}={}){
 const html=root.documentElement,target=root.querySelector('header .brand-name'),text=target?.textContent.trim();
 if(!shown(target)||!text||!main){html.classList.remove(NAME_INTRO.rootClass,NAME_INTRO.flightClass);return null;}
 html.classList.add(NAME_INTRO.rootClass,NAME_INTRO.flightClass);
 const animations=[],track=animation=>{animations.push(animation);return animation;},avatarReady=warmAvatar(root);
 let stage=null,revealTimer=0,pageRevealed=false,flightDone=false,settled=false;
 const revealPageContent=()=>{
  if(pageRevealed)return Promise.resolve();pageRevealed=true;
  const landing=landPage(root,main,track,avatarReady);html.classList.remove(NAME_INTRO.rootClass);return landing;
 };
 const finishFlight=()=>{
  if(flightDone)return;flightDone=true;stage?.stage.remove();
  // Flush opacity:1 while transition:none still holds on flightClass so header .brand never runs its delayed swap fade.
  void html.offsetWidth;html.classList.remove(NAME_INTRO.flightClass);
 };
 const settle=()=>{
  if(settled)return;settled=true;clearTimeout(revealTimer);
  for(const event of SKIP_EVENTS)removeEventListener(event,settle,true);
  for(const animation of animations.splice(0))animation.cancel?.();
  html.classList.remove(NAME_INTRO.rootClass);finishFlight();
 };
 const sequence=async()=>{
  await wait(NAME_INTRO.startMs);if(settled)return;
  stage=buildStage(root,target);await streamName(root,stage.word,text,track);if(settled)return;
  await wait(NAME_INTRO.holdMs);if(settled)return;
  const flight=fly(stage.stage,stage.word,target,track);
  let landing=Promise.resolve();
  revealTimer=setTimeout(()=>{if(!settled)landing=revealPageContent();},NAME_INTRO.travelMs*NAME_INTRO.revealAt);
  await flight;if(settled)return;
  clearTimeout(revealTimer);
  if(!pageRevealed)landing=revealPageContent();
  finishFlight();
  for(const event of SKIP_EVENTS)removeEventListener(event,settle,true);
  await landing;settled=true;
 };
 return {play(){
  for(const event of SKIP_EVENTS)addEventListener(event,settle,{capture:true,passive:true});
  sequence().catch(error=>{console.error('Name intro failed; showing the page',error);settle();});
  return true;
 },settle};
}
