import assert from 'node:assert/strict';
import {catalog} from '../dist/content/catalog.js';
import {createContentStore} from '../dist/content/provider.js';
import {contentModel} from '../dist/content/model.js';
import {pageBlocksMarkup} from '../dist/page-blocks.js';
import {cardDetail} from '../dist/card-renderer.js';
import {attachBeforeAfter,clampPercent,hintOffset,percentAt,roundPercent,valueText,POSITION_VAR,RATIO_VAR,HINT} from '../dist/before-after.js';

// Pure position math matches PremLab's BeforeAfter contract.
assert.equal(clampPercent(-10),0);
assert.equal(clampPercent(120),100);
assert.equal(roundPercent(33.336),33.34);
assert.equal(percentAt(150,100,200),25);
assert.equal(percentAt(50,100,200),0);
assert.equal(percentAt(500,100,200),100);
assert.equal(percentAt(50,100,0),50);
assert.equal(hintOffset(0),0);
assert.equal(Math.round(hintOffset(HINT.periodMs/4)*100)/100,HINT.amplitude);
assert.equal(hintOffset(HINT.periods*HINT.periodMs),null);
assert.equal(valueText(62.4,{before:'Before',after:'After'}),'Before 62%, After 38%');

// Catalog schema validates before-after blocks and rejects missing or non-image media.
const store=createContentStore(catalog);
for(const id of ['gala-defi','tracr','vodafone-iot']){
 const card=store.getCard(id);
 assert.equal(card.bodyBlocks[0]?.type,'before-after',`${id} leads its body blocks (right after Challenge) with before-after`);
 const html=cardDetail(card);
 const challengeAt=html.indexOf('<h2>Challenge</h2>');
 const compareAt=html.indexOf('data-block-type="before-after"');
 assert(challengeAt!==-1&&compareAt>challengeAt,`${id} renders before-after after Challenge`);
 assert(html.includes('data-before-after')&&html.includes('class="before-after-range"'),`${id} includes the interactive comparison slider`);
}
const defiHtml=cardDetail(store.getCard('gala-defi'));
assert(defiHtml.includes('<h2>Before &amp; after</h2>')&&defiHtml.includes('Eric Schiermeyer'),'Gala DeFi renders its Before & after heading and A-team copy');

const bad=structuredClone(catalog);
bad.documents.find(d=>d.id==='tracr').blocks.push({id:'bad-ba',type:'before-after',beforeMediaId:'tracr-walkthrough',afterMediaId:'tracr-after'});
assert.throws(()=>contentModel.assert(bad),/requires image/i,'before-after rejects video assets');

// Page-blocks markup respects custom labels and escapes HTML.
const custom=pageBlocksMarkup([{id:'c',type:'before-after',title:'Compare <UI>',beforeMediaId:'tracr-before',afterMediaId:'tracr-after',beforeLabel:'Old',afterLabel:'New',start:35,labels:true}],{store});
assert(custom.includes('<h2>Compare &lt;UI&gt;</h2>')&&custom.includes('data-start="35"')&&custom.includes('>Old<')&&custom.includes('>New<'));

// Driver wires pointer, keyboard range input, and cleans up listeners.
function fakeFrame(dataset={}){
 const props=new Map(),listeners=new Map(),rangeListeners=new Map(),attrs=new Map();
 const range={
  value:'50',
  setAttribute:(k,v)=>attrs.set(k,v),
  getAttribute:k=>attrs.get(k),
  addEventListener:(t,fn)=>rangeListeners.set(t,[...(rangeListeners.get(t)||[]),fn]),
  removeEventListener:(t,fn)=>rangeListeners.set(t,(rangeListeners.get(t)||[]).filter(f=>f!==fn)),
  emit:t=>(rangeListeners.get(t)||[]).forEach(fn=>fn({type:t}))
 };
 const frame={
  dataset:{ratio:'1.6',start:'50',follow:'false',hint:'false',beforeLabel:'Before',afterLabel:'After',...dataset},
  style:{setProperty:(k,v)=>props.set(k,v)},
  querySelector:sel=>sel==='.before-after-range'?range:null,
  getBoundingClientRect:()=>({left:100,width:200}),
  setPointerCapture:()=>{},
  addEventListener:(t,fn)=>listeners.set(t,[...(listeners.get(t)||[]),fn]),
  removeEventListener:(t,fn)=>listeners.set(t,(listeners.get(t)||[]).filter(f=>f!==fn)),
  emit:(t,ev={})=>(listeners.get(t)||[]).forEach(fn=>fn(ev))
 };
 return {frame,range,props,attrs,listeners,rangeListeners};
}

let scheduled=null;
const env={requestAnimationFrame:fn=>{scheduled=fn;return 1;},cancelAnimationFrame:()=>{scheduled=null;}};
const {frame,range,props,attrs,listeners,rangeListeners}=fakeFrame({start:'40',ratio:'1.3333'});
const dispose=attachBeforeAfter(frame,{reduced:true,environment:env});
assert.equal(props.get(RATIO_VAR),'1.3333');
assert.equal(props.get(POSITION_VAR),'40');
assert.equal(attrs.get('aria-valuetext'),'Before 40%, After 60%');

frame.emit('pointerdown',{pointerType:'mouse',button:0,pointerId:1,clientX:250});
assert.equal(typeof scheduled,'function');
scheduled(16);
assert.equal(props.get(POSITION_VAR),'75');
assert.equal(range.value,'75');

range.value='20';
range.emit('input');
assert.equal(props.get(POSITION_VAR),'20');
assert.equal(attrs.get('aria-valuetext'),'Before 20%, After 80%');

dispose();
assert.equal(rangeListeners.get('input').length,0,'cleanup removes input listener');
assert.equal([...listeners.values()].flat().length,0,'cleanup removes all pointer listeners');
