import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {syncHoverCaptions} from '../dist/hover-caption.js';

class Node{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.className='';this.textContent='';this.listeners={};this.vars={};this.style={setProperty:(k,v)=>{this.vars[k]=v;}};}
 addEventListener(type,fn,{signal}={}){this.listeners[type]=fn;signal?.addEventListener('abort',()=>delete this.listeners[type]);}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 remove(){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}
 setAttribute(k,v){this.attrs[k]=v;}
 getAttribute(k){return this.attrs[k]??null;}
 querySelector(selector){
  if(selector===':scope > .visual')return this.children.find(n=>n.className==='visual')??null;
  if(selector===':scope > .hover-caption')return this.children.find(n=>n.className==='hover-caption')??null;
  if(selector===':scope > img')return this.children.find(n=>n.tag==='img')??null;
  if(selector==='.hover-caption-image')return this.children.find(n=>n.className==='hover-caption-image')??null;
  return this.lookup?.[selector]??null;
 }
}
globalThis.document={createElement:tag=>new Node(tag)};
globalThis.getComputedStyle=()=>({objectFit:'cover',objectPosition:'50% 20%'});
const visual=new Node('div');visual.className='visual';
const image=new Node('img');image.currentSrc='';visual.append(image);
const title=new Node('span');title.dataset.title='Made Web3 wiring invisible';title.textContent='Gala. Made Web3 wiring invisible';
const summary=new Node('p');summary.dataset.summary='End-to-end 0 → 1';
const card=new Node('a');card.append(visual);card.dataset.contentCard='gala';
card.lookup={'.card-copy .card-title-text':title,'.card-copy .project-summary':summary};

syncHoverCaptions([card],true);syncHoverCaptions([card],true);
assert.equal(visual.children.length,2,'Re-syncing replaces the caption instead of stacking a second one');
const caption=visual.children[1],copy=caption.children[0];
assert.equal(copy.src,undefined,'A card image that has not loaded yet gives the copy nothing to blur');
image.currentSrc='hero-960.webp';image.listeners.load();
assert.equal(copy.src,'hero-960.webp','The blurred copy follows the lazily loaded card image');
assert.deepEqual(copy.vars,{'--hover-caption-fit':'cover','--hover-caption-position':'50% 20%'},'The copy sits in the frame exactly as the image does');
assert.equal(caption.attrs['aria-hidden'],'true','The caption repeats the card copy, so it is hidden from assistive tech');
const text=caption.children[2].children.map(n=>[n.className,n.textContent]);
assert.deepEqual(text,[['hover-caption-title','Made Web3 wiring invisible'],['hover-caption-summary','End-to-end 0 → 1']]);
syncHoverCaptions([card],false);
assert.equal(visual.children.length,1,'Switching to another hover recipe removes the caption');
assert.equal(image.listeners.load,undefined,'Removing the caption stops following the image');
card.lookup={};
assert.throws(()=>syncHoverCaptions([card],true),/gala/,'A card without copy fails loudly with its id');

const css=readFileSync(new URL('../dist/surface-hover.css',import.meta.url),'utf8');
assert(css.includes('[data-hover-effect~="caption"]')&&css.includes('filter:blur(var(--hover-caption-blur))')&&!css.slice(css.indexOf('"caption":')).includes('backdrop-filter'));
console.log('Hover caption passed: single caption per card, card-sourced text, image-following blur copy, removal and loud failure.');
