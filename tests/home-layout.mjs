import assert from 'node:assert/strict';
import {HomeLayout,homeMarkup,homeProductText} from '../dist/home-layout.js';
import {cards as allCards} from '../dist/documents.js';
const cards=allCards.filter(doc=>!doc.listOnly);
import {flipPose,masonryRows} from '../dist/placement.js';
import {TransitionControl} from '../dist/transition-control.js';
import {contentBlocks} from '../dist/content-blocks.js';
import {content} from '../dist/content/local.js';
// Read from the catalog so editing the homepage copy never breaks layout tests.
// Highlights wrap words in tags, so the description is compared as visible text.
const visible=html=>html.replace(/<[^>]+>/g,'').replace(/\s+/g,' ');
const authoredDescription=content.get('home').blocks.find(block=>block.id==='home-description').paragraphs[0].split(' ').slice(0,6).join(' ');
for(const offset of [-100,-1,-.18,0,.18,1,100]){
 const pose=flipPose(offset);assert(Math.abs(pose.angle)<=76);assert(pose.scale>=.76&&pose.scale<=1);assert(pose.opacity>=.18-1e-10&&pose.opacity<=1);
 if(Math.abs(offset)<=.18)assert(pose.angle===0,'Spotlight must be face-on for the liquid handoff');
 assert(pose.angle===-flipPose(-offset).angle);assert.equal(flipPose(offset,true).angle,0);
}
assert(masonryRows(650)*8>=650+28);
const classes=()=>{const values=new Set();return {values,add:v=>values.add(v),remove:v=>values.delete(v),toggle:(v,on)=>on?values.add(v):values.delete(v)};};
const style=()=>({setProperty(key,value){this[key]=String(value);},getPropertyValue(key){return this[key]||'';},removeProperty(key){delete this[key];}});
const gallery={children:[],clientWidth:1200,style:style(),dataset:{},append(slot){if(slot.parentNode)slot.parentNode.children=slot.parentNode.children.filter(n=>n!==slot);this.children.push(slot);slot.parentNode=this;}};
const information={...gallery,children:[],style:style(),dataset:{}};
let animations=[],observers=[],frameId=0;const pending=new Map(),listeners=new Map();
const textProducts={hidden:true},productGallery={hidden:true},homeWork={hidden:false},page={dataset:{}};
const heroAbout={dataset:{heroCombinedContent:'false'}},root={classList:classes(),querySelector(selector){return {'.homepage-layout':page,'[data-home-product-gallery]':productGallery,'[data-home-product-text]':textProducts,'.home-work':homeWork,'[data-gallery]':gallery,'[data-information]':information,'[data-hero-title]':title,'[data-hero-copy]':description,'.hero-about':heroAbout}[selector];},querySelectorAll(selector){return {'[data-slot]':slots,'[data-spotlight]':dots,'[data-layout]':formats}[selector]||[];}};
const title={textContent:'Hey, I’m Prem. Builder turned designer.'},description={textContent:'',innerHTML:'<p>Original introduction</p>',replaceChildren(...nodes){this.textContent=nodes.map(node=>node.textContent).join('');this.innerHTML=nodes.map(node=>'<p>'+node.textContent+'</p>').join('');}};
const buttons=data=>({dataset:data,classList:classes(),attributes:{},setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];}});
const portfolioCount=cards.filter(doc=>!doc.body).length,informationCount=cards.length-portfolioCount;
const dots=cards.map(doc=>buttons({spotlight:doc.id})),formats=['regular','masonry'].map(layout=>buttons({layout}));
const slots=cards.map((doc,index)=>{
 // Sizes a landscape card's image expansion reads: a 580px card whose image sits inside its 42px side padding.
 const copy={offsetHeight:96},visual={offsetWidth:496};
 const element={dataset:{card:doc.id},clientWidth:580,offsetHeight:index%2?650:638,canvas:{identity:doc.id},querySelector:selector=>selector==='.card-copy'?copy:visual};
 const carrier={style:style(),animate(frames,options){let resolve;const animation={frames,options,playState:'running',finished:new Promise(r=>resolve=r),reverse(){this.playState='running';},cancel(){this.playState='idle';},finish(){this.playState='finished';resolve();}};animations.push(animation);return animation;}};
 const slot={dataset:{slot:doc.id},style:style(),firstElementChild:carrier,querySelector:()=>element,getBoundingClientRect(){const i=gallery.children.indexOf(this);return {top:202+Math.max(0,i)*585-scrollY,height:585,width:580,left:730};}};
 (doc.body?information:gallery).append(slot);return slot;
});
Object.assign(globalThis,{innerWidth:1440,innerHeight:900,scrollY:0,document:{documentElement:{},createElement:()=>({textContent:''})},window:{scrollTo({top}){globalThis.scrollY=top;}},getComputedStyle:node=>({transform:node.style?.transform||'none',opacity:node.style?.opacity||'1',columnGap:'28px',paddingTop:'42px',paddingBottom:'28px',paddingLeft:'42px',paddingRight:'42px',marginTop:'28px',position:'relative',getPropertyValue:key=>key==='--image-frame-regular-aspect'?'8 / 5':key==='--header-height'?'112px':'0px'}),requestAnimationFrame:cb=>{pending.set(++frameId,cb);return frameId;},cancelAnimationFrame:id=>pending.delete(id),addEventListener:(type,fn)=>listeners.set(fn,type),removeEventListener:(_type,fn)=>listeners.delete(fn),ResizeObserver:class{constructor(callback){this.callback=callback;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}}});
const original=slots.map(slot=>({slot,carrier:slot.firstElementChild,element:slot.querySelector(),canvas:slot.querySelector().canvas}));
const layout=new HomeLayout(root,cards);
assert.equal(gallery.children.length,portfolioCount);assert.equal(information.children.length,informationCount);assert.equal(gallery.dataset.columns,2);assert.equal(gallery.dataset.layout,'masonry');
assert.equal(gallery.dataset.copyLayout,'multiple');assert(gallery.children.every(slot=>slot.querySelector().dataset.cardCopyPosition==='top'&&slot.querySelector().dataset.copyHover==='false'));
layout.apply({columns:1,oneColumnPosition:'alternating'});
assert.deepEqual(gallery.children.map(slot=>slot.querySelector().dataset.cardCopyPosition),gallery.children.map((_,index)=>index%2?'right':'left'),'Alternating follows the project order');
assert.equal(gallery.dataset.copyLayout,'single');assert(gallery.children.every(slot=>slot.querySelector().dataset.copyHover==='false'),'Hover copy is scoped to multi-column grids');
layout.apply({layout:'regular',columns:1,oneColumnPosition:'bottom'});
assert(gallery.children.every(slot=>slot.querySelector().dataset.cardCopyPosition==='bottom'),'Regular and Masonry share the card composition');
layout.apply({layout:'masonry',columns:1,oneColumnPosition:'right'});
assert(gallery.children.every(slot=>slot.querySelector().dataset.cardCopyPosition==='right'),'A side position applies to every project');
layout.apply({layout:'regular',columns:3,multiColumnPosition:'bottom',showCopyOnHover:true});
assert.equal(gallery.dataset.copyLayout,'multiple');assert(gallery.children.every(slot=>slot.querySelector().dataset.cardCopyPosition==='bottom'&&slot.querySelector().dataset.copyHover==='true'),'Multi-column copy placement and hover reveal apply to every project');
layout.setCopyHover(false);assert(gallery.children.every(slot=>slot.querySelector().dataset.copyHover==='false'),'The hover reveal setting updates without rebuilding cards');
layout.apply({layout:'masonry',columns:3,multiColumnPosition:'bottom'});
const checkColumns=columns=>{for(const slot of gallery.children){const [column,span]=slot.style.gridColumn.split(' / span ').map(Number),doc=cards.find(doc=>doc.id===slot.dataset.slot);assert(column>=1&&column+span-1<=columns);assert.equal(span,doc.featured&&columns>=3?2:1);}};
for(const columns of [1,2,3,4]){layout.apply({columns});assert.equal(gallery.dataset.columns,columns);checkColumns(columns);}
layout.apply({layout:'masonry',columns:2});assert.equal(gallery.dataset.masonryRhythm,'false','Two columns use each card’s natural height');assert(slots.every(slot=>slot.style.getPropertyValue('--masonry-card-height')===''));
layout.apply({layout:'masonry',columns:3});assert.equal(gallery.dataset.masonryRhythm,'true','Three columns restore the shared tall-card rhythm');assert(gallery.children.every(slot=>slot.style.getPropertyValue('--masonry-card-height')!==''));
layout.apply({layout:'regular',columns:3});assert.equal(gallery.dataset.layout,'regular');assert(gallery.children.every(slot=>slot.style.gridRow===''&&slot.style.gridColumn===''),'Regular flow leaves row sizing to CSS Grid');assert(formats[0].attributes['aria-pressed']==='true');
layout.apply({layout:'masonry',columns:3});checkColumns(3);assert(formats[1].attributes['aria-pressed']==='true');
const heights=()=>Object.fromEntries(gallery.children.map(slot=>[slot.dataset.slot,parseFloat(slot.style.getPropertyValue('--masonry-card-height'))]));
// Tall (featured) cards span two rows of a short card plus the gap. Galachain is not featured, so it is the short card;
// heights are read after the layout settles and must be numbers (NaN would make every equality pass).
const shortCard='galachain',rhythm=values=>{assert(Number.isFinite(values.playstation)&&Number.isFinite(values[shortCard]),'Masonry heights are measured');assert.equal(values.playstation,values['vodafone-iot']);assert.equal(values.playstation,2*values[shortCard]+28);};
layout.flush();let measured=heights();rhythm(measured);
const stable=gallery.children.map(slot=>[slot.style.gridColumn,slot.style.gridRow,slot.style.getPropertyValue('--masonry-card-height')]);layout.flush();assert.deepEqual(gallery.children.map(slot=>[slot.style.gridColumn,slot.style.gridRow,slot.style.getPropertyValue('--masonry-card-height')]),stable,'Repeated observer passes must not grow the fixed heights');
for(const slot of gallery.children)slot.querySelector().dataset.imageMode='bleed';layout.flush();measured=heights();rhythm(measured);for(const slot of gallery.children)slot.querySelector().dataset.imageMode='inset';
globalThis.innerWidth=900;layout.flush();assert.equal(gallery.dataset.columns,2);assert.equal(gallery.dataset.masonryRhythm,'false');checkColumns(2);globalThis.innerWidth=480;layout.flush();assert.equal(gallery.dataset.columns,1,'Mobile must cap the column count');assert.equal(gallery.dataset.masonryRhythm,'false','Single-column cards keep natural heights instead of doubling portrait frames');checkColumns(1);globalThis.innerWidth=1440;
layout.apply({mode:'flip'});assert(root.classList.values.has('home-view-flip'));assert.equal(gallery.children.length,cards.length);assert(information.hidden);
assert.equal(gallery.dataset.masonryRhythm,'false');assert(slots.every(slot=>!slot.style.getPropertyValue('--masonry-card-height')));
layout.focus('thebodyshop');assert.equal(layout.activeId,'thebodyshop');const material=cards.find(doc=>doc.id==='thebodyshop');assert.equal(title.textContent,material.title);assert.equal(description.textContent,material.intro||material.context);
const control=new TransitionControl(),preparing=layout.prepareOpen('galachain',control,1200);control.reverse();animations.at(-1).finish();await preparing;control.complete();
layout.apply({mode:'flat',layout:'masonry'});
assert(root.classList.values.has('home-view-flat'));assert(root.classList.values.has('home-view-split'));assert(!root.classList.values.has('home-view-flip'));
assert.equal(gallery.children.length,cards.length);assert(information.hidden);assert.equal(gallery.dataset.columns,1);
assert(slots.every(slot=>slot.firstElementChild.style.transform===''&&slot.firstElementChild.style.opacity===''),'Flat cards never receive perspective, scale or opacity poses');
assert(slots.every(slot=>slot.querySelector().dataset.cardPresentation==='current'),'Flat uses the existing Current image frames');
layout.focus('thebodyshop');assert.equal(title.textContent,cards.find(doc=>doc.id==='thebodyshop').title);assert.equal(description.textContent,cards.find(doc=>doc.id==='thebodyshop').intro||cards.find(doc=>doc.id==='thebodyshop').context);
globalThis.scrollY=0;layout.flush(true);assert.equal(title.textContent,'Hey, I’m Prem. Builder turned designer.');assert.equal(description.innerHTML,'<p>Original introduction</p>');
layout.focus('tracr');assert.equal(title.textContent,cards.find(doc=>doc.id==='tracr').title);assert.equal(description.textContent,cards.find(doc=>doc.id==='tracr').intro||cards.find(doc=>doc.id==='tracr').context);
layout.apply({mode:'current',layout:'regular',columns:3});
assert.equal(title.textContent,'Hey, I’m Prem. Builder turned designer.');assert.equal(description.innerHTML,'<p>Original introduction</p>');assert.equal(gallery.children.length,portfolioCount);assert.equal(information.children.length,informationCount);assert(!information.hidden);
for(const item of original){assert(slots.includes(item.slot));assert.equal(item.slot.firstElementChild,item.carrier);assert.equal(item.slot.querySelector(),item.element);assert.equal(item.element.canvas,item.canvas);assert.equal(item.element.dataset.cardLayout,'regular');}
layout.setHeroContent('paragraph');assert(visible(description.innerHTML).includes(authoredDescription),'The paragraph hero shows the authored description (as visible text: highlights wrap words in tags)');assert(!description.innerHTML.includes('data-hero-timeline'));assert.equal(heroAbout.dataset.heroCombinedContent,'false');
layout.setHeroContent({timeline:true,description:true});assert(description.innerHTML.includes('data-hero-timeline')&&visible(description.innerHTML).includes(authoredDescription),'Timeline and description toggles can be enabled independently');assert.equal(heroAbout.dataset.heroCombinedContent,'true','Combined hero content state is explicit for its heading spacing');
layout.setHeroContent({timeline:false,description:false});assert.equal(description.innerHTML,'','Both hero content types can be hidden independently');assert.equal(heroAbout.dataset.heroCombinedContent,'false');
layout.apply({mode:'flat'});layout.focus('tracr');layout.setHeroContent('timeline');assert.equal(description.textContent,cards.find(doc=>doc.id==='tracr').intro||cards.find(doc=>doc.id==='tracr').context,'Changing intro format preserves the current project spotlight');
globalThis.scrollY=0;layout.flush(true);assert(description.innerHTML.includes('data-hero-timeline'),'Returning to the intro restores the selected format');
layout.setProductDisplay('carousel');layout.apply({mode:'flip'});assert.equal(layout.mode,'current');assert(homeWork.hidden&&!productGallery.hidden);assert.equal(page.dataset.productDisplay,'carousel');
layout.setProductDisplay('text');layout.apply({mode:'flip'});assert.equal(layout.mode,'current');assert(homeWork.hidden&&productGallery.hidden&&!textProducts.hidden);
layout.setProductDisplay('cards');layout.apply({mode:'flip'});assert.equal(layout.mode,'flip');assert(!homeWork.hidden&&productGallery.hidden);assert(original.every(item=>item.element.canvas===item.canvas),'Switching product display preserves existing grid images');
layout.destroy();assert.equal(listeners.size,0);assert(observers.every(observer=>observer.disconnected));
const markup=homeMarkup(allCards,'masonry');assert.equal((markup.match(/data-slot=/g)||[]).length,portfolioCount);assert(markup.includes('data-hero-title'));assert(markup.includes('data-home-product-gallery')&&markup.includes('data-card-gallery="home-projects"'),'Home includes the reusable circular gallery alongside its retained Cards layout');assert(markup.includes('data-hero-copy'));assert(allCards.filter(card=>card.listOnly).every(card=>!markup.includes(`data-slot="${card.id}"`)),'Text-only (list-only) projects stay out of visual galleries');assert(markup.includes('data-text-project="porter"'),'Text-only R&D projects still appear in the hero list');assert(!markup.includes('spotlight-description'),'Project content replaces the hero rather than adding a second description');assert(!markup.includes('data-layout="regular"'));assert(!markup.includes('data-layout="masonry"'),'Grid arrangement is controlled from development settings');assert.equal((markup.match(/data-document-type="news"/g)||[]).length,0);
for(const columns of [1,2,3,4])assert(contentBlocks([{type:'text',title:'Title',background:'#fff',span:4}],columns).includes(`--block-span:${columns}`));
console.log('Home layouts passed: flat cards, hero replacement and intro restoration, 1–4 columns, responsive cap, stable card/canvas identity, flip focus and description, reversible preparation, cleanup, separate news, and bounded content spans.');

