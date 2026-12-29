import assert from 'node:assert/strict';
import {focusedImageRect,descriptionExitTargets,mediaExitKeyframes,ProjectMediaFocus,originTransform,prototypeArea,PROTOTYPE_PHONE_WIDTH,PROTOTYPE_PHONE_HEIGHT,PROTOTYPE_PHONE_BEZEL} from '../dist/project-media-focus.js';
{const target={left:100,top:50,width:1000,height:500},button={left:500,top:700,width:200,height:40};const [x,y,s]=originTransform(button,target).match(/-?[\d.]+/g).map(Number);assert.equal(s,.2,'The focus starts one uniform scale, just covering the pressed control');assert.equal(target.left+x+target.width*s/2,600);assert.equal(target.top+y+target.height*s/2,720,'and centred on it, so it grows from the click.');}
import {contentModel} from '../dist/content/model.js';
import {catalog} from '../dist/content/catalog.js';
import {createContentStore} from '../dist/content/provider.js';
import {cardDetail} from '../dist/card-renderer.js';
for(const viewport of [{width:1800,height:1200},{width:390,height:844},{width:900,height:500}]){
 for(const [size,portrait] of [[{width:1920,height:1080},false],[{width:600,height:1280},true]]){
  const r=focusedImageRect(size,viewport,portrait);
  assert(Math.abs(r.width/r.height-size.width/size.height)<.00001,'Image proportions stay intact');
  assert(Math.abs(r.left+r.width/2-viewport.width/2)<.001);assert(Math.abs(r.top+r.height/2-viewport.height/2)<.001);
  assert(r.width<=1440);assert(r.left>=24-.001);if(portrait)assert(r.height<=viewport.height*.85+.001);
 }
}
assert.deepEqual(catalog.documents.filter(doc=>doc.prototype?.url||doc.watchPrototype?.url).map(doc=>doc.id).sort(),['bastion','galachain','merlin','porter'],'Only the supplied projects (a prototype or a watch link) expose working prototype actions');
assert.equal(catalog.documents.find(doc=>doc.id==='bastion').prototype.device,'mobile','Bastion specifies a mobile prototype shell');
for(const [size,portrait] of [[{width:1920,height:1080},false],[{width:600,height:1280},true]]){
 const pane=Object.create(ProjectMediaFocus.prototype);globalThis.innerWidth=390;globalThis.innerHeight=844;
 Object.assign(pane,{source:{naturalWidth:size.width,naturalHeight:size.height},sourceRect:{...size,left:20,top:100},portrait,image:{style:{}},settled:false});
 pane.layout();assert(Math.abs(parseFloat(pane.image.style.width)/parseFloat(pane.image.style.height)-size.width/size.height)<.00001,'Full-screen portrait and landscape pictures retain their aspect ratio');
}
{const pane=Object.create(ProjectMediaFocus.prototype);globalThis.innerWidth=1440;globalThis.innerHeight=900;
 Object.assign(pane,{prototypeUrl:'https://example.com/prototype',source:{naturalWidth:1920,naturalHeight:1080},sourceRect:{width:1920,height:1080,left:20,top:100},portrait:false,image:{style:{}},settled:false});pane.layout();
 assert.deepEqual(pane.image.style,{left:'24px',top:'24px',width:'1392px',height:'852px'},'A prototype window fills the screen but for the same margin on every side; Close floats over it');}
{assert.deepEqual(prototypeArea({width:1920,height:1080},'desktop'),{left:160,top:90,width:1600,height:900},'A desktop prototype caps at 1600×900 and centres in larger viewports');
 assert.deepEqual(prototypeArea({width:1440,height:1080},'mobile'),{left:512,top:52,width:PROTOTYPE_PHONE_WIDTH+PROTOTYPE_PHONE_BEZEL*2,height:PROTOTYPE_PHONE_HEIGHT+PROTOTYPE_PHONE_BEZEL*2},'A mobile prototype uses the iPhone 15 393×852 screen plus its 12px bezel, centred above Close');
 assert.deepEqual(prototypeArea({width:1440,height:900},'mobile'),{left:512,top:16,width:417,height:768},'Shorter laptop viewports clamp height 12px above the Close control while keeping iPhone 15 width');
 assert.deepEqual(prototypeArea({width:390,height:844},'mobile'),{left:24,top:24,width:342,height:796},'On an actual mobile viewport the mocked phone bezel steps aside');
 const pane=Object.create(ProjectMediaFocus.prototype);globalThis.innerWidth=1440;globalThis.innerHeight=1080;
 Object.assign(pane,{prototypeUrl:'https://bastion-ruddy.vercel.app/',prototypeDevice:'mobile',sourceRadius:'24px',source:{naturalWidth:1179,naturalHeight:2556},sourceRect:{width:393,height:852,left:20,top:100},portrait:false,image:{style:{borderRadius:'24px'},dataset:{}},settled:false});pane.layout();
 assert.equal(pane.image.dataset.prototypeDevice,'mobile');assert.equal(pane.image.style.borderRadius,'','Mobile frame uses the phone outer radius token instead of the card radius');
 globalThis.innerWidth=390;pane.layout();assert.equal(pane.image.dataset.prototypeDevice,'desktop');assert.equal(pane.image.style.borderRadius,'24px','Narrow viewports restore the unframed window radius');}
