// Every exploded-view slab's side wall must match the tone of the screen it carries: a dark screen sits on the dark
// edge, a light one on the light edge (a white dashboard on a black wall reads as a heavy black band).
// Tone is measured from the capture's own pixels (the opaque outer border, which is what meets the wall), not from names,
// and the wall's tone from tokens.css for each site theme.
// Usage: `node scripts/check-exploded-edges.mjs`. Exits 1 and lists each mismatch.
import {readFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';
import {resolveScene,layerSource,SCHEMES,mergeCaptures} from '../dist/exploded-view.js';
import {explodedScenes} from '../dist/exploded-scenes.js';
import {explodedCaptures as capturedRecords} from '../dist/exploded-captures.js';
import {explodedManualCaptures} from '../dist/exploded-manual.js';

const explodedCaptures=mergeCaptures(capturedRecords,explodedManualCaptures);

// Relative luminance below which a screen's border counts as dark; captures sit far from it on either side.
const DARK_BELOW=.5;
// Width of the outer band sampled, as a share of the shorter side.
const BAND=.04;

const dist=new URL('../dist/',import.meta.url);
// An edge name is not a fixed colour: tokens.css redefines both edge tokens under the dark site theme (the "light" edge turns
// dark there). So each name's tone per site theme is read from the tokens' oklch lightness, not assumed from the name.
const EDGE_DARK_BELOW=.5,DARK_BLOCK=':root[data-theme="dark"]';
async function edgeTones(){
 const css=await readFile(new URL('tokens.css',dist),'utf8'),split=css.indexOf(DARK_BLOCK);
 if(split<0)throw new Error(`tokens.css has no ${DARK_BLOCK} block`);
 const tone=(text,name,site)=>{
  const value=text.match(new RegExp(`--exploded-edge-${name}:\\s*oklch\\(([0-9.]+)`))?.[1];
  if(value===undefined)throw new Error(`tokens.css: no oklch --exploded-edge-${name} for the ${site} site theme`);
  return Number(value)<EDGE_DARK_BELOW?'dark':'light';
 };
 const sites={light:css.slice(0,split),dark:css.slice(split)};
 return Object.fromEntries(SCHEMES.map(site=>[site,{light:tone(sites[site],'light',site),dark:tone(sites[site],'dark',site)}]));
}

async function borderLuminance(page,file){
 const data=(await readFile(new URL(file,dist))).toString('base64');
 return page.evaluate(async([base64,band])=>{
  const image=new Image();image.src=`data:image/webp;base64,${base64}`;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const context=canvas.getContext('2d');context.drawImage(image,0,0);
  const {data:pixels,width,height}=context.getImageData(0,0,canvas.width,canvas.height),inset=Math.max(2,Math.round(Math.min(width,height)*band));
  const linear=value=>{const c=value/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
  let sum=0,count=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   if(x>=inset&&x<width-inset&&y>=inset&&y<height-inset)continue;
   const i=(y*width+x)*4;if(pixels[i+3]<128)continue;
   sum+=.2126*linear(pixels[i])+.7152*linear(pixels[i+1])+.0722*linear(pixels[i+2]);count++;
  }
  if(!count)throw Error(`No opaque border pixels in ${image.src.slice(0,40)}`);
  return sum/count;
 },[data,BAND]);
}

const browser=await chromium.launch();
const page=await browser.newPage();
const mismatches=[];
const tones=await edgeTones();
for(const [id,authored] of Object.entries(explodedScenes)){
 const scene=resolveScene(authored,explodedCaptures);
 // Under each site theme a scene shows its pinned scheme, or the site's own when unpinned; the edge is drawn in that site
 // theme's tokens. Both must agree for every pairing a visitor can see.
 for(const layer of scene.layers)for(const site of SCHEMES){
  const shown=authored.scheme??site,source=layerSource(layer,shown),luminance=await borderLuminance(page,source),tone=luminance<DARK_BELOW?'dark':'light',edge=tones[site][layer.edge];
  const line=`${id}/${layer.id} (site ${site}, screen ${shown}): screen ${tone} ${luminance.toFixed(3)}, edge ${layer.edge} drawn ${edge}`;
  console.log(line);
  if(tone!==edge)mismatches.push(line);
 }
}
await browser.close();
if(mismatches.length){console.error(`\n${mismatches.length} edge(s) do not match their screen:\n${mismatches.join('\n')}`);process.exit(1);}
console.log('\nexploded-edges: ok');
