import {escapeText} from './content/html.js';
import {DURATION} from './motion-tokens.js';
import {smooth} from './exploded-view.js';
import {mountSelectionPill} from './selection-pill.js';

// Carousel: a hero project with more than one scene shows a small picker on its stage. Scroll explodes the first scene as
// before; a click swaps scenes on a conveyor. Every card of the shown scene, still exploded, slides along the plane's own x axis
// (so it keeps the slant and travels on it) and fades, while the next scene's cards slide in behind it on the same line from
// the other side. Forward (a later scene) moves left; back moves right. The highest cards lead, the ground follows. A second
// click mid-swap plays it back from where it is. Off unless the setting is on (`data-exploded-carousel="on"` on <html>).
// `travel`: how far a card slides, as a share of the scene width. `stagger`: the delay between neighbouring cards, as a share
// of the swap; it shrinks for scenes with many layers so every card still gets at least `minSpan` of the swap to move.
export const SLIDE=Object.freeze({travel:.45,stagger:.07,minSpan:.55,minDurationShare:.58});
// Narrow portrait scenes (Bastion) travel a fraction of a desktop scene's width, so their swap scales down to keep pace.
export const swapDuration=scene=>Math.round(DURATION.explodedSwap*Math.max(SLIDE.minDurationShare,Math.min(1,scene.width/scene.height)));

// Scenes in one carousel share the plane, so they must share its size, fit and pose; anything else would jump on a swap.
export function assertCarousel(scenes){
 const [first]=scenes;
 for(const scene of scenes){
  if(!scene.label)throw new Error(`Carousel scene "${scene.id}" has no label for its picker`);
  const off=['width','height'].filter(key=>scene[key]!==first[key]).concat(JSON.stringify(scene.pose)!==JSON.stringify(first.pose)?['pose']:[],JSON.stringify(scene.fit)!==JSON.stringify(first.fit)?['fit']:[]);
  if(off.length)throw new Error(`Carousel scene "${scene.id}" differs from "${first.id}" in ${off.join(', ')}; scenes in one carousel share the plane`);
 }
}
// A swap from scene `from` to scene `to`: `s` runs 0 → 1 and heads for `aim` (1 = arrive at `to`, 0 = back to `from`).
// Settled when `s` has reached `aim`. Playing back runs the same swap in reverse, so every card retraces its own path.
export const CAROUSEL_START=Object.freeze({from:0,to:0,s:1,aim:1});
export const shownScene=state=>state.s===state.aim?(state.aim?state.to:state.from):undefined;
export function carouselTarget(state,index){
 const shown=shownScene(state);
 if(shown!==undefined)return index===shown?state:{from:shown,to:index,s:0,aim:1};
 if(index===state.from)return state.aim===0?state:{...state,aim:0};
 if(index===state.to)return state.aim===1?state:{...state,aim:1};
 // Mid-swap to a third scene: finish this swap first.
 return state;
}
// How far along its path each of `count` layers is at `s`: highest (last) layer first, the ground last.
export function slideProgress(count,s){
 const stagger=count>1?Math.min(SLIDE.stagger,(1-SLIDE.minSpan)/(count-1)):0,span=1-stagger*(count-1);
 return Array.from({length:count},(_,index)=>{const delay=(count-1-index)*stagger;return smooth(s,[delay,delay+span]);});
}
// Which scenes are on screen and, per layer, where along the plane it is (`x`, capture pixels) and how visible (`fade`).
export function swapMix(state,scenes){
 const home=index=>({index,layers:scenes[index].layers.map(()=>({x:0,fade:1}))}),shown=shownScene(state);
 if(shown!==undefined||state.from===state.to)return [home(shown??state.to)];
 const direction=state.to>state.from?-1:1,distance=SLIDE.travel*scenes[state.from].width;
 const leaving={index:state.from,layers:slideProgress(scenes[state.from].layers.length,state.s).map(p=>({x:direction*p*distance,fade:1-p}))};
 const arriving={index:state.to,layers:slideProgress(scenes[state.to].layers.length,state.s).map(p=>({x:-direction*(1-p)*distance,fade:p}))};
 return [leaving,arriving];
}
export function carouselMarkup(scenes,title){
 const options=scenes.map((scene,index)=>`<button class="exploded-carousel-option" type="button" data-exploded-carousel-option="${index}" aria-pressed="${index===0}">${escapeText(scene.label)}</button>`).join('');
 return `<div class="exploded-carousel glass-surface" role="group" aria-label="${escapeText(title)} views">${options}</div>`;
}

export class ExplodedCarousel{
 constructor(view,scenes,{reduced=()=>false,environment=globalThis}={}){
  assertCarousel(scenes);
  this.view=view;this.scenes=scenes;this.reduced=reduced;this.environment=environment;this.state=CAROUSEL_START;
  this.group=view.root.querySelector('.exploded-carousel');
  this.pill=mountSelectionPill(this.group,{items:'[data-exploded-carousel-option]',current:'[aria-pressed="true"]'});
  this.onClick=event=>{const option=event.target.closest('[data-exploded-carousel-option]');if(option)this.go(Number(option.dataset.explodedCarouselOption));};
  // Fetch the other scenes before they are asked for: once the first has exploded (if the picker is showing), or the moment
  // a pointer or focus reaches the picker. Either way they stay out of the first paint.
  this.onSettled=()=>{if(this.group.checkVisibility())this.preload();};
  this.onReach=()=>this.preload();
  this.group.addEventListener('click',this.onClick);this.group.addEventListener('pointerenter',this.onReach);this.group.addEventListener('focusin',this.onReach);
  view.root.addEventListener('exploded-view-settled',this.onSettled);
 }
 preload(){if(this.view.built&&!this.dead)for(const scene of this.scenes)this.view.addScene(scene);}
 go(index){
  if(this.dead||!this.view.built)return;
  const next=carouselTarget(this.state,index);if(next===this.state)return;
  this.preload();this.state=next;const target=next.aim?next.to:next.from;
  this.view.restartClips?.(this.scenes[target]);
  for(const option of this.group.querySelectorAll('[data-exploded-carousel-option]'))option.setAttribute('aria-pressed',String(Number(option.dataset.explodedCarouselOption)===target));
  // Reduced motion swaps at once.
  if(this.reduced()){this.state={...next,s:next.aim};this.apply();return;}
  if(!this.frame){this.last=undefined;this.frame=this.environment.requestAnimationFrame(time=>this.tick(time));}
 }
 tick(time){
  this.frame=0;if(this.dead)return;
  const duration=swapDuration(this.scenes[this.state.from]),step=this.last===undefined?0:(time-this.last)/duration,{s,aim}=this.state;this.last=time;
  this.state={...this.state,s:aim>s?Math.min(aim,s+step):Math.max(aim,s-step)};this.apply();
  if(this.state.s!==this.state.aim)this.frame=this.environment.requestAnimationFrame(next=>this.tick(next));
 }
 apply(){this.view.setMix(swapMix(this.state,this.scenes).map(({index,layers})=>({set:this.view.addScene(this.scenes[index]),layers})));}
 destroy(){
  this.dead=true;this.environment.cancelAnimationFrame(this.frame);
  this.pill.destroy();
  this.group.removeEventListener('click',this.onClick);this.group.removeEventListener('pointerenter',this.onReach);this.group.removeEventListener('focusin',this.onReach);
  this.view.root.removeEventListener('exploded-view-settled',this.onSettled);
 }
}
