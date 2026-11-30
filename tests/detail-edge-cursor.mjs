import assert from 'node:assert/strict';
import {detailEdgeZone,DetailEdgeCursor} from '../dist/detail-edge-cursor.js';

const view={width:1000,height:800};
assert.equal(detailEdgeZone({x:50,y:500},view),'previous','The left band turns to the previous project');
assert.equal(detailEdgeZone({x:950,y:500},view),'next','The right band turns to the next project');
assert.equal(detailEdgeZone({x:950,y:100},view),'next','No top Back band: the right band runs to the top of the screen');
assert.equal(detailEdgeZone({x:500,y:150},view),null,'The top centre keeps the normal cursor');
assert.equal(detailEdgeZone({x:50,y:150},view),'previous','The left band runs to the top of the screen');
assert.equal(detailEdgeZone({x:500,y:0},view),null,'Not even the very top edge goes back');
assert.equal(detailEdgeZone({x:500,y:400},view),null,'The reading area keeps the normal cursor');

// A minimal DOM: one root that records listeners, a follower node, and targets that may sit inside a control.
const listeners={},classes=new Set(),cursorNode={id:'',className:'',textContent:'',style:{},isConnected:true,setAttribute(){},classList:{add:(...c)=>c.forEach(n=>classes.add(n)),remove:(...c)=>c.forEach(n=>classes.delete(n)),contains:c=>classes.has(c),toggle:(c,on)=>on?classes.add(c):classes.delete(c)}};
const doc={createElement:()=>cursorNode,body:{append(){}},elementFromPoint:()=>({closest:()=>null})};
const winListeners={},frames=[];
const win={innerWidth:1000,innerHeight:800,matchMedia:()=>({matches:true}),requestAnimationFrame:fn=>frames.push(fn),cancelAnimationFrame(){},getSelection:()=>'',addEventListener:(type,fn)=>{winListeners[type]=fn;},removeEventListener:type=>{delete winListeners[type];}};
const flushFrames=()=>{while(frames.length)frames.shift()();};
const root={dataset:{},addEventListener:(type,fn)=>{listeners[type]=fn;},removeEventListener:type=>{delete listeners[type];}};
let active=true;const sent=[];
const edge=new DetailEdgeCursor(root,{active:()=>active,dispatch:id=>{sent.push(id);return Promise.resolve();},doc,win});
const plain={closest:()=>null},control={closest:()=>({})};
const event=(x,y,target=plain)=>({clientX:x,clientY:y,target,pointerType:'mouse',button:0,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}});

listeners.pointermove(event(950,400));
assert.equal(cursorNode.textContent,'Next');assert(classes.has('is-visible'));assert.equal(root.dataset.detailEdge,'next');
listeners.pointermove(event(100,100));
assert.equal(cursorNode.textContent,'Previous','The one cursor relabels as it crosses zones');
listeners.pointermove(event(500,400));
assert(!classes.has('is-visible'),'Leaving the zones hides the cursor');assert.equal(root.dataset.detailEdge,undefined);

listeners.click(event(30,500));listeners.click(event(980,500));listeners.click(event(100,100));
assert.deepEqual(sent,['project.previous','project.next','project.previous'],'Clicks dispatch the existing navigation commands; the top-left corner is Previous, not Back');
listeners.click(event(30,500,control));
assert.equal(sent.length,3,'A link or button in an edge keeps its own click');
win.getSelection=()=>'selected words';listeners.click(event(30,500));win.getSelection=()=>'';
assert.equal(sent.length,3,'Finishing a text selection does not turn the page');
active=false;listeners.pointermove(event(950,400));listeners.click(event(950,400));
assert(!classes.has('is-visible'));assert.equal(sent.length,3,'Off a project page, or with the setting off, nothing happens');
active=true;
// Press in on the edge, spring back on release, even when the release happens elsewhere.
listeners.pointermove(event(950,500));listeners.pointerdown(event(950,500));
assert(classes.has('is-pressed'),'Pressing an edge presses the circle in');
winListeners.pointerup();assert(!classes.has('is-pressed'),'Releasing anywhere springs it back');
// After a page turn the pointer rests in the edge: the circle comes back once the new page is ready, with no pointer move.
listeners.click(event(950,500));active=false;listeners.pointermove(event(950,500));
assert(!classes.has('is-visible'),'During the transition the circle steps aside');
await Promise.resolve();await Promise.resolve();
active=true;flushFrames();
assert(classes.has('is-visible'),'Once the new project is in, the resting pointer shows the edge cursor again');assert.equal(cursorNode.textContent,'Next');
edge.destroy();assert.equal(listeners.click,undefined);
console.log('Detail edge cursor passed: side bands turn projects, no top Back band, controls and selections keep their clicks.');
