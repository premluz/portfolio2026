import assert from 'node:assert/strict';
import {mountTextListHover} from '../dist/text-list-hover.js';

const loaded=[],portals=[],globalListeners=new Map();
globalThis.innerWidth=1400;globalThis.innerHeight=900;
globalThis.addEventListener=(event,handler)=>globalListeners.set(event,handler);
globalThis.removeEventListener=event=>globalListeners.delete(event);
function node(){
 const classes=new Set();
 return {style:{},children:[],classList:{add(...names){names.forEach(name=>classes.add(name));},remove(name){classes.delete(name);},contains:name=>classes.has(name),toggle(name,on){on?classes.add(name):classes.delete(name);}},
  setAttribute(){},getBoundingClientRect:()=>({}),append(child){this.children.push(child);child.parent=this;},remove(){if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this);},
  animate:()=>({cancel(){}}),cloneNode(){const clone=node();clone.src=this.src;return clone;}};
}
globalThis.document={documentElement:{dataset:{}},createElement:node,body:{append:portal=>portals.push(portal)}};
globalThis.getComputedStyle=()=>({opacity:'1'});
globalThis.Image=class{constructor(){Object.assign(this,node());this.complete=true;this.naturalWidth=1440;}set src(value){this.url=value;loaded.push(value);}get src(){return this.url;}};
const events=new Map(),anchor={getBoundingClientRect:()=>({left:600,right:850,top:300,height:30})};
const row={dataset:{projectMenuItem:'merlin'},querySelector:()=>anchor,getBoundingClientRect:()=>({top:300,height:30})};
const section={querySelectorAll:()=>[],hidden:false,contains:()=>false,addEventListener:(type,fn)=>events.set(type,fn),removeEventListener:type=>events.delete(type)};
const controller=mountTextListHover({querySelectorAll:selector=>{assert(selector.includes('.home-about-list'),'Experience sections keep the shared text-list hover controller');return [section];}},[]);
events.get('focusin')({target:{closest:()=>row}});await Promise.resolve();await Promise.resolve();
assert(loaded.some(url=>/assets\/(optimised\/)?merlin[-.]/.test(url)),'Hero text previews resolve Merlin from the published registry alone, with no list passed in');
assert.equal(portals[0].style.width,'360px');// The preview is positioned with translate (x then y) so moving between rows does not re-run layout.
assert.equal(portals[0].style.translate.split(' ')[0],'216px','The thumbnail is on the left with a 24px gap');
controller.destroy();assert.equal(events.size,0);assert.equal(globalListeners.size,0);
console.log('Text list hover passed: Experience uses the shared controller, the published registry resolves, thumbnail geometry and cleanup remain intact.');