const textMarkup=homeProductText(allCards);assert(textMarkup.includes('Independent and R&amp;D'));assert.equal((textMarkup.match(/data-text-project=/g)||[]).length,10);assert(textMarkup.includes('data-text-project="thebodyshop"'),'The Body Shop appears in the homepage text list');assert(textMarkup.indexOf('data-text-project="thebodyshop"')<textMarkup.indexOf('data-text-project="bastion"')&&textMarkup.indexOf('data-text-project="bastion"')<textMarkup.indexOf('data-text-project="merlin"')&&textMarkup.indexOf('data-text-project="merlin"')<textMarkup.indexOf('data-text-project="porter"'),'Independent projects follow the requested order');assert(!textMarkup.includes('<img'),'Text display has no image dependency');
const textStyles=await (await import('node:fs/promises')).readFile(new URL('../dist/content-widths.css',import.meta.url),'utf8');assert(textStyles.includes('.home-product-text{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:var(--space-6)')&&textStyles.includes('margin-top:var(--space-6)')&&textStyles.includes('.home-product-text-group{grid-column:var(--content-column-start) / span 2'),'Text projects align to the hero rail, and the list starts with the same spacing token as its column gap');assert(textStyles.includes('.home-product-text a>p{margin:var(--space-1) 0 0'),'Project descriptions use the requested compact spacing');assert(textStyles.includes('.home-product-text h2{margin:0 0 var(--space-4);font-size:var(--font-size-caption)'),'Project group labels use the eyebrow scale with space-4 below');
