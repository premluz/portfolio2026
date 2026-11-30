import {test,expect} from '@playwright/test';

// A freshly started test server can still be preparing the page when the first spec loads it.
const BOOT_TIMEOUT=20000;
// Sub-pixel layout rounding between offset metrics and painted boxes.
const TOLERANCE=1;
const finish=page=>page.evaluate(async()=>{
 await new Promise(requestAnimationFrame);
 for(const animation of document.getAnimations())if(animation instanceof CSSTransition)animation.finish();
 await new Promise(requestAnimationFrame);
});
// Where the pill is painted, and which item's box it matches.
const pillOn=(page,group)=>page.locator(group).first().evaluate((element,tolerance)=>{
 const pill=element.querySelector(':scope>.selection-pill'),box=pill.getBoundingClientRect();
 const match=[...element.children].find(item=>item!==pill&&item.offsetWidth>0&&Math.abs(item.offsetLeft-pill.offsetLeft-parseFloat(getComputedStyle(pill).translate))<=tolerance&&Math.abs(item.offsetWidth-box.width)<=tolerance);
 return {shown:pill.dataset.shown,item:match?.textContent.trim()||match?.id||null};
},TOLERANCE);
const bareItems=(page,group)=>page.locator(group).first().evaluate(element=>[...element.querySelectorAll(':scope>.control-item')]
 .every(item=>{const style=getComputedStyle(item);return style.backgroundImage==='none'&&style.backgroundColor==='rgba(0, 0, 0, 0)';}));

// How strongly an item shows the hover wash of the pill fill (its ::before layer).
const washOn=(page,locator)=>locator.evaluate(item=>Number(getComputedStyle(item,'::before').opacity));

async function open(page){
 await page.goto('/?dev=1#work',{waitUntil:'domcontentloaded'});
 await expect(page.locator('html')).not.toHaveClass(/page-booting/,{timeout:BOOT_TIMEOUT});
 await expect(page.locator('#dock')).toHaveClass(/control-container/);
 await page.mouse.move(0,0);await finish(page);
}

test('the menu highlight stays on the current page while hover shows a faint wash',async({page})=>{
 const nav='#dock .dock-content>nav',contact=page.locator(nav+' a[data-nav="contact"]');
 await open(page);
 await expect(page.locator(nav+'>.selection-pill')).toHaveCount(1);
 expect(await pillOn(page,nav)).toEqual({shown:'true',item:'Work'});
 expect(await washOn(page,contact),'No wash at rest').toBe(0);
 await contact.hover();await finish(page);
 expect(await pillOn(page,nav),'Hover never moves the selection').toEqual({shown:'true',item:'Work'});
 const wash=await washOn(page,contact);
 expect(wash>0&&wash<1,'The hovered item shows a faint share of the fill, not the selection').toBe(true);
 expect(await bareItems(page,nav),'Items carry no background of their own, hovered or current').toBe(true);
 await page.mouse.move(0,0);await finish(page);
 expect(await pillOn(page,nav)).toEqual({shown:'true',item:'Work'});
 await page.locator(nav+' a[data-nav="about"]').click();await page.mouse.move(0,0);
 await expect(page.locator(nav+' a[data-nav="about"]')).toHaveClass(/active/);await finish(page);
 expect(await pillOn(page,nav)).toEqual({shown:'true',item:'About'});
});

test('the highlight glides to a new selection instead of switching',async({page})=>{
 const nav='#dock .dock-content>nav';
 await open(page);
 // Site animation is a visitor setting that starts off in a fresh profile; the glide belongs to the animated mode.
 await page.evaluate(()=>{document.documentElement.dataset.animation='on';});
 const frame=()=>page.locator('#dock>.dock-glass').evaluate(element=>{const box=element.getBoundingClientRect();return [box.x,box.width];});
 const pill=page.locator(nav+'>.selection-pill');
 const transitions=()=>pill.evaluate(async node=>{
  await new Promise(requestAnimationFrame);
  return node.getAnimations().filter(animation=>animation instanceof CSSTransition).map(animation=>animation.transitionProperty);
 });
 const resting=await frame();
 await page.locator(nav+' a[data-nav="contact"]').hover();
 expect(await transitions(),'Hover alone does not move the pill').not.toContain('translate');
 // Selecting is what moves it: the current-page class changes, as a route change does.
 const select=link=>page.locator(nav).evaluate((group,name)=>{for(const item of group.querySelectorAll('a[data-nav]'))item.classList.toggle('active',item.dataset.nav===name);},link);
 await select('contact');
 expect(await transitions()).toContain('translate');
 // The menu itself must hold still while the pill travels and after it lands.
 for(const link of ['about','contact']){
  await select(link);
  expect(await frame(),'mid-glide to '+link).toEqual(resting);
  await finish(page);await page.evaluate(()=>new Promise(requestAnimationFrame));
  expect(await frame(),'settled on '+link).toEqual(resting);
 }
 await page.emulateMedia({reducedMotion:'reduce'});await select('about');
 const still=await pill.evaluate(async node=>{await new Promise(requestAnimationFrame);return node.getAnimations().length;});
 expect(still,'Reduced motion moves the highlight without animating it').toBe(0);
});

test('connected setting buttons keep the highlight on the selected option while hover shows a wash',async({page})=>{
 const group='#sitePreferencesMenu .theme-options';
 await open(page);
 await page.locator('#sitePreferencesToggle').click();await expect(page.locator('#sitePreferencesMenu')).toBeVisible();
 await page.mouse.move(0,0);await finish(page);
 const selected=await page.locator(group).first().locator('button.active').textContent();
 expect(await pillOn(page,group)).toEqual({shown:'true',item:selected.trim()});
 const other=page.locator(group).first().locator('button:not(.active)').first();
 await other.hover();await finish(page);
 expect(await pillOn(page,group)).toEqual({shown:'true',item:selected.trim()});
 expect(await washOn(page,other)).toBeGreaterThan(0);
 expect(await bareItems(page,group)).toBe(true);
 await page.mouse.move(0,0);await finish(page);
 expect(await pillOn(page,group)).toEqual({shown:'true',item:selected.trim()});
});
