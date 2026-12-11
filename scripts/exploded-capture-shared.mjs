// Steps and the identity check shared by the still capture and the clip recorder (scripts/capture-exploded-layers.mjs).
// Apps set their title from script after load, so a title identity is waited for rather than read once.
const IDENTITY_MS=10000;
// A hover glides the pointer at about one move per frame, so a recorded clip shows a continuous path.
const FRAME_MS=16,GLIDE_MS=400;

// Moves the pointer to `at` (shares of the target's box, default its centre) over `glide` ms, waits for `expect` text when given
// (a tooltip proves the right target was hit), then rests `dwell` ms so a clip can read the hover. The first hover jumps there.
async function hover(page,step,pointer){
 const target=page.locator(step.hover).filter({visible:true});
 await target.first().waitFor();
 const count=await target.count();
 if(count!==1)throw new Error(`hover: ${count} visible elements match ${step.hover}; expected exactly one`);
 const box=await target.boundingBox(),[fx,fy]=step.at??[.5,.5],to={x:box.x+box.width*fx,y:box.y+box.height*fy};
 const frames=pointer.x===undefined?1:Math.max(1,Math.round((step.glide??GLIDE_MS)/FRAME_MS)),from={...pointer};
 for(let frame=1;frame<=frames;frame++){
  const t=frame/frames,ease=t<.5?2*t*t:1-(-2*t+2)**2/2;
  await page.mouse.move(from.x===undefined?to.x:from.x+(to.x-from.x)*ease,from.y===undefined?to.y:from.y+(to.y-from.y)*ease);
  if(frames>1)await page.waitForTimeout(FRAME_MS);
 }
 Object.assign(pointer,to);
 if(step.expect)await page.getByText(step.expect,{exact:true}).filter({visible:true}).first().waitFor();
 if(step.dwell)await page.waitForTimeout(step.dwell);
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
  // `click` clicks the one visible element a selector matches, for targets whose text carries a count.
  else if(step.click)await page.locator(step.click).filter({visible:true}).last().click();
  else if(step.wait)await page.getByText(step.wait,{exact:true}).filter({visible:true}).first().waitFor();
  // `gone` waits until nothing visible matches a selector: a dialog closing, a banner dissolving.
  else if(step.gone)await page.locator(step.gone).filter({visible:true}).first().waitFor({state:'hidden'});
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