const targets=[120,700,350].map(top=>({getBoundingClientRect:()=>({top})}));assert.deepEqual(descriptionExitTargets({querySelectorAll:()=>targets}),[targets[1],targets[2],targets[0]],'Description exits from bottom upward');
const copy=structuredClone(catalog);copy.documents.find(d=>d.id==='playstation').prototype={url:'https://example.com/prototype',label:'View prototype'};
assert.equal(contentModel.validate(copy).length,0);const store=createContentStore(copy);assert.equal(store.getCard('playstation').prototype.url,'https://example.com/prototype');
const markup=cardDetail(store.getCard('playstation'));assert(markup.includes('<div class="detail-media-actions"><button class="detail-media-action glass-surface" type="button" data-media-focus="prototype" data-section-cta>View prototype</button>'),'The prototype opens from a button under the picture, marked as the page\'s primary action');assert(markup.includes('aria-label="View full screen"'));assert(markup.includes('data-media-focus="fullscreen"'));assert(markup.includes('<div class="detail-media-column"><div class="visual">')&&markup.includes('</div><div class="description">'),'The image and its controls share one layout column.');
const projectMediaCss=await (await import('node:fs/promises')).readFile(new URL('../dist/project-media-focus.css',import.meta.url),'utf8');const mediaTokens=await (await import('node:fs/promises')).readFile(new URL('../dist/tokens.css',import.meta.url),'utf8');assert(/--detail-media-row-gap:\s*24px/.test(mediaTokens)&&projectMediaCss.includes('gap:var(--detail-media-row-gap)')&&projectMediaCss.includes('.detail[data-card-orientation="landscape"] .detail-media-column{display:grid;grid-template-columns:minmax(0,1fr);grid-auto-rows:max-content;align-content:start;align-self:start;height:max-content;row-gap:var(--detail-media-row-gap)}'),'Landscape media controls stay in the content-sized column, 24px below the image; portrait keeps the shared 24px flex gap.');
{const controlStyle=await (await import('node:fs/promises')).readFile(new URL('../dist/control-style.js',import.meta.url),'utf8');assert(projectMediaCss.includes('.project-media-focus-close.is-floating{')&&/\{group:'projects',role:'surface',selector:'[^']*\.project-media-focus-close'\}/.test(controlStyle),'Full-screen close takes its fill and line from the project controls\' style (Ghost, Outline or Glass), like the other project buttons.');}
assert(projectMediaCss.includes('--media-close-position:translate(-50%,-50%)')&&projectMediaCss.includes('--media-close-position:translateX(-50%)'),'Dock and floating close controls retain their centered placement while scaling.');
assert(projectMediaCss.includes(':is(#dock .project-media-focus-close,.project-media-focus-close.is-floating):hover:not(:active){transform:var(--media-close-position) scale(var(--card-hover-scale))')&&projectMediaCss.includes(':is(#dock .project-media-focus-close,.project-media-focus-close.is-floating):active{transform:var(--media-close-position) scale(var(--glass-button-press-scale))'),'Close uses the shared hover and press scales.');
const actionFrames=mediaExitKeyframes({matches:selector=>selector==='.detail-media-actions'},'.8');assert.deepEqual(actionFrames,[{opacity:'.8',transform:'translateY(0px)'},{opacity:0,transform:'translateY(18px)'}],'Media actions fade and slide down on fullscreen entry, then reverse on close.');
copy.documents.find(d=>d.id==='playstation').prototype.url='javascript:alert(1)';assert(contentModel.validate(copy).some(issue=>issue.includes('prototype')));
{const badDevice=structuredClone(catalog);badDevice.documents.find(d=>d.id==='playstation').prototype={url:'https://example.com/prototype',label:'View prototype',device:'tablet'};assert(contentModel.validate(badDevice).some(issue=>issue.includes('device')),'Only desktop and mobile prototype devices are valid');}
assert.match(mediaTokens,new RegExp(`--prototype-phone-bezel:\\s*${PROTOTYPE_PHONE_BEZEL}px\\b`),'The phone bezel CSS token matches its JavaScript twin');
// Escape reverses existing animations, without rebuilding them or losing their phase.
// close() detaches its window-level blur and focus-trap listeners; outside a browser there is no window to detach from.
globalThis.removeEventListener??=()=>{};
const openClasses=new Set(['media-focus-open']);globalThis.document??={documentElement:{classList:{remove:name=>openClasses.delete(name)}}};
let reverseCount=0,awaitCount=0,destroyed=0;const dockModes=[];
const leaving=[];const controller=Object.create(ProjectMediaFocus.prototype);Object.assign(controller,{closeButton:{classList:{add:name=>leaving.push(name)}},active:true,target:true,settled:false,dock:()=>({setMediaFocus:active=>dockModes.push(active)}),duration:()=>400,frame:{remove(){}},reduced:()=>false,animations:[{currentTime:137,reverse(){reverseCount++;}}],awaitEnd(){awaitCount++;},destroy(){destroyed++;}});
controller.close();assert.equal(reverseCount,1);assert.equal(controller.animations[0].currentTime,137);assert.equal(awaitCount,1);controller.close();assert.equal(reverseCount,1);
controller.target=true;controller.reduced=()=>true;controller.close();assert.equal(destroyed,1,'Reduced motion exits immediately');
assert.deepEqual(dockModes,[false,false],'Both animated and reduced-motion exits restore the composer');
assert(!openClasses.has('media-focus-open')&&leaving.includes('is-leaving'),'Closing clears the page\'s open state and starts the close button\'s exit');
{const classes=new Set(),pane=Object.create(ProjectMediaFocus.prototype);Object.assign(pane,{layer:{classList:{add:name=>classes.add(name)}},wash:{remove(){}},frame:{addEventListener(){}},reduced:()=>false,settled:true,frameLoaded:false,frameShown:false});
 pane.revealPrototype();assert(!classes.size,'The prototype stays hidden behind the skeleton until it has loaded');
 pane.frameLoaded=true;pane.settled=false;pane.revealPrototype();assert(!classes.size,'A loaded prototype still waits for its window to land');
 pane.settled=true;pane.revealPrototype();assert(classes.has('is-prototype-ready')&&pane.frameShown,'Loaded and landed, the prototype fades in');}
console.log('Project media focus passed: proportional viewport limits, bottom-up description, prototype metadata/URL safety, shared controls and Escape reversal.');

const layoutCss=await (await import('node:fs/promises')).readFile(new URL('../dist/style.css',import.meta.url),'utf8');
assert(layoutCss.includes('.detail.heading-beside-image[data-card-orientation="portrait"]>.detail-layout>.detail-media-column>.visual{height:max('),'Viewport-height image holders are restricted to portraits');
assert(!layoutCss.includes('.detail.heading-beside-image>.detail-layout>.detail-media-column>.visual{height:max('),'Landscape images cannot inherit the portrait letterbox that pushes media buttons away');

// The prototype keeps the device's colour scheme unless the setting hands it the site theme.
assert(projectMediaCss.includes('.project-media-focus-prototype{color-scheme:light dark}'));
assert(projectMediaCss.includes(':root[data-prototype-follows-theme="on"] .project-media-focus-prototype{color-scheme:inherit}'));
