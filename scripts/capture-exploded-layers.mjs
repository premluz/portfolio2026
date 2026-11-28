// Captures the layers of an exploded view (dist/exploded-view.js) from a running app.
// `node scripts/capture-exploded-layers.mjs <project> [--origin http://localhost:5175/]`
// Each screen is loaded once: every lifted panel is photographed on its own and hidden at once, and the first
// screen is photographed without them as the base. So at rest the layers reassemble the real interface. Because a
// panel is hidden as soon as it is photographed, list children before their parent (cards inside a pane, then the
// pane): the parent's photo then has their holes, and they lift out of it.
// Writes dist/assets/exploded/<project>/<layer>.webp and the generated dist/exploded-captures.js.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

// A panel is found by selector and, where the app gives it no stable id, by the heading its text starts with
// (prose in other panels may mention the same words). Only visible elements count (apps keep zero-size measuring
// copies). Exactly one element must match, so a renamed heading stops the capture instead of photographing the wrong panel.
// Where the app marks its card titles, `headingSelector` names them and the heading must match a title exactly.
// `route` is resolved against the origin, so it is a hash for hash-routed apps and a path for the others.
// `identity` proves the origin serves this app (a selector, or the document title); `hide` lists overlays such as
// developer widgets that must not appear in any layer, and each must match, so a stale entry is noticed.
// `device` adds browser-context options for phone captures (isMobile, hasTouch). A screen's `steps` drive a flow before
// it is captured: `press` a button by its accessible name, `type` into the first text box (or the one named `into`) and send, `choose` a visible
// option by its exact text, `wait` until a text is visible. Each waits for its target, so a scripted flow needs no delays.
// `schemes` (default light only) lists the colour schemes to capture. Each runs in a browser set to that scheme, so an app
// that follows the system scheme themes itself. A dark capture is written beside the light one as `<id>.dark.webp` and
// recorded as that layer's `darkSrc`. Both runs must find every panel at the same position and size (within a pixel), or the
// capture stops: the scene's depths and shifts are shared between themes, so a layout that differs would jump on a theme switch.
const CAPTURES={
 merlin:{
  // 1760×990 is wide enough for the portfolio's full card layout beside the open Ask pane.
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#portfolio',ready:'.astryx-card',base:'base',steps:[
    {press:'Collapse sidebar'},{press:'Ask'},{type:'hottest crypto this week',into:'Message input'},{wait:'Brightlane DAO'}
   ],lift:[
    {id:'overview',selector:'.astryx-card',heading:'Overview'},
    {id:'risk',selector:'.astryx-card',heading:'Risk'},
    {id:'value',selector:'.astryx-card',heading:'Where today’s value came from'},
    {id:'allocation',selector:'.astryx-card',heading:'Allocation'},
    {id:'zenith',selector:'[data-pane="transcript"] .astryx-card',heading:'Zenith Protocol'},
    {id:'brightlane',selector:'[data-pane="transcript"] .astryx-card',heading:'Brightlane DAO'},
    {id:'composer',selector:'[data-pane="transcript"] .astryx-chat-composer > div'},
    {id:'ask',selector:'[data-pane="transcript"]'}
   ]},
   {route:'#entity-detail/zenith-protocol',ready:'.astryx-card',lift:[
    {id:'price',selector:'.astryx-card:has(.tv-lightweight-charts)'}
   ]}
  ]
 },
 'vodafone-iot':{
  origin:'http://localhost:5176/',identity:{title:'Vodafone IoT Platform'},hide:['#root details.fixed'],headingSelector:'h2,[data-slot="card-title"]',viewport:{width:1440,height:900},scale:2,settleMs:2500,
  screens:[
   {route:'/analytics',ready:'[data-slot="card"]',base:'base',lift:[
    {id:'active',selector:'[data-slot="card"]',heading:'Active SIMs'},
    {id:'usage',selector:'[data-slot="card"]',heading:'Data usage'},
    {id:'sessions',selector:'[data-slot="card"]',heading:'Session success rate'},
    {id:'anomalies',selector:'[data-slot="card"]',heading:'SIMs with anomalies'},
    {id:'footprint',selector:'[data-slot="card"]',heading:'Global footprint'}
   ]},
   {route:'/',ready:'[data-slot="card"]',lift:[
    {id:'total-sims',selector:'[data-slot="card"]',heading:'Total SIMs'}
   ]}
  ]
 },
 bastion:{
  origin:'http://localhost:5174/',identity:{title:'Bastion'},hide:[],viewport:{width:393,height:852},scale:3,settleMs:2500,device:{isMobile:true,hasTouch:true},
  screens:[
   {route:'/',ready:'.astryx-card',base:'base',lift:[
    {id:'money',selector:'.astryx-card[data-roomy]',heading:'Money'},
    {id:'investments',selector:'.astryx-card[data-roomy]',heading:'Investments'},
    {id:'mortgage',selector:'[data-attention-item="mortgage"]'}
   ]},
   {route:'/',ready:'.astryx-card',steps:[
    {press:'Open assistant'},{type:'Send $50 to Daniel for coffee'},
    {choose:'Daniel Smith'},{press:'Continue'},{choose:'Consolidate your stable USD balances'},{press:'Continue'},
    {press:'Confirm'},{wait:'Transfer complete'}
   ],lift:[
    {id:'transfer',selector:'[data-payment-card="sent"] .astryx-card',heading:'Transfer complete'}
   ]}
  ]
 }
};
const WEBP_QUALITY=.92;
// Apps set their title from script after load, so a title identity is waited for rather than read once.
const IDENTITY_MS=10000;

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [project,...flags]=process.argv.slice(2),spec=CAPTURES[project];
if(!spec)throw new Error(`Unknown project "${project}". Known: ${Object.keys(CAPTURES).join(', ')}`);
const originFlag=flags.indexOf('--origin'),origin=originFlag<0?spec.origin:flags[originFlag+1];
if(!origin)throw new Error('--origin needs a URL');

