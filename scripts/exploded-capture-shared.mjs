// Steps and the identity check shared by the still capture and the clip recorder (scripts/capture-exploded-layers.mjs).
// Apps set their title from script after load, so a title identity is waited for rather than read once.
const IDENTITY_MS=10000;

// `before(index)` runs ahead of each step, so a recorder can mark the moment a step starts.
export async function runSteps(page,steps=[],{before=()=>{}}={}){
 for(const [index,step] of steps.entries()){
  before(index);
  if(step.press)await page.getByRole('button',{name:step.press,exact:true}).filter({visible:true}).last().click();
  else if(step.type){await (step.into?page.getByRole('textbox',{name:step.into,exact:true}):page.getByRole('textbox').first()).fill(step.type);await page.keyboard.press('Enter');}
  else if(step.choose)await page.getByText(step.choose,{exact:true}).filter({visible:true}).last().click();
  else if(step.wait)await page.getByText(step.wait,{exact:true}).filter({visible:true}).first().waitFor();
  else throw new Error(`Unknown step ${JSON.stringify(step)}`);
 }
}

export async function confirmIdentity(page,spec,origin,project){
 const {selector,title}=spec.identity,ours=selector?await page.locator(selector).count()>0:await page.waitForFunction(t=>document.title===t,title,{timeout:IDENTITY_MS}).then(()=>true,error=>{if(error.name==='TimeoutError')return false;throw error;});
 if(!ours)throw new Error(`${origin} is not the ${project} app (no ${selector||`title "${title}"`}); pass --origin`);
}
