import assert from 'node:assert/strict';
import {lockedProjectLink,heroReadLink,PROJECT_LINK_SELECTOR,HERO_READ_LINK_SELECTOR,ProjectClickThrough,NDA_CURSOR_LABEL,LOCK_ICON,READ_MORE_CURSOR_LABEL} from '../dist/project-click-through.js';
import {heroProjectsMarkup} from '../dist/hero-projects.js';

// A minimal element: closest() answers for the one selector the module uses.
const link=(attrs,matches=true)=>({dataset:{...attrs.dataset},getAttribute:name=>attrs[name]??null,closest:selector=>selector===PROJECT_LINK_SELECTOR&&matches?link.self:null});
const card=link({dataset:{contentCard:'merlin'},href:'#merlin'});link.self=card;
const locked=id=>id==='merlin';
assert.equal(lockedProjectLink(card,locked),card,'A locked project card is caught');
assert.equal(lockedProjectLink(card,()=>false),null,'An open project card is left alone');
const read=link({dataset:{},href:'#merlin'});link.self=read;
assert.equal(lockedProjectLink(read,locked),read,'A hash link (Read more, exploded copy) is caught by its route');
assert.equal(lockedProjectLink({closest:()=>null},locked),null,'Anything else is left alone');
assert.equal(lockedProjectLink(null,locked),null);
for(const part of ['[data-content-card]','.exploded-view-copy','.exploded-view-scene','.hero-project-read'])assert(PROJECT_LINK_SELECTOR.includes(part),`${part} is covered`);
assert(PROJECT_LINK_SELECTOR.startsWith('.homepage-layout'),'Only Home surfaces are stopped');

// Click: stopped before route handlers, in the capture phase; cursor reads NDA under the lock.
{
 const listeners={},root={addEventListener:(type,fn,capture)=>{listeners[type]={fn,capture};},removeEventListener:()=>{}};
 const doc={createElement:()=>({classList:{add(){},remove(){},toggle(){}},style:{},setAttribute(){},isConnected:true}),body:{append(){}}};
 const win={matchMedia:()=>({matches:true}),requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
 const guard=new ProjectClickThrough(root,{isLocked:locked,doc,win});
 assert.equal(listeners.click.capture,true,'Click is heard in the capture phase');
 link.self=card;let prevented=0,stopped=0;
 listeners.click.fn({target:card,preventDefault:()=>prevented++,stopPropagation:()=>stopped++});
 assert.equal(prevented+stopped,2,'A locked click is cancelled and stopped');
 listeners.pointermove.fn({pointerType:'mouse',target:card,clientX:1,clientY:2});
 const html=guard.follower.cursor.innerHTML;
 assert(html.includes(LOCK_ICON)&&html.includes(`<span>${NDA_CURSOR_LABEL}</span>`)&&html.indexOf(LOCK_ICON)<html.indexOf(NDA_CURSOR_LABEL),'The cursor shows the lock above NDA');
 assert.equal(card.dataset.clickThrough,'off','The hovered card hides the pointer');
 listeners.pointerleave.fn();assert(!('clickThrough' in card.dataset),'Leaving restores it');
}

// Hero project Read more cursor: unlocked exploded hero links show "Read more" (no icon) when enabled, and still allow clicks.
{
 const listeners={},root={addEventListener:(type,fn,capture)=>{listeners[type]={fn,capture};},removeEventListener:()=>{}};
 const doc={createElement:()=>({classList:{add(){},remove(){},toggle(){}},style:{},setAttribute(){},isConnected:true,textContent:''}),body:{append(){}}};
 const win={matchMedia:()=>({matches:true}),requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
 const heroLink={dataset:{},getAttribute:name=>name==='href'?'#tracr':null,closest:selector=>selector===HERO_READ_LINK_SELECTOR?heroLink:null};
 const guard=new ProjectClickThrough(root,{isLocked:locked,readCursor:()=>true,doc,win});
 assert.equal(heroReadLink(heroLink,locked),heroLink,'Unlocked exploded hero link is caught');
 assert.equal(heroReadLink(heroLink,()=>true),null,'Locked exploded hero link stays on NDA cursor');
 listeners.pointermove.fn({pointerType:'mouse',target:heroLink,clientX:10,clientY:20});
 assert.equal(guard.follower.cursor.textContent,READ_MORE_CURSOR_LABEL,'The cursor shows Read more without an icon');
 assert.equal(heroLink.dataset.heroReadCursor,'on','The hovered hero link hides the native pointer');
 let prevented=0;
 listeners.click.fn({target:heroLink,preventDefault:()=>prevented++,stopPropagation:()=>prevented++});
 assert.equal(prevented,0,'Unlocked hero link click is not blocked');
 assert(!('heroReadCursor' in heroLink.dataset),'Clicking clears the cursor state before navigation');
}

// The exploded hero brief drops Read more for a locked project.
{
 const store={get:id=>({id,client:'C',title:'T'})},scene={id:'s',documentId:'merlin',mirrored:false,layers:[]};
 let markup='';try{markup=heroProjectsMarkup([{scene}],store,{clickThrough:id=>!locked(id)});}catch(error){throw new Error('heroProjectsMarkup failed on a minimal scene',{cause:error});}
 assert(!markup.includes('hero-project-read'),'Locked hero project has no Read more');
}
console.log('Project click-through passed: locked links caught, click stopped in capture, NDA lock cursor, Read more dropped.');

// The cursor node is shared: a surface showing its own label after another surface used the node must rewrite it.
{
 const {FollowCursor}=await import('../dist/drag-cursor.js');
 const node={classList:{add(){},remove(){},toggle(){}},style:{},setAttribute(){},isConnected:true,textContent:'',innerHTML:''};
 const doc={createElement:()=>node,body:{append(){}}},win={matchMedia:()=>({matches:true}),requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
 const drag=new FollowCursor({doc,win}),nda=new FollowCursor({doc,win});
 assert.equal(drag.cursor,nda.cursor,'Both surfaces draw on one node');
 drag.show(0,0,'Drag');assert.equal(drag.cursor.textContent,'Drag');drag.hide();
 nda.show(0,0,NDA_CURSOR_LABEL,{icon:LOCK_ICON});assert(nda.cursor.innerHTML.includes(NDA_CURSOR_LABEL));nda.hide();
 drag.cursor.textContent='';drag.show(0,0,'Drag');
 assert.equal(drag.cursor.textContent,'Drag','Drag is written again after another surface used the shared cursor');
}
