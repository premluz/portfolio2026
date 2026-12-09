// Makes the ground slab still for a hand-authored exploded scene (dist/exploded-manual.js) from its video, and prints the
// video's size for the record. Chromium decodes the frame and encodes the WebP, so no ffmpeg or image tooling is needed.
// Usage: node scripts/exploded-poster.mjs <video under dist/> <output webp under dist/> [seconds]
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const WEBP_QUALITY=.86,DEFAULT_SECONDS=1;
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,'dist');
const [video,output,at=String(DEFAULT_SECONDS)]=process.argv.slice(2);
if(!video||!output)throw new Error('Usage: node scripts/exploded-poster.mjs <video under dist/> <output webp under dist/> [seconds]');
const seconds=Number(at);if(!Number.isFinite(seconds)||seconds<0)throw new Error(`Seconds must be a number of seconds, got "${at}"`);
const bytes=await fs.readFile(path.join(dist,video));

const browser=await chromium.launch();
try{
 const page=await browser.newPage();
 // A data URL keeps the page off the network, so no server is needed.
 const result=await page.evaluate(async([data,time,quality])=>{
  const element=Object.assign(document.createElement('video'),{muted:true,preload:'auto',src:'data:video/mp4;base64,'+data});
  await new Promise((resolve,reject)=>{element.onloadeddata=resolve;element.onerror=()=>reject(new Error(`Chromium cannot decode the video (error ${element.error?.code})`));});
  if(time>element.duration)throw new Error(`Seconds ${time} is past the video's end (${element.duration} s)`);
  element.currentTime=time;await new Promise(resolve=>{element.onseeked=resolve;});
  const canvas=Object.assign(document.createElement('canvas'),{width:element.videoWidth,height:element.videoHeight});
  canvas.getContext('2d').drawImage(element,0,0);
  return {width:element.videoWidth,height:element.videoHeight,duration:element.duration,url:canvas.toDataURL('image/webp',quality)};
 },[bytes.toString('base64'),seconds,WEBP_QUALITY]);
 if(!result.url.startsWith('data:image/webp;base64,'))throw new Error('This browser cannot encode WebP');
 const target=path.join(dist,output);
 await fs.mkdir(path.dirname(target),{recursive:true});
 await fs.writeFile(target,Buffer.from(result.url.slice(result.url.indexOf(',')+1),'base64'));
 console.log(JSON.stringify({still:output,width:result.width,height:result.height,duration:result.duration}));
}finally{await browser.close();}
