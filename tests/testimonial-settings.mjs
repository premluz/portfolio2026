import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {content} from '../dist/content/local.js';
import {homeTestimonialsMarkup} from '../dist/home-testimonials.js';
import {TESTIMONIALS_VISIBLE_KEY,TESTIMONIALS_ORDER_KEY,isTestimonialSettingKey,readTestimonialsVisible,readTestimonialsOrder,testimonialBlocks,orderTestimonials,rankFromIds,testimonialListMarkup,applyTestimonialSelection} from '../dist/testimonial-settings.js';
import {settingsSchema,exportSettings,importSettings,parseSettings} from '../dist/settings-transfer.js';
import {DEFAULT_STORAGE_VALUES} from '../dist/default-settings.js';

const dist=new URL('../dist/',import.meta.url);
const blocks=testimonialBlocks(content.get('home-testimonials'));
assert(blocks.length>=2,'Catalog has multiple testimonials');
assert.equal(new Set(blocks.map(block=>block.id)).size,blocks.length,'Every testimonial quote has a unique id');

const list=testimonialListMarkup(blocks);
assert.equal(list.match(/data-testimonial-control=/g).length,blocks.length,'Every testimonial has a checkbox');
assert.equal(list.match(/data-testimonial-handle/g).length,blocks.length,'Every testimonial has a drag handle');
assert.match(testimonialListMarkup([{id:'q1',attribution:'<b>A</b>',label:'Role'}]),/data-testimonial-control="q1" checked> &lt;b&gt;A&lt;\/b&gt; · Role<\/label>/,'Author and role are escaped and start checked');

const html=homeTestimonialsMarkup();
for(const block of blocks)assert(html.includes(`data-testimonial-id="${block.id}"`),`Markup tags ${block.id}`);

const memory=entries=>{const map=new Map(entries);return {getItem:key=>map.has(key)?map.get(key):null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key)};};
assert.deepEqual(readTestimonialsVisible(memory([[TESTIMONIALS_VISIBLE_KEY,'{"a":false,"b":true,"c":"no"}']])),{a:false,b:true},'Only boolean visibility entries are read');
assert.deepEqual(readTestimonialsOrder(memory([[TESTIMONIALS_ORDER_KEY,'{"a":2,"b":-1,"c":1.5,"d":"1","e":1000}']])),{a:2},'Only whole ranks 0..999 are read');
assert(!Object.hasOwn(DEFAULT_STORAGE_VALUES,TESTIMONIALS_VISIBLE_KEY),'No default: every testimonial starts shown');
assert(!Object.hasOwn(DEFAULT_STORAGE_VALUES,TESTIMONIALS_ORDER_KEY),'No default: catalog order applies');
assert(isTestimonialSettingKey('testimonialItem.q1')&&isTestimonialSettingKey('testimonialOrder.q1')&&!isTestimonialSettingKey('testimonialStyle'));

const [a,b,c]=blocks;
assert.deepEqual(orderTestimonials([a,b,c],{[c.id]:0,[a.id]:1}).map(x=>x.id),[c.id,a.id,b.id],'Ranked testimonials lead, unranked follow in catalog order');

// DOM sync: reorders figures, puts visible ones first for :nth-child rhythm, hides unchecked ones, and marks first visible as featured.
{
 const makeFigure=id=>{
  const classes=new Set();
  return {dataset:{testimonialId:id},hidden:false,classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name),remove:name=>classes.delete(name),has:name=>classes.has(name)}};
 };
 let children=[makeFigure(a.id),makeFigure(b.id),makeFigure(c.id)];
 const grid={querySelectorAll:()=>children,append:(...next)=>{children=next;}};
 const root={querySelectorAll:()=>[grid]};
 applyTestimonialSelection(root,{visible:{[c.id]:false},order:rankFromIds([c.id,b.id,a.id])});
 assert.deepEqual(children.map(el=>el.dataset.testimonialId),[b.id,a.id,c.id],'Visible figures lead in rank order; hidden ones trail');
 assert.equal(children[0].hidden,false);
 assert.equal(children[0].classList.has('is-featured'),true,'First visible testimonial becomes featured');
 assert.equal(children[1].hidden,false);
 assert.equal(children[1].classList.has('is-featured'),false);
 assert.equal(children[2].hidden,true,'Unchecked testimonial is hidden');
 assert.equal(children[2].classList.has('is-featured'),false,'Hidden testimonial is not featured');
}
const css=await readFile(new URL('home-sections.css',dist),'utf8');
assert(css.includes('.home-testimonial[hidden]{display:none}'),'Hidden testimonial overrides flex display');

// Panel placement in Content › Testimonials.
const index=await readFile(new URL('index.html',dist),'utf8');
const contentTab=index.slice(index.indexOf('id="settingsPanelContent"'),index.indexOf('id="settingsPanelStructure"'));
const section=contentTab.slice(contentTab.indexOf('<summary>Testimonials</summary>'));
assert(section.length<contentTab.length,'Content tab has a Testimonials group');
assert(section.slice(0,section.indexOf('</details>')).includes('id="testimonialList"'),'#testimonialList sits in Content › Testimonials');

// Export and import round-trip through settingsSchema.
{
 const input=id=>({id:'',type:'checkbox',checked:id!==b.id,dataset:{testimonialControl:id},tagName:'INPUT',min:'',max:'',getAttribute:()=>null});
 const inputs=blocks.map(block=>input(block.id));
 const panel={querySelectorAll:selector=>selector.includes('data-testimonial-control')?inputs:selector.includes('data-portfolio-project-control')?[]:inputs};
 const root={querySelector:()=>null,documentElement:{dataset:{}}};
 const schema=new Map([...settingsSchema(panel,root)].filter(([key])=>isTestimonialSettingKey(key)));
 assert.equal(schema.size,blocks.length*2,'A visibility switch and a rank per testimonial');
 const exported=exportSettings(schema,memory([]));
 assert.equal(exported.settings['testimonialItem.'+b.id],false);
 assert.equal(exported.settings['testimonialOrder.'+a.id],0);
 const storage=memory([]);
 importSettings(parseSettings(JSON.stringify(exported),schema),schema,storage);
 assert.equal(readTestimonialsVisible(storage)[b.id],false,'Imported profile hides the unchecked testimonial');
 assert.deepEqual(readTestimonialsOrder(storage),rankFromIds(blocks.map(block=>block.id)),'Imported profile restores testimonial order');
}

console.log('Testimonial settings passed: unique ids, markup, storage, order, DOM visibility/featured sync, panel placement, and export/import.');
