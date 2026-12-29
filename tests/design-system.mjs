import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applyDesignSettings,normalizeDesignSettings,initDesignSystem} from '../dist/design-system.js';

const defaults=normalizeDesignSettings();
assert.equal(Object.keys(defaults).length,11);assert.equal(defaults.fontFamily,'system','System font stays default until switched to Roboto');assert.equal(defaults.eyebrowStyle,'uppercase','Eyebrows keep capitals until Label style is changed');assert.equal(defaults.headingWeight,'regular');assert.equal(defaults.bodyWeight,'regular');assert.equal(defaults.headingSize,'auto','Heading size follows Text size by default');assert(Object.entries(defaults).filter(([key])=>!['fontFamily','headingWeight','bodyWeight','headingSize','eyebrowStyle'].includes(key)).every(([,value])=>value==='medium'));
for(const size of ['small','medium','large']){
 const input=Object.fromEntries(Object.keys(defaults).filter(key=>!['fontFamily','headingWeight','bodyWeight','eyebrowStyle'].includes(key)).map(key=>[key,size]));input.fontFamily='roboto';input.headingWeight='bold';input.eyebrowStyle='normal';input.bodyWeight='thin';input.headingSize=size;const root={dataset:{}};
 assert.deepEqual(applyDesignSettings(root,input),input);assert.deepEqual(root.dataset,input,'All choices map to their CSS preset attributes');
}
assert.deepEqual(normalizeDesignSettings(null),defaults);assert.deepEqual(normalizeDesignSettings({fontFamily:'comic',typeSize:'giant',headingSize:'huge',headingWeight:'heavy',bodyWeight:900}),defaults);assert.deepEqual(normalizeDesignSettings({typeWeight:'large'}),{...defaults,headingWeight:'bold',bodyWeight:'bold'},'Prior shared weight settings migrate into both new controls');
const root={dataset:{}},selects=Object.keys(defaults).map(key=>({dataset:{designControl:key},value:''}));
let inserted,stored=JSON.stringify({typeSize:'small',spaceSize:'large'}),allowed=true,changes=0;
globalThis.document={documentElement:root,createElement:()=>({className:'',innerHTML:'',querySelectorAll:()=>selects})};
globalThis.localStorage={getItem:()=>stored,setItem:(key,value)=>{assert.equal(key,'prem-design-system');stored=value;}};
const panel={querySelector:selector=>selector==='[data-settings-slot="design-system"]'?null:{after:element=>inserted=element}};
initDesignSystem(panel,{canChange:()=>allowed,onChange:()=>changes++});
assert(inserted.innerHTML.includes('Type and spacing'));assert(inserted.innerHTML.includes('Font')&&inserted.innerHTML.includes('>Roboto<'));assert(inserted.innerHTML.includes('Header weight'));assert(inserted.innerHTML.includes('Body weight'));assert(inserted.innerHTML.includes('Medium (500)'));assert(inserted.innerHTML.includes('Bold (600)'));assert.equal((inserted.innerHTML.match(/<option /g)||[]).length,43,'Two font families, four three-step knobs, two four-step weights (Header weight adds Display), six heading sizes, two six-step spacings and the two label styles');assert(inserted.innerHTML.includes('Label style')&&inserted.innerHTML.includes('Normal (sentence case, bolder)'));assert(inserted.innerHTML.includes('Heading size')&&inserted.innerHTML.includes('Auto (follows Text size)')&&inserted.innerHTML.includes('>Display<'));
assert.equal(root.dataset.fontFamily,'system');assert.equal(root.dataset.typeSize,'small');assert.equal(root.dataset.spaceSize,'large');assert.equal(root.dataset.typeLeading,'medium');assert.equal(root.dataset.headingWeight,'regular');assert.equal(root.dataset.bodyWeight,'regular');
selects[6].value='bold';selects[6].onchange();assert.equal(root.dataset.headingWeight,'bold');assert.equal(root.dataset.bodyWeight,'regular');assert.equal(JSON.parse(stored).headingWeight,'bold');assert.equal(changes,1,'Header weight can change independently of body weight');
selects[7].value='thin';selects[7].onchange();assert.equal(root.dataset.bodyWeight,'thin');assert.equal(root.dataset.headingWeight,'bold');assert.equal(JSON.parse(stored).bodyWeight,'thin');
allowed=false;selects[1].value='large';selects[1].onchange();assert.equal(selects[1].value,'small');assert.equal(root.dataset.typeSize,'small');assert.equal(changes,2,'Changing layout metrics mid-transition is blocked without remounting content');
stored='invalid json';allowed=true;initDesignSystem(panel);assert.deepEqual(root.dataset,defaults,'Damaged storage restores balanced presets');
let slotted;initDesignSystem({querySelector:selector=>selector==='[data-settings-slot="design-system"]'?{append:element=>slotted=element}:null});
assert(slotted?.innerHTML.includes('Type and spacing'),'Design system controls mount inside their matching feature section.');
const css=await readFile(new URL('../dist/design-system.css',import.meta.url),'utf8');assert(css.includes(':root[data-heading-weight="thin"]{--font-weight-heading:300}')&&css.includes(':root[data-heading-weight="medium"]{--font-weight-heading:500}')&&css.includes(':root[data-heading-weight="bold"]{--font-weight-heading:600}')&&css.includes(':root[data-body-weight="thin"]{--font-weight-body:300}')&&css.includes(':root[data-body-weight="medium"]{--font-weight-body:500}')&&css.includes(':root[data-body-weight="bold"]{--font-weight-body:600}'),'Header and body weight choices map independently to 300, 400, 500 and 600');
const tokensCss=await readFile(new URL('../dist/tokens.css',import.meta.url),'utf8');
assert(tokensCss.includes('--reading-scale: 1.32;')&&css.includes(':root[data-type-size="small"]{--type-scale:.82;--heading-scale:.6;--reading-scale:1.1}')&&css.includes(':root[data-type-size="large"]{--type-scale:1;--heading-scale:.78;--reading-scale:1.375}'),'Reading scale sets Small 14.4px, Medium 19px, and Large 22px');
assert(css.includes('.surface.detail .eyebrow,.surface.detail .description dt,.story .eyebrow{color:var(--eyebrow-ink);font-weight:var(--eyebrow-weight);letter-spacing:var(--eyebrow-tracking);text-transform:var(--eyebrow-case)}')&&css.includes('.surface.detail .description dt{font-size:var(--detail-label-size)}'),'Detail fact labels and eyebrows follow Label style case and size');
const after=(a,b)=>css.indexOf(a)>-1&&css.indexOf(a)>css.indexOf(b);assert(after(':root[data-heading-size="display"]{--heading-scale:1.5}',':root[data-type-size="large"]')&&after(':root[data-heading-size="small"]{--heading-scale:.6}',':root[data-type-size="large"]')&&!css.includes('data-heading-size="auto"'),'Heading size rules follow the Text size rules so they win; Auto has no rule');
console.log('Design system passed: independent typography weights, persistence, migration, defaults, invalid values and motion-safe updates.');

// Display is a heading-only weight that follows the hero project title weight; body weight refuses it.
{const display=normalizeDesignSettings({headingWeight:'display',bodyWeight:'display'});
 assert.equal(display.headingWeight,'display');assert.equal(display.bodyWeight,'regular','Body weight has no Display option');
 const dsCss=await readFile(new URL('../dist/design-system.css',import.meta.url),'utf8');
 assert(dsCss.includes(':root[data-heading-weight="display"]{--font-weight-heading:var(--exploded-title-weight)}'),'Display headings use the exploded title weight token');}
