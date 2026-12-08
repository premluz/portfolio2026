import {test,expect} from '@playwright/test';

// The contact page's buttons follow the Button size setting like the header and footer controls; on phones they stay at least the touch size.
const tokenPx=(page,name)=>page.evaluate(token=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token)),name);
const heights=page=>page.locator('#main .contact-links :is(a,button)').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height));

async function openContact(page,size){
 await page.addInitScript(value=>localStorage.setItem('prem-button-size',value),size);
 await page.goto('/?dev=1#contact',{waitUntil:'domcontentloaded'});
 await expect(page.locator('html')).not.toHaveClass(/page-booting/);
 await expect(page.locator('#main .contact-links :is(a,button)').first()).toBeVisible();
}

for(const size of ['sm','md','lg','xl'])test(`contact buttons are ${size} on desktop`,async({page})=>{
 await openContact(page,size);
 const expected=await tokenPx(page,`--button-height-${size}`);
 const found=await heights(page);
 expect(found.length).toBeGreaterThan(0);
 for(const height of found)expect(Math.round(height)).toBe(expected);
});

test('contact buttons are at least the touch size on a phone',async({page})=>{
 await page.setViewportSize({width:375,height:800});
 await openContact(page,'sm');
 const expected=await tokenPx(page,'--touch-icon-size');
 for(const height of await heights(page))expect(Math.round(height)).toBeGreaterThanOrEqual(expected);
});