const SAME_PX=1;
const browser=await chromium.launch();
let page,encoder;

// Chromium encodes the WebP itself, so the capture needs no image tooling beyond Playwright.
async function toWebp(png){
 const url=await encoder.evaluate(async([data,quality])=>{
  const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
  const canvas=Object.assign(document.createElement('canvas'),{width:image.naturalWidth,height:image.naturalHeight});
  canvas.getContext('2d').drawImage(image,0,0);return canvas.toDataURL('image/webp',quality);
 },[png.toString('base64'),WEBP_QUALITY]);
 if(!url.startsWith('data:image/webp;base64,'))throw new Error('This browser cannot encode WebP');
 return Buffer.from(url.slice(url.indexOf(',')+1),'base64');
}
async function runSteps(steps=[]){
 for(const step of steps){
  if(step.press)await page.getByRole('button',{name:step.press,exact:true}).filter({visible:true}).last().click();
  else if(step.type){await (step.into?page.getByRole('textbox',{name:step.into,exact:true}):page.getByRole('textbox').first()).fill(step.type);await page.keyboard.press('Enter');}
  else if(step.choose)await page.getByText(step.choose,{exact:true}).filter({visible:true}).last().click();
  else if(step.wait)await page.getByText(step.wait,{exact:true}).filter({visible:true}).first().waitFor();
  else throw new Error(`Unknown step ${JSON.stringify(step)}`);
 }
}
async function locate(item){
 const text=item.heading?.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),all=page.locator(item.selector).filter({visible:true});
 const found=!text?all:spec.headingSelector?all.filter({has:page.locator(spec.headingSelector,{hasText:new RegExp('^\\s*'+text+'\\s*$')})}):all.filter({hasText:new RegExp('^\\s*'+text)}),count=await found.count();
 if(count!==1)throw new Error(`Layer "${item.id}": ${count} elements match ${item.selector}${item.heading?` starting with "${item.heading}"`:''}; expected exactly one`);
 return found;
}
async function captureScreen(screen,out,layers,suffix){
 await page.goto(new URL(screen.route,origin).href,{waitUntil:'load'});await page.reload({waitUntil:'load'});
 const {selector,title}=spec.identity,ours=selector?await page.locator(selector).count()>0:await page.waitForFunction(t=>document.title===t,title,{timeout:IDENTITY_MS}).then(()=>true,error=>{if(error.name==='TimeoutError')return false;throw error;});
 if(!ours)throw new Error(`${origin} is not the ${project} app (no ${selector||`title "${title}"`}); pass --origin`);
 await page.locator(screen.ready).first().waitFor();await runSteps(screen.steps);await page.waitForTimeout(spec.settleMs);
 for(const hidden of spec.hide){
  const found=page.locator(hidden);if(!await found.count())throw new Error(`hide: nothing matches ${hidden} on ${screen.route}`);
  await found.evaluateAll(nodes=>{for(const node of nodes)node.style.visibility='hidden';});
 }
 for(const item of screen.lift){
  // An element screenshot scrolls a panel taller than the screen into view; measure every panel from the top.
  await page.evaluate(()=>scrollTo(0,0));
  const element=await locate(item),box=await element.boundingBox();
  if(!box)throw new Error(`Layer "${item.id}" is not visible`);
  const radius=await element.evaluate(node=>parseFloat(getComputedStyle(node).borderTopLeftRadius)||0);
  // Photograph from the middle of its scroller (apps fade content under their header and composer edges), then put
  // every scroller back, so the base shot and the next measurement see the screen as it was.
  await element.evaluate(node=>{
   const saved=[];for(let n=node.parentElement;n;n=n.parentElement)saved.push([n,n.scrollTop,n.scrollLeft]);
   node.scrollIntoView({block:'center',inline:'nearest'});globalThis.__explodedRestore=()=>{for(const [n,top,left] of saved){n.scrollTop=top;n.scrollLeft=left;}};
  });
  await fs.writeFile(path.join(out,item.id+suffix+'.webp'),await toWebp(await element.screenshot()));
  await page.evaluate(()=>globalThis.__explodedRestore());
  layers[item.id]={src:`assets/exploded/${project}/${item.id}${suffix}.webp`,x:Math.round(box.x),y:Math.round(box.y),width:Math.round(box.width),height:Math.round(box.height),radius};
  await element.evaluate(node=>{node.style.visibility='hidden';});
 }
 if(!screen.base)return;
 await page.evaluate(()=>scrollTo(0,0));
 await fs.writeFile(path.join(out,screen.base+suffix+'.webp'),await toWebp(await page.screenshot()));
 layers[screen.base]={src:`assets/exploded/${project}/${screen.base}${suffix}.webp`,x:0,y:0,...spec.viewport,radius:0};
}

