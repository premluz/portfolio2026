import assert from 'node:assert/strict';
import {HOME_SECTION_DEFAULTS,readHomeSections,initHomeSectionSettings} from '../dist/home-sections.js';
import {homeOverview2Markup} from '../dist/home-overview.js';
import {homeApproachMarkup} from '../dist/home-approach.js';
import {homeServicesMarkup,servicesMarkup} from '../dist/home-services.js';
import {homeTestimonialsMarkup,testimonialsMarkup} from '../dist/home-testimonials.js';
import {homeMarkup} from '../dist/home-layout.js';
import {content} from '../dist/content/local.js';
import {cards} from '../dist/documents.js';

let saved=null;
const storage={getItem:()=>saved,setItem:(key,value)=>{assert.equal(key,'prem-home-content');saved=value;}};
assert.deepEqual(readHomeSections(storage),HOME_SECTION_DEFAULTS);
saved='{broken';assert.deepEqual(readHomeSections(storage),HOME_SECTION_DEFAULTS);
saved=JSON.stringify({about:false,experience:'false',services:0,unknown:false});
assert.deepEqual(readHomeSections(storage),{heading:true,available:true,strapline:false,logos:false,overview:false,'overview-2':false,approach:true,services:true,about:false,'about-timeline':true,experience:true,'side-projects':true,testimonials:true,writing:true});
assert.deepEqual(readHomeSections({getItem(){throw new Error('Unavailable storage');}}),HOME_SECTION_DEFAULTS);
saved=null;

const nodes=Object.fromEntries(Object.keys(HOME_SECTION_DEFAULTS).map(id=>[id,{dataset:{homeSection:id},hidden:false}]));
const group={hidden:false,querySelectorAll:()=>[nodes.about,nodes['about-timeline'],nodes.experience]};
const root={querySelectorAll:()=>Object.values(nodes),querySelector:()=>group};
const controls=Object.fromEntries(Object.keys(HOME_SECTION_DEFAULTS).map(id=>[id,{dataset:{homeSectionControl:id},checked:false,addEventListener(type,listener){this[type]=listener;}}]));
const panel={querySelectorAll:selector=>selector==='[data-home-section-control]'?Object.values(controls):[]};
let changes=0,allowed=true;
const controller=initHomeSectionSettings(panel,{storage,getRoot:()=>root,canChange:()=>allowed,onChange:()=>changes++});
assert(Object.values(controls).every(input=>input.checked===HOME_SECTION_DEFAULTS[input.dataset.homeSectionControl]));
controls.about.checked=false;controls.about.change();
assert(nodes.about.hidden);assert(!nodes.experience.hidden);assert(!group.hidden,'Experience can remain visible when About is hidden');
assert(!nodes.services.hidden);assert(!nodes.testimonials.hidden);
controls.experience.checked=false;controls.experience.change();assert(!group.hidden,'An enabled timeline keeps the About group visible');
controls['about-timeline'].checked=false;controls['about-timeline'].change();assert(group.hidden,'An empty About group leaves no section or spacing behind');
controls.services.checked=false;controls.services.change();assert(nodes.services.hidden);
assert.equal(changes,4);assert.equal(root.querySelectorAll().find(node=>node.dataset.homeSection==='services'),nodes.services,'Toggles preserve the existing DOM instead of rebuilding the portfolio canvas');
assert.deepEqual(readHomeSections(storage),controller.value,'Choices survive a new browser page');
allowed=false;controls.testimonials.checked=false;controls.testimonials.change();
assert(controls.testimonials.checked);assert(!nodes.testimonials.hidden);assert.equal(changes,4,'A transition in progress cannot be disturbed by a settings change');
allowed=true;controls.experience.checked=true;controls.experience.change();assert(!group.hidden);assert(!nodes.experience.hidden);assert(nodes.about.hidden);
const inaccessible={getItem(){throw new Error('Denied');},setItem(){throw new Error('Denied');}};
const local=initHomeSectionSettings(panel,{storage:inaccessible,getRoot:()=>root});
controls.services.checked=false;controls.services.change();assert.equal(local.value.services,false,'Settings still work when persistence is unavailable');

