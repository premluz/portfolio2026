// Ported from PremLab's BeforeAfter (studio-ui/packages/premlab/src/components/before-after).
// Pure position math, markup builder, and pointer/keyboard/hint driver. One CSS variable
// (--before-after-position) drives the clipping box, counter-slide, and handle so drags stay composited.
import {escapeText} from './content/html.js';
import {imageMarkup} from './media-loading.js';

export const POSITION_VAR='--before-after-position';
export const RATIO_VAR='--before-after-ratio';
const PERCENT=100;
const PRECISION=100;
const DEFAULT_RATIO=1.6;
const DEFAULT_START=50;
const DEFAULT_STEP=2;
const DEFAULT_LABEL='Before and after comparison';
const DEFAULT_BEFORE_LABEL='Before';
const DEFAULT_AFTER_LABEL='After';

export const HINT=Object.freeze({periods:2,periodMs:1600,amplitude:6});

export const clampPercent=value=>Math.min(PERCENT,Math.max(0,value));
export const roundPercent=value=>Math.round(value*PRECISION)/PRECISION;

/** Where a pointer sits in the frame; the frame's box is read once per gesture, never per move. */
export function percentAt(clientX,left,width){
 return width>0?clampPercent((clientX-left)/width*PERCENT):PERCENT/2;
}

/** The hint's offset from the start at elapsedMs, or null once it has finished. */
export function hintOffset(elapsedMs){
 if(elapsedMs>=HINT.periods*HINT.periodMs)return null;
 return Math.sin(elapsedMs/HINT.periodMs*2*Math.PI)*HINT.amplitude;
}

/** What a screen reader hears: how much of each side shows. */
export function valueText(position,labels){
 const before=Math.round(position);
 return `${labels.before} ${before}%, ${labels.after} ${PERCENT-before}%`;
}

function clampNumber(value,min,max,fallback){
 const num=Number(value);
 return Number.isFinite(num)?Math.min(max,Math.max(min,num)):fallback;
}

export function beforeAfterMarkup(b,{beforeAsset,afterAsset}){
 const ratio=clampNumber(b.ratio,0.5,2.5,beforeAsset?.width&&beforeAsset?.height?Math.round(beforeAsset.width/beforeAsset.height*10000)/10000:DEFAULT_RATIO);
 const start=clampNumber(b.start,0,100,DEFAULT_START);
 const step=clampNumber(b.step,1,10,DEFAULT_STEP);
 const follow=b.follow===true;
 const hint=b.hint!==false;
 const labels=b.labels!==false;
 const beforeLabel=b.beforeLabel||DEFAULT_BEFORE_LABEL;
 const afterLabel=b.afterLabel||DEFAULT_AFTER_LABEL;
 const ariaLabel=b.title||b.caption||DEFAULT_LABEL;
 const beforeImg=imageMarkup(beforeAsset.url,b.beforeAlt??beforeAsset.alt??beforeLabel);
 const afterImg=imageMarkup(afterAsset.url,b.afterAlt??afterAsset.alt??afterLabel);
 return `<div class="before-after" data-before-after data-ratio="${ratio}" data-start="${start}" data-follow="${follow}" data-hint="${hint}" data-before-label="${escapeText(beforeLabel)}" data-after-label="${escapeText(afterLabel)}">`+
  `<div class="before-after-layer">${beforeImg}</div>`+
  `<div class="before-after-layer before-after-clip"><div class="before-after-layer before-after-counter">${afterImg}</div></div>`+
  `<div class="before-after-handle" aria-hidden="true"><span class="before-after-line"></span><span class="before-after-knob">↔</span></div>`+
  (labels?`<span class="before-after-label before-after-label-before" aria-hidden="true">${escapeText(beforeLabel)}</span><span class="before-after-label before-after-label-after" aria-hidden="true">${escapeText(afterLabel)}</span>`:'')+
  `<input class="before-after-range" type="range" min="0" max="100" step="${step}" value="${start}" aria-label="${escapeText(ariaLabel)}">`+
 `</div>`;
}