const out=path.join(root,'dist/assets/exploded',project),byScheme={};
await fs.mkdir(out,{recursive:true});
try{
 for(const scheme of spec.schemes||['light']){
  const context=await browser.newContext({viewport:spec.viewport,deviceScaleFactor:spec.scale,colorScheme:scheme,...spec.device});
  page=await context.newPage();encoder=await context.newPage();byScheme[scheme]={};
  for(const screen of spec.screens)await captureScreen(screen,out,byScheme[scheme],scheme==='light'?'':'.'+scheme);
  await context.close();
 }
}finally{await browser.close();}

// The light capture is the reference. Another scheme must match its geometry layer for layer.
const layers=byScheme.light;
for(const [scheme,found] of Object.entries(byScheme)){
 if(scheme==='light')continue;
 for(const [id,layer] of Object.entries(layers)){
  const other=found[id];if(!other)throw new Error(`${scheme}: layer "${id}" was not captured`);
  const off=['x','y','width','height'].filter(key=>Math.abs(other[key]-layer[key])>SAME_PX);
  if(off.length)throw new Error(`${scheme}: layer "${id}" differs from light in ${off.map(key=>`${key} ${layer[key]} → ${other[key]}`).join(', ')}; the themes lay out differently, so one set of depths cannot serve both`);
  layer[scheme+'Src']=other.src;
 }
}

const target=path.join(root,'dist/exploded-captures.js'),PREFIX='export const explodedCaptures=';
let existing={};
try{existing=JSON.parse((await fs.readFile(target,'utf8')).split(PREFIX)[1].replace(/;\s*$/,''));}
catch(error){if(error.code!=='ENOENT')throw new Error(`Cannot read ${target}: ${error.message}`);}
const captures={...existing,[project]:{...spec.viewport,layers}};
await fs.writeFile(target,`// Generated by scripts/capture-exploded-layers.mjs. Do not edit: rerun the capture instead.\n${PREFIX}${JSON.stringify(captures,null,1)};\n`);
console.log(`${project}: ${Object.keys(layers).length} layers → ${path.relative(root,out)}`);
