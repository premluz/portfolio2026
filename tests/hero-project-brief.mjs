import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {heroProjectBriefMarkup,heroProjectLeadMarkup,heroProjectHeadBarMarkup,heroProjectImpactMarkup,READ_CASE_STUDY,GLANCE_TITLE} from '../dist/hero-project-brief.js';
import {contentModel,GLANCE_MAX,IMPACT_METRICS_MAX} from '../dist/content/model.js';
import {catalog} from '../dist/content/catalog.js';
import {heroProjectScenes} from '../dist/exploded-scenes.js';

const doc={id:'demo',category:'Label <x>',pageTitle:'Headline',title:'Card title',intro:'Sentence.',disciplines:['A','B'],glance:[{label:'Role',value:'Sole "designer"'},{label:'Result',value:'2×'}],outcomes:[{id:'plain',claim:'No number'},{id:'lead',metric:'25M+',claim:'Customers <served>'}],prototype:{label:'Try demo',url:'https://example.test/?a=1&b=2'}};
const markup=heroProjectBriefMarkup(doc);
assert.match(markup,/Label &lt;x&gt;/,'The label is the escaped category');
assert.match(markup,/<h3 class="hero-project-headline">Headline<\/h3>/,'The headline is pageTitle, not the card title');
assert.match(markup,/<p class="hero-project-intro">Sentence\.<\/p>/);
assert.match(markup,/<span>A<\/span><span>B<\/span>/,'Tags come from disciplines');
assert.match(markup,/data-media-focus="prototype" data-prototype-url="https:\/\/example\.test\/\?a=1&amp;b=2" data-prototype-title="Try demo">Try demo</,'The prototype button uses its own label');
assert.match(markup,new RegExp(`href="#demo">${READ_CASE_STUDY}</a>`),'Every brief links to its case study');
assert.match(markup,new RegExp(`<aside class="hero-project-glance" aria-label="${GLANCE_TITLE}"><p class="hero-project-metric">`),'The panel is named for screen readers and opens on the metric, no visible title');
assert(!markup.includes('hero-project-glance-title'),'No visible glance title');
assert.equal((markup.match(/class="hero-project-fact"/g)||[]).length,2);
assert.match(markup,/<dd>Sole &quot;designer&quot;<\/dd>/);
assert.match(markup,/<strong class="hero-project-metric-value">25M\+<\/strong><span class="hero-project-metric-claim">Customers &lt;served&gt;<\/span>/,'The lead metric is the first outcome with a metric, escaped');
assert(markup.indexOf('hero-project-metric')<markup.indexOf('hero-project-fact'),'The metric sits above the facts');
assert(!/style=/.test(markup),'No inline styles in markup');
{const locked=heroProjectBriefMarkup(doc,{readMore:false});
 assert(!locked.includes('hero-project-read')&&!locked.includes(READ_CASE_STUDY),'Click-through off drops Read more');
 assert(locked.includes('data-media-focus="prototype"'),'The prototype button stays');
 assert(!heroProjectBriefMarkup({id:'bare',title:'T'},{readMore:false}).includes('hero-project-actions'),'No empty actions row');}

