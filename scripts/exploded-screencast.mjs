// A sharper recorder than Playwright's, which only records at CSS pixels: Chrome's own screencast, from a browser launched with
// a forced device scale, delivers frames at that scale. It sends a frame only when the screen changes, so each frame is held
// until the next one arrives.
import fs from 'node:fs/promises';
import path from 'node:path';

const FRAME_QUALITY=95;

export async function startScreencast(context,page,{dir,size,scale}){
 const cdp=await context.newCDPSession(page),frames=[],writes=[];
 cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  const file=path.join(dir,`${String(frames.length).padStart(6,'0')}.jpg`);
  frames.push({file,at:metadata.timestamp});writes.push(fs.writeFile(file,data,'base64'));
  // The last acknowledgement can race the page closing; any other failure stops the run.
  writes.push(cdp.send('Page.screencastFrameAck',{sessionId}).catch(error=>{if(!page.isClosed())throw error;}));
 });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:FRAME_QUALITY,maxWidth:size.width*scale,maxHeight:size.height*scale});
 // Writes the frames as an ffmpeg concat list whose clock starts at `began`, in epoch seconds.
 return async began=>{
  const ended=Date.now()/1000;
  await cdp.send('Page.stopScreencast');await Promise.all(writes);
  if(!frames.length)throw new Error('The screencast delivered no frames');
  const lines=frames.map((frame,index)=>{
   const from=index?frame.at:began,to=frames[index+1]?.at??ended;
   return `file '${frame.file}'\nduration ${Math.max(0,to-from).toFixed(4)}`;
  });
  const list=path.join(dir,'frames.txt');
  await fs.writeFile(list,`${lines.join('\n')}\nfile '${frames.at(-1).file}'\n`);
  return list;
 };
}
