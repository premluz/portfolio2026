// Records short looping clips of lifted panels for scripts/capture-exploded-layers.mjs.
// A recipe's `clips` entry runs a flow in a fresh browser that records its screen, marks the moment the clip starts, then
// cuts the panel's own rectangle out of the recording with ffmpeg (muted H.264, faststart). The still of the same layer stays
// as its poster and as what reduced motion shows. Each clip must visibly move, or the recording stops and says so.
// Chromium records the page at CSS pixels whatever size or device scale is asked for (a larger size only fills the top-left
// corner), so a clip is 1× and softer than its still, unless the recipe sets `clipScale` (see exploded-screencast.mjs).
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {runSteps,confirmIdentity,applyTheme,hideOverlays} from './exploded-capture-shared.mjs';
import {startScreencast} from './exploded-screencast.mjs';

const run=promisify(execFile);
const CRF=27,FPS=25;
// Recording stops a little after the clip ends so the cut never runs past the last frame.
const TAIL_MS=400;
// Mean SSIM between the clip and itself shifted by MOTION_SHIFT seconds. A clip that never changes scores 1.
const MOTION_SSIM=.995,MOTION_SHIFT=1;
const even=value=>Math.max(2,Math.floor(value/2)*2);
// Recorded video has no pointer, so a clip with `cursor` draws one: a plain arrow, dark with a light rim so it reads on either
// theme, its tip on the pointer. It appears with the first move and never takes events.
const CURSOR_PATH='M1 1v16l4.5-4.3 2.8 6.3 2.6-1.1-2.7-6.2H14z',CURSOR_SIZE=20,CURSOR_FILL='black',CURSOR_RIM='white';
async function drawCursor(context){
 await context.addInitScript(([d,size,fill,rim])=>{
  addEventListener('mousemove',event=>{
   let cursor=document.getElementById('exploded-clip-cursor');
   if(!cursor){
    cursor=document.createElementNS('http://www.w3.org/2000/svg','svg');cursor.id='exploded-clip-cursor';
    cursor.setAttribute('viewBox','0 0 20 20');cursor.setAttribute('width',size);cursor.setAttribute('height',size);
    cursor.innerHTML=`<path d="${d}" fill="${fill}" stroke="${rim}" stroke-width="1.2" stroke-linejoin="round"/>`;
    Object.assign(cursor.style,{position:'fixed',left:0,top:0,zIndex:2147483647,pointerEvents:'none'});
    document.documentElement.append(cursor);
   }
   cursor.style.transform=`translate(${event.clientX}px,${event.clientY}px)`;
  },{capture:true,passive:true});
 },[CURSOR_PATH,CURSOR_SIZE,CURSOR_FILL,CURSOR_RIM]);
}

async function ffmpeg(args,what){
 try{return await run('ffmpeg',['-y','-hide_banner',...args],{maxBuffer:1<<24});}
 catch(error){throw new Error(`ffmpeg failed while ${what}: ${error.code==='ENOENT'?'ffmpeg is not installed (brew install ffmpeg)':(error.stderr||error.message).trim().split('\n').slice(-3).join(' | ')}`);}
}
// ffmpeg prints the mean SSIM on stderr; the second input starts MOTION_SHIFT seconds in, so frames are compared t against t+shift.
async function assertMoves(file,id){
 const {stderr}=await ffmpeg(['-i',file,'-ss',String(MOTION_SHIFT),'-i',file,'-lavfi','ssim','-f','null','-'],`checking motion in "${id}"`);
 const ssim=Number(stderr.match(/All:([0-9.]+)/)?.[1]);
 if(!Number.isFinite(ssim))throw new Error(`Could not read the motion score of clip "${id}"`);
 if(ssim>MOTION_SSIM)throw new Error(`Clip "${id}" barely moves (similarity ${ssim.toFixed(4)}); a still serves it better, so drop it from the recipe`);
}

