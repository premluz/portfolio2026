import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mountFocusReturn} from '../dist/focus-return.js';

const listeners=target=>{const map=new Map();return {map,addEventListener:(type,fn)=>map.set(type,fn),removeEventListener:(type,fn)=>{if(map.get(type)===fn)map.delete(type);}};};
const card=(id,{inert=false,link=false,rendered=true}={})=>({checkVisibility:()=>rendered,dataset:link?{contentCard:id}:{card:id},focused:0,focus(options){assert.deepEqual(options,{preventScroll:true});this.focused++;},closest(selector){return selector==='[inert]'?(inert?{}:null):this;}});
const body={};
const setup=cards=>{const doc={...listeners(),body,activeElement:body,querySelectorAll:()=>cards},win={...listeners(),location:{hash:''}};return {doc,win,mounted:mountFocusReturn({doc,win}),key:(key,target)=>doc.map.get('keydown')({key,target}),settle:hash=>{win.location.hash=hash;win.map.get('portfolio-route-settled')();}};};

{const stale=card('bastion',{inert:true}),unrendered=card('bastion',{link:true,rendered:false}),live=card('bastion'),other=card('tracr');const page=setup([stale,unrendered,other,live]);
 page.key('Enter',live);page.settle('#bastion');assert.equal(live.focused,0,'Nothing moves while the project is open');
 page.settle('#work');assert.equal(live.focused,1,'The opened card takes focus on the way back');assert.equal(stale.focused+unrendered.focused+other.focused,0,'Inert copies, unrendered copies and other cards are skipped');
 page.settle('#work');assert.equal(live.focused,1,'It happens once per open');}
{const live=card('bastion');const page=setup([live]);
 page.settle('#bastion');page.settle('#work');assert.equal(live.focused,0,'A pointer open does not move focus');
 page.key('Tab',live);page.settle('#work');assert.equal(live.focused,0,'Other keys are ignored');
 page.key(' ',live);page.doc.activeElement={};page.settle('#work');assert.equal(live.focused,0,'Focus the visitor already placed is kept');}
{const link=card('note',{link:true});const page=setup([link]);page.key('Enter',link);page.settle('#note');page.settle('#about');assert.equal(link.focused,1,'Link cards return focus too');
 page.mounted.destroy();assert.equal(page.doc.map.size+page.win.map.size,0,'Listeners are removed');}
const app=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
assert(app.includes("import {mountFocusReturn} from './focus-return.js';")&&app.includes('mountFocusReturn();'),'The app mounts it');
const logos=await readFile(new URL('../dist/hero-logos.css',import.meta.url),'utf8');
assert(logos.includes('.retained-home .hero-logos-track{animation-play-state:paused}'),'The logo strip rests under a project page');
const hover=await readFile(new URL('../dist/surface-hover.css',import.meta.url),'utf8');
assert(hover.includes('translate:var(--ambient-left,0px) var(--ambient-top,0px)')&&!/\n (left|top):calc\(var\(--ambient-(left|top)/.test(hover),'The glow moves by translate, not left/top');
console.log('Focus return passed: keyboard opens restore the card, pointer opens do not, inert copies skipped, cleanup; logo strip pause and glow translate wired.');