function createWriter(frame,range,labels,env){
 let pending=null,request=0;
 const write=position=>{
  frame.style.setProperty(POSITION_VAR,String(roundPercent(position)));
  range.value=String(Math.round(position));
  range.setAttribute('aria-valuetext',valueText(position,labels));
 };
 const flush=()=>{request=0;if(pending!==null)write(pending);pending=null;};
 return {
  schedule:position=>{pending=position;if(request===0)request=env.requestAnimationFrame(flush);},
  write,
  stop:()=>{if(request)env.cancelAnimationFrame(request);request=0;}
 };
}

function startHint(frame,writer,start,isTouched,env){
 if(!env.IntersectionObserver)return ()=>{};
 let request=0;
 const run=began=>now=>{
  const offset=hintOffset(now-began);
  if(isTouched())return;
  writer.write(offset===null?start:start+offset);
  if(offset!==null)request=env.requestAnimationFrame(run(began));
 };
 const observer=new env.IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.isIntersecting))return;
  observer.disconnect();
  request=env.requestAnimationFrame(now=>run(now)(now));
 });
 observer.observe(frame);
 return ()=>{observer.disconnect();if(request)env.cancelAnimationFrame(request);};
}

function attachPointer(frame,writer,follow,touch){
 let box=null,dragging=false;
 const at=event=>percentAt(event.clientX,box?.left??0,box?.width??0);
 const removers=[];
 const on=(type,listener)=>{frame.addEventListener(type,listener);removers.push(()=>frame.removeEventListener(type,listener));};
 on('pointerenter',()=>{box=frame.getBoundingClientRect();});
 on('pointerdown',event=>{
  if(event.pointerType==='mouse'&&event.button!==0)return;
  touch();
  box=frame.getBoundingClientRect();
  dragging=true;
  try{frame.setPointerCapture(event.pointerId);}catch{}
  // A touch may still become a vertical scroll (touch-action: pan-y), so it moves on its first drag, not on contact.
  if(event.pointerType!=='touch')writer.schedule(at(event));
 });
 on('pointermove',event=>{
  if(dragging||(follow&&event.pointerType==='mouse')){touch();writer.schedule(at(event));}
 });
 on('pointerup',()=>{dragging=false;});
 on('pointercancel',()=>{dragging=false;});
 on('dragstart',event=>event.preventDefault());
 return ()=>removers.forEach(remove=>remove());
}

/** Wires one frame: pointer, keyboard (the native range input) and the optional hint. Returns cleanup. */
export function attachBeforeAfter(frame,{reduced=false,environment=globalThis}={}){
 const range=frame.querySelector('.before-after-range');
 if(!range)return ()=>{};
 const ratio=clampNumber(frame.dataset.ratio,0.5,2.5,DEFAULT_RATIO);
 const start=clampNumber(frame.dataset.start,0,100,DEFAULT_START);
 const follow=frame.dataset.follow==='true';
 const hint=frame.dataset.hint!=='false';
 const labels={before:frame.dataset.beforeLabel||DEFAULT_BEFORE_LABEL,after:frame.dataset.afterLabel||DEFAULT_AFTER_LABEL};
 frame.style.setProperty(RATIO_VAR,String(ratio));
 const writer=createWriter(frame,range,labels,environment);
 let touched=false;
 const touch=()=>{touched=true;};
 const onInput=()=>{touch();writer.write(Number(range.value));};
 writer.write(start);
 range.addEventListener('input',onInput);
 const detachPointer=attachPointer(frame,writer,follow,touch);
 const stopHint=hint&&!reduced?startHint(frame,writer,start,()=>touched,environment):()=>{};
 return ()=>{
  range.removeEventListener('input',onInput);
  detachPointer();
  stopHint();
  writer.stop();
 };
}

export function mountBeforeAfter(root,{reduced=false,environment=globalThis}={}){
 const cleanups=[];
 for(const frame of root?.querySelectorAll?.('[data-before-after]')||[])cleanups.push(attachBeforeAfter(frame,{reduced,environment}));
 return ()=>{for(const dispose of cleanups)dispose();};
}