// One recording per clip entry, then one cut per layer it names. `layers` holds this scheme's still geometry.
export async function recordClips({browser,spec,origin,project,out,scheme,layers,suffix}){
 for(const clip of spec.clips||[]){
  // A clip may record a taller screen than the still (`viewport`, same width) so a panel running below the still's fold is
  // whole in the recording; the panel boxes stay valid only because the app lays out by width alone.
  const size=clip.viewport??spec.viewport,scale=spec.clipScale??1,sharp=scale>1;
  if(size.width!==spec.viewport.width)throw new Error(`Clip on ${clip.route}: viewport width ${size.width} differs from the still's ${spec.viewport.width}`);
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'exploded-clip-'));
  let context;
  try{
   context=await browser.newContext({viewport:size,colorScheme:scheme,...spec.device,...(sharp?{deviceScaleFactor:scale}:{recordVideo:{dir,size}})});
   await applyTheme(context,spec,scheme);if(clip.cursor)await drawCursor(context);
   const page=await context.newPage(),began=Date.now();let marked=null;
   const mark=()=>{marked=(Date.now()-began)/1000;};
   const stop=sharp?await startScreencast(context,page,{dir,size,scale}):null;
   await page.goto(new URL(clip.route,origin).href,{waitUntil:'load'});
   await confirmIdentity(page,spec,origin,project);
   // Settled like the still, so a flow starts on the finished layout (Vodafone's rows matched twice before it settled).
   await page.locator(clip.ready).first().waitFor();await page.waitForTimeout(spec.settleMs);
   // A clip may name its own overlays, as a screen may (Tracr's backdrop appears only after its steps open the drawer).
   await hideOverlays(page,{hide:clip.hide??spec.hide},clip.route);
   if((clip.seconds===undefined)===(clip.after===undefined))throw new Error(`Clip on ${clip.route}: give exactly one of \`seconds\` and \`after\``);
   await runSteps(page,clip.steps,{before:index=>{if(clip.from===index)mark();}});
   if(marked===null)throw new Error(`Clip on ${clip.route}: \`from\` ${clip.from} is not a step index of ${clip.steps?.length??0} steps`);
   // `after` ends the clip that many seconds after the last step finishes, so a flow whose pace varies still ends on its result.
   const seconds=clip.seconds??Number(((Date.now()-began)/1000-marked+clip.after).toFixed(2));
   const wait=marked*1000+seconds*1000+TAIL_MS-(Date.now()-began);
   if(wait>0)await page.waitForTimeout(wait);
   const list=stop&&await stop(began/1000);
   await context.close();
   const source=list?path.join(dir,'source.mp4'):await page.video().path();
   // Frames arrive unevenly, so they become a steady, lossless video before any layer is cut from it.
   if(list)await ffmpeg(['-f','concat','-safe','0','-i',list,'-vf',`fps=${FPS}`,'-c:v','libx264','-preset','ultrafast','-qp','0','-pix_fmt','yuv420p',source],`joining the frames of ${clip.route}`);
   for(const id of clip.layers){
    const layer=layers[id];if(!layer)throw new Error(`Clip names layer "${id}", which was not captured`);
    const w=even(layer.width),h=even(layer.height),file=`${id}${suffix}.mp4`,speed=clip.speed??1;
    // `speed` plays a long flow in a short loop (8 source seconds at speed 2 last 4); `hold` then freezes the last frame for that
    // many seconds, so the finished state can be read before the loop restarts.
    await ffmpeg(['-ss',marked.toFixed(2),'-t',String(seconds),'-i',source,'-vf',`crop=${w*scale}:${h*scale}:${Math.round(layer.x)*scale}:${Math.round(layer.y)*scale},setpts=PTS/${speed}${clip.hold?`,tpad=stop_mode=clone:stop_duration=${clip.hold}`:''}`,'-an','-c:v','libx264','-preset','slow','-crf',String(spec.clipCrf??CRF),'-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,file)],`cutting "${id}"`);
    await assertMoves(path.join(out,file),id);
    layer.clipSrc=`assets/exploded/${project}/${file}`;
   }
  }finally{await context?.close();await fs.rm(dir,{recursive:true,force:true});}
 }
}
