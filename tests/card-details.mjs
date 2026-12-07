import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {card} from '../dist/card-renderer.js';
import {cards} from '../dist/documents.js';

// Projects carry a status and discipline tags into their card markup (hidden by CSS until Card status or Card details is on).
const tracr=cards.find(item=>item.id==='tracr');
assert.equal(tracr.projectStatus,'Launched');assert.deepEqual(tracr.disciplines,['Design system','Product','Strategy']);
const html=card(tracr,0,'regular',{link:false});
assert(html.includes('<span class="card-status" data-status="launched">Launched</span>'),'Status pill is in the markup');
assert(html.indexOf('card-status')<html.indexOf('card-client')&&html.indexOf('card-client')<html.indexOf('<h3>')&&html.indexOf('project-summary')<html.indexOf('card-tags'),'Order is status, client, title, results, tags');
assert((html.match(/<span>[^<]+<\/span>/g)||[]).some(span=>span==='<span>Design system</span>'),'Each discipline is its own span');
const hostile=card({...tracr,projectStatus:'R&D',disciplines:['<b>x</b>']},0,'regular',{link:false});
assert(hostile.includes('data-status="randd"')&&hostile.includes('&lt;b&gt;x&lt;/b&gt;'),'Status and tags are escaped');
assert(!card({...tracr,projectStatus:undefined,disciplines:[]},0,'regular',{link:false}).match(/card-status|card-tags/),'Missing data renders neither element');
assert(html.includes('<p class="card-tags text-eyebrow">'),'The tag row uses the eyebrow role, not mono');
const detail=(await import('../dist/card-renderer.js')).cardDetail(tracr,'regular');
assert(/<dt class="text-eyebrow">Context<\/dt>/.test(detail),'Detail fact labels use the eyebrow role');
for(const item of cards.filter(entry=>!entry.body&&entry.id!=='about'))assert(item.disciplines.length>0,`${item.id} has disciplines`);

// One gradient class: the About tint and the card results share it, and its colours are tokens in both themes.
const [design,about,tokens,card_css]=await Promise.all(['design-system.css','about-page.css','tokens.css','card-details.css'].map(file=>readFile(new URL('../dist/'+file,import.meta.url),'utf8')));
const eyebrow=(await readFile(new URL('../dist/design-system.css',import.meta.url),'utf8')).match(/\.text-eyebrow\{[^}]*\}/)?.[0]||'';
for(const part of ['--eyebrow-size','--eyebrow-weight','--eyebrow-tracking','--line-height-label','--eyebrow-ink','text-transform:var(--eyebrow-case)'])assert(eyebrow.includes(part),`.text-eyebrow sets ${part}`);
assert(/\.text-gradient,\.about-highlight,body\.card-details[^{]*\.project-summary\{[^}]*linear-gradient\(90deg,var\(--text-gradient-from\),var\(--text-gradient-to\)\)/.test(design),'The gradient is defined once, as .text-gradient');
assert(!/about-highlight\{/.test(about)&&!/--about-highlight/.test(about),'About no longer carries its own copy');
assert((tokens.match(/--text-gradient-from:/g)||[]).length===2&&(tokens.match(/--text-gradient-to:/g)||[]).length===2,'Light and dark values exist');
assert(/body\.card-client-above:not\(\.card-client-hidden\)[^{]*\.card-title-hidden|body\.card-client-above:not\(\.card-client-hidden\) \.project-card\.image-card>\.card-copy>h3>\.card-title-client\{display:none\}/.test(card_css),'Above hides the inline client prefix so it wins over inline');
assert(card_css.includes('body.card-status-shown .project-card.image-card>.card-copy>.card-status{display:inline-flex')&&!/body\.card-details[^{]*\.card-status\{/.test(card_css),'The status pill shows with Card status alone, not Card details');
assert(card_css.includes('body.card-details .project-card.image-card>.card-copy>.card-tags{display:flex')&&card_css.includes('body:is(.card-client-above,.card-status-shown,.card-details) .project-card.image-card>.card-copy{'),'Tags stay on Card details, and the status pill stacks the copy like the other two');
const {DEFAULT_STORAGE_VALUES}=await import('../dist/default-settings.js');
assert.equal(DEFAULT_STORAGE_VALUES['prem-card-status'],'false','Card status starts off');
assert(!html.includes('<h2>')&&html.includes('<h3>'),'Project card titles use h3 semantics');
assert(design.includes('var(--heading-article-size)'),'Project card title size follows the editorial heading token');
console.log('Card details passed: status and tags markup and order, escaping, missing data, every project has disciplines, one shared gradient class.');

// Client leads the title (cards only): a middle dot joins company and title.
{const {card,CLIENT_TITLE_SEPARATOR}=await import('../dist/card-renderer.js');
 assert.equal(CLIENT_TITLE_SEPARATOR,'·');
 const markup=card({id:'x',client:'Tracr',name:'Tracr',title:'Strategic redesign',summary:'s',assets:[]},0,'masonry',{});
 const prefix=markup.match(/<span class="card-title-client">(.*?)<\/span><span class="card-title-text"/)?.[1]?.replace(/<[^>]+>/g,'');
 assert.equal(prefix,'Tracr · ','The inline client ends in a middle dot, not a full stop');}