assert.equal((homeApproachMarkup().match(/<article>/g)||[]).length,5);
assert(homeApproachMarkup().includes('How I work'));
assert(homeApproachMarkup().includes('Change course when the evidence does.'),'How I work keeps the authored change principle');
const approach=content.get('home-approach');assert.equal(approach.blocks.find(block=>block.type==='text').paragraphs.length,2);assert.equal((homeApproachMarkup().split('</div>')[0].match(/<p>/g)||[]).length,2,'The structured introduction renders as two separate paragraphs');assert.deepEqual(approach.blocks.filter(block=>block.type==='info-card').map(block=>block.title),['First principles','Define the model','Own the outcome','Adapt to change','Ship fast']);
const services=content.get('home-services'),quotes=content.get('home-testimonials');
assert.equal(services.type,'component');assert.equal(quotes.type,'component');
const serviceHTML=homeServicesMarkup(),quoteHTML=homeTestimonialsMarkup();
assert.equal((serviceHTML.match(/<article /g)||[]).length,6);for(const title of ['Interim design lead','Hiring','Coaching'])assert(!serviceHTML.includes('>'+title+'<'),title+' is hidden from Services');
const serviceArt=Object.fromEntries([...serviceHTML.matchAll(/<article class="home-service-card">(<svg[\s\S]*?<\/svg>)<h3>([^<]+)<\/h3>/g)].map(m=>[m[2],m[1]]));
assert.equal(Object.keys(serviceArt).length,6,'Every visible service card has its illustration');
for(const [title,svg] of Object.entries(serviceArt))assert(/<g class="service-move" data-step="\d+" transform="translate\(-?\d+ -?\d+\)">/.test(svg),title+' has parts that move on card hover');
for(const title of ['Product design','Web design','Design systems'])assert(!serviceArt[title].includes('service-dashed'),title+' has no dotted lines');
assert.equal((serviceArt['Product design'].match(/service-accent/g)||[]).length,1,'Product design has one dark module');
assert.equal((serviceHTML.match(/<svg /g)||[]).length,8);
assert.equal((quoteHTML.match(/<blockquote>/g)||[]).length,4);assert.equal((quoteHTML.match(/<figcaption>/g)||[]).length,4);
assert((await (await import('node:fs/promises')).readFile(new URL('../dist/home-sections.css',import.meta.url),'utf8')).includes('font-size:var(--font-size-body);font-weight:var(--font-weight-body);line-height:var(--line-height-body)'),'Testimonials use the site body typography');
const sectionStyles=await (await import('node:fs/promises')).readFile(new URL('../dist/home-sections.css',import.meta.url),'utf8');
assert(sectionStyles.includes('.home-approach{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))')&&sectionStyles.includes('.home-approach-intro h2{grid-column:1 / -1')&&sectionStyles.includes('.home-approach-intro>p{grid-column:calc(2 * var(--content-column-start) - 1) / span 3;')&&sectionStyles.includes('.home-approach-intro>p+p{grid-column:calc(2 * var(--content-column-start) - 1) / span 3}')&&sectionStyles.includes('.home-approach-principles{grid-column:calc(2 * var(--content-column-start) - 1) / span 3'),'How I work uses the same first-column-aware half-width track as About and Experience');
assert(sectionStyles.includes('.home-approach-principles h3{display:inline;margin:0 var(--space-2) 0 0;font-size:var(--font-size-body)'),'Role labels use body type with the compact title gap');
assert(sectionStyles.includes('.home-approach-intro{grid-column:1 / -1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));column-gap:var(--space-6);row-gap:var(--space-6);min-width:0}')&&sectionStyles.includes('.home-approach-intro h2{grid-column:1 / -1;margin:0;')&&sectionStyles.includes('.home-approach-intro>p:empty{display:none}')&&sectionStyles.includes('.home-approach-principles{display:grid;gap:var(--space-6);margin-top:var(--space-6)}')&&sectionStyles.includes('.home-approach-principles p{display:inline;font-size:var(--font-size-body);font-weight:var(--font-weight-body);line-height:var(--line-height-body);letter-spacing:var(--letter-spacing-body);color:var(--eyebrow-ink)}'),'How I work removes empty intro rows and uses one standard title-to-content gap');
assert(sectionStyles.includes('.home-testimonial figcaption{display:flex;flex-direction:column;gap:var(--space-1);font-size:var(--font-size-body);font-weight:var(--font-weight-body);line-height:var(--line-height-body);letter-spacing:var(--letter-spacing-body)}')&&sectionStyles.includes('.testimonial-author{color:var(--eyebrow-ink)}.testimonial-role{font-size:var(--font-size-body);color:var(--eyebrow-ink)}'),'Testimonial attribution uses body typography and secondary color');
assert(sectionStyles.includes('.home-testimonials{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))')&&sectionStyles.includes('.home-testimonials>h2{grid-column:1/-1}')&&sectionStyles.includes('.home-testimonials-grid{grid-column:1 / -1}'),'Testimonial heading and the irregular card grid both span the selected content width');
assert(sectionStyles.includes('.home-testimonials-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));--testimonial-gap:var(--space-6);column-gap:0;row-gap:var(--testimonial-gap);min-width:0;width:auto;max-width:100%}')&&sectionStyles.includes('column-gap:var(--space-6);min-width:0}'),'Testimonial grid stays within the selected page content width');
assert(sectionStyles.includes('.home-testimonial:nth-child(4n+1),.home-testimonial:nth-child(4n){grid-column:span 7}')&&sectionStyles.includes('.home-testimonial{grid-column:span 5'),'Testimonial cards keep their nested irregular two-column rhythm');
for(const name of ['Paul Wilsher','Matt Bindoff','Santiago Jaramillo','Beatriz Lopez Mencia'])assert(quoteHTML.includes(name));
for(const block of quotes.blocks)assert(quotes.evidence.some(e=>block.evidenceIds.includes(e.id)&&e.text===block.text),'Every displayed quote retains its supplied evidence');
assert(!/Derek|Christine Fernandez|Mick Gow/.test(quoteHTML),'Reference layout does not introduce testimonials about someone else');
for(const layout of ['regular','masonry']){
 const html=homeMarkup(cards,layout);
 assert(html.indexOf('data-home-product-text')>html.indexOf('class="home-hero"')&&html.indexOf('data-home-product-text')<html.indexOf('data-home-section="approach"')&&html.indexOf('data-gallery')<html.indexOf('data-home-section="approach"'),'All project displays follow the hero before the role-shift section');
 assert(html.indexOf('data-home-section="about"')<html.indexOf('data-home-section="approach"'),'About appears before How I work on Home');
 const order=['about','approach','experience','side-projects','services','writing','testimonials'].map(id=>html.indexOf(`data-home-section="${id}"`));
 assert(order.every(index=>index>=0));assert.deepEqual(order,[...order].sort((a,b)=>a-b),'About, How I work, Experience, Side projects, Services, Writing and Testimonials keep their authored order');
}
const unsafeService=structuredClone(services);unsafeService.blocks[0].title='<script>bad</script>';
assert(homeServicesMarkup(unsafeService).includes('&lt;script&gt;'));assert(!homeServicesMarkup(unsafeService).includes('<script>'));
const unsafeQuote=structuredClone(quotes);unsafeQuote.blocks[0].text='<img onerror=bad>';
assert(homeTestimonialsMarkup(unsafeQuote).includes('&lt;img'));assert(!homeTestimonialsMarkup(unsafeQuote).includes('<img'));
console.log('Home sections passed: independent live toggles, persistence, storage denial, transition guards, empty-group collapse, six services, attributed quotes, order and safe content.');