{const bare=heroProjectBriefMarkup({id:'bare',title:'Fallback'});
 assert.match(bare,/hero-project-headline">Fallback</,'Without pageTitle the card title stands in');
 assert(!bare.includes('data-media-focus'),'Without a prototype URL there is no button');
 assert(!bare.includes('hero-project-glance'),'Without glance facts there is no panel');
 assert(!bare.includes('hero-project-tags'));}

// Hero project lead & head bar: editorial layout uses `doc.title` (not `heroSentence`) in the subtitle bar and `doc.disciplines` directly.
{const lead=heroProjectLeadMarkup({...doc,heroTitle:'Short <t>',heroSentence:'One & only.'});
 assert.match(lead,/<span class="exploded-view-lead-title">Short &lt;t&gt;<\/span><span class="exploded-view-lead-sentence">One &amp; only\.<\/span><span class="hero-project-tags text-eyebrow"><span>A<\/span><span>B<\/span><\/span>/);
 assert(!/<(p|div|h\d)[ >]/.test(lead),'No block elements inside the link');
 const bar=heroProjectHeadBarMarkup({...doc,heroSentence:'Wrong sentence'});
 assert.match(bar,/<p class="exploded-view-head-subtitle">Card title<\/p>/,'Head bar uses doc.title, not heroSentence or pageTitle');
 assert(!bar.includes('Wrong sentence')&&!bar.includes('Headline')&&!bar.includes('data-has-impact'));
 assert.equal(heroProjectImpactMarkup({}),'','Zero impact metrics renders nothing');
 const withImpact=heroProjectHeadBarMarkup({...doc,impactMetrics:[{value:'432%',label:'Growth'},{value:'70%',label:'Chat sales'},{value:'98%',label:'Resolution'}]});
 assert.match(withImpact,/data-has-impact="true"/);
 assert.match(withImpact,/data-count="3"/);
 assert.match(withImpact,/<strong class="exploded-view-impact-value">432%<\/strong><span class="exploded-view-impact-label">Growth<\/span>/);}

// Schema: glance holds at most GLANCE_MAX label/value pairs, nothing else.
const withGlance=glance=>{const c=structuredClone(catalog);c.documents.find(d=>d.id==='merlin').glance=glance;return contentModel.validate(c);};
assert.deepEqual(withGlance(Array.from({length:GLANCE_MAX},()=>({label:'L',value:'V'}))),[],'Up to the cap is accepted');
assert.notDeepEqual(withGlance(Array.from({length:GLANCE_MAX+1},()=>({label:'L',value:'V'}))),[],'One past the cap is rejected');
assert.notDeepEqual(withGlance([{label:'L'}]),[],'A fact needs a value');
assert.notDeepEqual(withGlance([{label:'L',value:'V',extra:'x'}]),[],'A fact has only label and value');
const withImpactMetrics=impactMetrics=>{const c=structuredClone(catalog);c.documents.find(d=>d.id==='merlin').impactMetrics=impactMetrics;return contentModel.validate(c);};
assert.deepEqual(withImpactMetrics([]),[],'Zero impact metrics is valid');
assert.deepEqual(withImpactMetrics(Array.from({length:IMPACT_METRICS_MAX},()=>({value:'10×',label:'Faster'}))),[],'Up to 4 impact metrics is valid');
assert.notDeepEqual(withImpactMetrics(Array.from({length:IMPACT_METRICS_MAX+1},()=>({value:'10×',label:'Faster'}))),[],'More than 4 impact metrics is rejected');

// Every shown hero project carries the brief's copy in both content sets.
for(const file of ['catalog','catalog2']){
 const set=(await import(`../dist/content/${file}.js`)).catalog;
 for(const id of heroProjectScenes){
  const project=set.documents.find(d=>d.id===id)??catalog.documents.find(d=>d.id===id);
  assert(project.glance?.length>=2,`${file}/${id} has glance facts`);
  assert(project.outcomes?.some(o=>o.metric),`${file}/${id} has a lead metric`);
  for(const key of ['category','pageTitle','intro','heroTitle','heroSentence'])assert(project[key],`${file}/${id} has ${key}`);
 }
}

const css=await readFile(new URL('../dist/exploded-view.css',import.meta.url),'utf8');
assert.match(css,/\.exploded-view-stage\{[^}]*height:var\(--exploded-stage-height\)/,'The stage, not the section, is one viewport tall, so the brief sits below it');
assert.match(css,/\.exploded-view-lead\{display:none\}/,'The lead is hidden while the setting is off');
assert.match(css,/:root\[data-hero-project-lead="on"\] \.hero-project-brief \.hero-project-tags\{display:none\}/,'With the lead on, the brief drops its tags');
assert.match(css,/:root\[data-hero-project-lead="on"\] \.exploded-view-head\{position:relative;/,'With the lead on, the head sits in the flow above the scene instead of over it');
assert.match(css,/:root\[data-hero-project-lead="on"\] :is\(\.exploded-view-scene,\.exploded-view-ghost\)\{top:calc\(100% - var\(--exploded-scene-area\) \+ var\(--exploded-scene-center,/,'The scene sits at the measured centre below the head');
assert.match(css,/\.exploded-view-head-actions\{display:none\}/,'Stage actions stay hidden in the default layout');
assert.match(css,/:root\[data-hero-project-layout="split"\] \.exploded-view-stage\{display:grid;/,'Split layout puts copy and interface side by side');
assert.match(css,/:root\[data-hero-project-layout="editorial"\] \.exploded-view-head-bar\{display:flex;/,'Editorial layout places doc.title and actions on one bar above the interface');
assert.match(css,/:root:is\(\[data-hero-project-layout="split"\],\[data-hero-project-layout="editorial"\]\) \.exploded-view-head-actions\{display:flex;/,'Split and editorial layouts show the prototype and Read more actions');
assert.match(css,/:root\[data-hero-project-brief="off"\] \.hero-project-brief\{display:none\}/,'Unticking Hero project details hides the brief under the exploded view');
const stageSource=await readFile(new URL('../dist/exploded-stage.js',import.meta.url),'utf8');
assert.match(stageSource,/height:this\.stage\.clientHeight-this\.offset/,'The scene is sized from the area below an in-flow head');
const tokens=await readFile(new URL('../dist/tokens.css',import.meta.url),'utf8');
assert.match(tokens,/--exploded-stage-height: 100vh;/,'Above phone width the stage is one viewport tall');
