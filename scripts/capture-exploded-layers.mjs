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
import {CAPTURES} from './exploded-recipes.mjs';
import {recordClips} from './exploded-clips.mjs';
import {runSteps as runStepsOn,confirmIdentity,applyTheme,hideOverlays} from './exploded-capture-shared.mjs';

const WEBP_QUALITY=.92;

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [project,...flags]=process.argv.slice(2),spec=CAPTURES[project];
if(!spec)throw new Error(`Unknown project "${project}". Known: ${Object.keys(CAPTURES).join(', ')}`);
const originFlag=flags.indexOf('--origin'),origin=originFlag<0?spec.origin:flags[originFlag+1];
if(!origin)throw new Error('--origin needs a URL');

const SAME_PX=1;
// Headless Chromium renders WebGL in software; an app with a live 3D element (Bastion's orb) then stalls for seconds per frame,
// so its recipe sets `gpu` and the browser draws on the machine's GPU instead.
const GPU_ARGS=['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist'];
const browser=await chromium.launch(spec.gpu?{args:GPU_ARGS}:{});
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
const runSteps=steps=>runStepsOn(page,steps);
async function locate(item){
 const text=item.heading?.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),all=page.locator(item.selector).filter({visible:true});
 const found=!text?all:spec.headingSelector?all.filter({has:page.locator(spec.headingSelector,{hasText:new RegExp('^\\s*'+text+'\\s*$')})}):all.filter({hasText:new RegExp('^\\s*'+text)}),count=await found.count();
 if(count!==1)throw new Error(`Layer "${item.id}": ${count} elements match ${item.selector}${item.heading?` starting with "${item.heading}"`:''}; expected exactly one`);
 return found;
}
async function captureScreen(screen,out,layers,suffix){
 if(screen.viewport){
  if(screen.base)throw new Error(`Screen ${screen.route}: a base screen cannot set its own viewport; the base is the scene's size`);
  if(screen.viewport.width!==spec.viewport.width)throw new Error(`Screen ${screen.route}: viewport width ${screen.viewport.width} differs from ${spec.viewport.width}`);
 }
 await page.setViewportSize(screen.viewport??spec.viewport);
 await page.goto(new URL(screen.route,origin).href,{waitUntil:'load'});await page.reload({waitUntil:'load'});
 await confirmIdentity(page,spec,origin,project);
 await page.locator(screen.ready).first().waitFor();await runSteps(screen.steps);await page.waitForTimeout(spec.settleMs);
 // A screen may name its own overlays (Tracr's popover screen has no drawer backdrop to hide).
 await hideOverlays(page,{hide:screen.hide??spec.hide},screen.route);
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
  await applyTheme(context,spec,scheme);
  page=await context.newPage();encoder=await context.newPage();byScheme[scheme]={};
  const suffix=scheme==='light'?'':'.'+scheme;
  for(const screen of spec.screens)await captureScreen(screen,out,byScheme[scheme],suffix);
  await context.close();
  await recordClips({browser,spec,origin,project,out,scheme,layers:byScheme[scheme],suffix});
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
// A layer's clips, one per scheme, are recorded as `clip:{src,darkSrc}` beside its still (the poster).
for(const [id,layer] of Object.entries(layers)){
 if(!layer.clipSrc)continue;
 layer.clip={src:layer.clipSrc};delete layer.clipSrc;
 for(const [scheme,found] of Object.entries(byScheme)){
  if(scheme==='light')continue;
  if(!found[id].clipSrc)throw new Error(`${scheme}: layer "${id}" has a light clip but no ${scheme} clip`);
  layer.clip[scheme+'Src']=found[id].clipSrc;delete found[id].clipSrc;
 }
}

const target=path.join(root,'dist/exploded-captures.js'),PREFIX='export const explodedCaptures=';
let existing={};
try{existing=JSON.parse((await fs.readFile(target,'utf8')).split(PREFIX)[1].replace(/;\s*$/,''));}
catch(error){if(error.code!=='ENOENT')throw new Error(`Cannot read ${target}: ${error.message}`);}
const captures={...existing,[project]:{...spec.viewport,layers}};
await fs.writeFile(target,`// Generated by scripts/capture-exploded-layers.mjs. Do not edit: rerun the capture instead.\n${PREFIX}${JSON.stringify(captures,null,1)};\n`);
console.log(`${project}: ${Object.keys(layers).length} layers → ${path.relative(root,out)}`);
