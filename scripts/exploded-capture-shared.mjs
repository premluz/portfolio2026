// Steps and the identity check shared by the still capture and the clip recorder (scripts/capture-exploded-layers.mjs).
// Apps set their title from script after load, so a title identity is waited for rather than read once.
const IDENTITY_MS=10000;
// A hover glides the pointer continuously against wall-clock time so CDP round-trips never slow or stutter the move.
const FRAME_MS=8,GLIDE_MS=400;

async function oneVisible(page,selector,kind){
 const target=page.locator(selector).filter({visible:true});
 await target.first().waitFor();
 const count=await target.count();
 if(count!==1)throw new Error(`${kind}: ${count} visible elements match ${selector}; expected exactly one`);
 return target;
}

async function glideTo(page,pointer,to,ms=GLIDE_MS){
 if(pointer.x===undefined){
  const vp=page.viewportSize()??{width:393,height:852};
  Object.assign(pointer,{x:vp.width*.5,y:vp.height*.58});
  await page.mouse.move(pointer.x,pointer.y);
 }
 const from={...pointer},start=performance.now(),duration=Math.max(1,ms);
 for(;;){
  const elapsed=performance.now()-start,t=Math.min(1,elapsed/duration);
  const ease=t*t*(3-2*t);
  await page.mouse.move(from.x+(to.x-from.x)*ease,from.y+(to.y-from.y)*ease);
  if(t>=1)break;
  const remain=Math.min(FRAME_MS,duration-elapsed);
  if(remain>1)await page.waitForTimeout(remain);
 }
 Object.assign(pointer,to);
}

// Moves the pointer to `at` (shares of the target's box, default its centre) over `glide` ms, waits for `expect` text when given
// (a tooltip proves the right target was hit), then rests `dwell` ms so a clip can read the hover.
async function hover(page,step,pointer){
 const target=await oneVisible(page,step.hover,'hover');
 const box=await target.boundingBox(),[fx,fy]=step.at??[.5,.5];
 await glideTo(page,pointer,{x:box.x+box.width*fx,y:box.y+box.height*fy},step.glide??GLIDE_MS);
 if(step.expect)await page.getByText(step.expect,{exact:true}).filter({visible:true}).first().waitFor();
 if(step.dwell)await page.waitForTimeout(step.dwell);
}

async function settledBox(page,locator){
 let prev=await locator.boundingBox();
 for(let i=0;i<25;i++){
  await page.waitForTimeout(40);
  const next=await locator.boundingBox();
  if(prev&&next&&Math.abs(next.x-prev.x)<.5&&Math.abs(next.y-prev.y)<.5)return next;
  prev=next;
 }
 return prev;
}

// Glides to a slider handle, presses, drags it smoothly across its track container to the far end, and releases.
async function slide(page,step,pointer){
 const handle=await oneVisible(page,step.slide,'slide'),track=await oneVisible(page,step.across,'slide across');
 const initial=await settledBox(page,handle);
 await glideTo(page,pointer,{x:initial.x+initial.width/2,y:initial.y+initial.height/2},step.glide??GLIDE_MS);
 if(step.dwell)await page.waitForTimeout(step.dwell);
 const hBox=await handle.boundingBox(),tBox=await track.boundingBox(),y=hBox.y+hBox.height/2;
 await page.mouse.move(hBox.x+hBox.width/2,y);
 await page.mouse.down();
 await glideTo(page,pointer,{x:tBox.x+tBox.width-8,y},step.drag??520);
 await page.mouse.up();
}

// `before(index)` runs ahead of each step, so a recorder can mark the moment a step starts.
export async function runSteps(page,steps=[],{before=()=>{}}={}){
 const pointer={};
 for(const [index,step] of steps.entries()){
  before(index);
  if(step.press)await page.getByRole('button',{name:step.press,exact:true}).filter({visible:true}).last().click();
  else if(step.check)await page.getByRole('checkbox',{name:step.check,exact:true}).filter({visible:true}).last().click();
  else if(step.type){
   const box=step.into?page.getByRole('textbox',{name:step.into,exact:true}):page.getByRole('textbox').first();
   // `delay` types key by key so a clip shows the text arriving; otherwise the box is filled at once.
   if(step.delay){await box.click();await box.pressSequentially(step.type,{delay:step.delay});}else await box.fill(step.type);
   await page.keyboard.press('Enter');
  }
  else if(step.choose)await page.getByText(step.choose,{exact:true}).filter({visible:true}).last().click();
  else if(step.hover)await hover(page,step,pointer);
  else if(step.slide)await slide(page,step,pointer);
  // `click` clicks the one visible element a selector matches, for targets whose text carries a count.
  else if(step.click)await page.locator(step.click).filter({visible:true}).last().click();
  else if(step.wait)await page.getByText(step.wait,{exact:true}).filter({visible:true}).first().waitFor();
  // `gone` waits until nothing visible matches a selector: a dialog closing, a banner dissolving.
  else if(step.gone)await page.locator(step.gone).filter({visible:true}).first().waitFor({state:'hidden'});
  // `pause` waits a fixed number of ms so a clip can hold its opening frame before the pointer moves.
  else if(step.pause)await page.waitForTimeout(step.pause);
  else throw new Error(`Unknown step ${JSON.stringify(step)}`);
 }
}

export async function confirmIdentity(page,spec,origin,project){
 const {selector,title}=spec.identity,ours=selector?await page.locator(selector).count()>0:await page.waitForFunction(t=>document.title===t,title,{timeout:IDENTITY_MS}).then(()=>true,error=>{if(error.name==='TimeoutError')return false;throw error;});
 if(!ours)throw new Error(`${origin} is not the ${project} app (no ${selector||`title "${title}"`}); pass --origin`);
}

// Apps that keep their theme in storage rather than following the system scheme (Vodafone: `vf-iot-theme`) get it written
// before any script runs, so each scheme's capture loads already themed. An app that claims its own scheme inline and saves no
// choice (Merlin, dark by default) sets `forceScheme`, which overrides that claim the way its own Theme menu would.
export async function applyTheme(context,spec,scheme){
 if(spec.forceScheme)await context.addInitScript(value=>{
  const add=()=>{const style=document.createElement('style');style.textContent=`:root{color-scheme:${value} !important}`;document.documentElement.append(style);};
  // An init script can run before the page has its root element.
  if(document.documentElement)add();else new MutationObserver((_,observer)=>{if(document.documentElement){observer.disconnect();add();}}).observe(document,{childList:true});
 },scheme);
 if(spec.themeStorage)await context.addInitScript(([key,value])=>{localStorage.setItem(key,value);},[spec.themeStorage,scheme]);
}

// Hides overlays such as developer widgets. Each selector must match, so a stale entry is noticed.
export async function hideOverlays(page,spec,route){
 for(const hidden of spec.hide){
  const found=page.locator(hidden);if(!await found.count())throw new Error(`hide: nothing matches ${hidden} on ${route}`);
  await found.evaluateAll(nodes=>{for(const node of nodes)node.style.visibility='hidden';});
 }
}