assert(servicesMarkup(services,{id:'reused-services',layout:'carousel'}).includes('data-card-rail-mode="carousel"'));
assert(!servicesMarkup(services,{id:'reused-services'}).includes('data-home-section='),'Standalone Services has no homepage dependency');
assert(testimonialsMarkup(quotes,{id:'reused-quotes',cardBackground:false}).includes('data-card-background="false"'));
assert(!testimonialsMarkup(quotes,{id:'reused-quotes'}).includes('data-home-section='),'Standalone Testimonials has no homepage dependency');
{const css=await (await import('node:fs/promises')).readFile(new URL('../dist/home-sections.css',import.meta.url),'utf8');
 assert(css.includes('--home-content-card-min-height:calc('),'The service card height is a token');
 assert(css.includes('grid-auto-columns:var(--service-card-width)'),'The carousel uses the width the token is built from');
 assert(css.includes('min-height:var(--home-content-card-min-height)}'),'Testimonial cards take that minimum, content at the top'); assert(css.includes('[data-card-background="false"][data-headings="true"] .home-testimonial blockquote p{max-width:var(--measure-heading);font-size:var(--heading-article-size)'),'The headings style sets the quote at the section heading size'); assert(css.includes('.home-testimonials[data-card-background="true"][data-featured="false"] .home-testimonial.is-featured{background:var(--card-surface)'),'The all-grey override only applies to cards, so it cannot paint a card behind plain quotes'); assert(css.includes('.home-testimonials[data-heading="false"]>h2{display:none}'),'The Testimonials heading can be hidden'); assert(css.includes('[data-headings="true"] .home-testimonials-grid{grid-template-columns:minmax(0,1fr);--testimonial-gap:var(--space-page-rhythm-sm)}'),'Headings-style quotes sit closer together than the card layouts');}

{const html=homeOverview2Markup();
 assert(html.includes('data-home-section="overview-2"'),'At a glance 2 exposes its own home section toggle');
 assert.equal((html.match(/class="home-overview-2-column"/g)||[]).length,3,'At a glance 2 renders three columns');
 for(const logo of ['Vodafone.svg','Kingfisher.svg','TheBodyShop.svg','GalaChain.svg'])assert(html.includes(`assets/logos/${logo}`),`Column 1 includes ${logo}`);
 for(const id of ['merlin','bastion','rios','porter'])assert(html.includes(`data-context-id="${id}"`),`Column 2 placeholder icon triggers ${id} contextual popover`);}
