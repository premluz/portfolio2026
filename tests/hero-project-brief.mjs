import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {heroProjectBriefMarkup,READ_CASE_STUDY,GLANCE_TITLE} from '../dist/hero-project-brief.js';
import {contentModel} from '../dist/content/model.js';
import {catalog} from '../dist/content/catalog.js';
import {heroProjectScenes} from '../dist/exploded-scenes.js';

const doc={id:'demo',category:'Label <x>',pageTitle:'Headline',title:'Card title',intro:'Sentence.',disciplines:['A','B'],glance:[{label:'Role',value:'Sole "designer"'},{label:'Result',value:'2×'}],prototype:{label:'Try demo',url:'https://example.test/?a=1&b=2'}};
const markup=heroProjectBriefMarkup(doc);
assert.match(markup,/Label &lt;x&gt;/,'The label is the escaped category');
assert.match(markup,/<h3 class="hero-project-headline">Headline<\/h3>/,'The headline is pageTitle, not the card title');
assert.match(markup,/<p class="hero-project-intro">Sentence\.<\/p>/);
assert.match(markup,/<span>A<\/span><span>B<\/span>/,'Tags come from disciplines');
assert.match(markup,/data-media-focus="prototype" data-prototype-url="https:\/\/example\.test\/\?a=1&amp;b=2" data-prototype-title="Try demo">Try demo</,'The prototype button uses its own label');
assert.match(markup,new RegExp(`href="#demo">${READ_CASE_STUDY}</a>`),'Every brief links to its case study');
assert.match(markup,new RegExp(`aria-labelledby="hero-demo-glance"><p class="hero-project-glance-title text-eyebrow" id="hero-demo-glance">${GLANCE_TITLE}`));
assert.equal((markup.match(/class="hero-project-fact"/g)||[]).length,2);
assert.match(markup,/<dd>Sole &quot;designer&quot;<\/dd>/);
assert(!/style=/.test(markup),'No inline styles in markup');

{const bare=heroProjectBriefMarkup({id:'bare',title:'Fallback'});
 assert.match(bare,/hero-project-headline">Fallback</,'Without pageTitle the card title stands in');
 assert(!bare.includes('data-media-focus'),'Without a prototype URL there is no button');
 assert(!bare.includes('hero-project-glance'),'Without glance facts there is no panel');
 assert(!bare.includes('hero-project-tags'));}

// Schema: glance holds at most three label/value pairs, nothing else.
const withGlance=glance=>{const c=structuredClone(catalog);c.documents.find(d=>d.id==='merlin').glance=glance;return contentModel.validate(c);};
assert.notDeepEqual(withGlance(Array.from({length:4},()=>({label:'L',value:'V'}))),[],'Four facts are rejected');
assert.notDeepEqual(withGlance([{label:'L'}]),[],'A fact needs a value');
assert.notDeepEqual(withGlance([{label:'L',value:'V',extra:'x'}]),[],'A fact has only label and value');

// Every shown hero project carries the brief's copy in both content sets.
for(const file of ['catalog','catalog2']){
 const set=(await import(`../dist/content/${file}.js`)).catalog;
 for(const id of heroProjectScenes){
  const project=set.documents.find(d=>d.id===id)??catalog.documents.find(d=>d.id===id);
  assert.equal(project.glance?.length,3,`${file}/${id} has three glance facts`);
  for(const key of ['category','pageTitle','intro'])assert(project[key],`${file}/${id} has ${key}`);
 }
}

const css=await readFile(new URL('../dist/exploded-view.css',import.meta.url),'utf8');
assert.match(css,/\.exploded-view-stage\{[^}]*height:100vh/,'The stage, not the section, is one viewport tall, so the brief sits below it');
