import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {detailCaptionLines,detailCaptionInner,DEFAULT_CAPTION_FLAGS} from '../dist/detail-caption.js';
import {detailCaptionFlags,readDetailCaptionChoices} from '../dist/detail-caption-settings.js';
import {mountDetailRail} from '../dist/detail-rail.js';

// The project page caption reads the Cards settings: title/category, company and year, then the authored intro and summary.
const data={client:'Gala',title:'Made Web3 invisible',category:'Web3 film platform',summary:'End-to-end 0 → 1',year:'2025',intro:'I designed a decentralised platform'};
const flags=extra=>({...DEFAULT_CAPTION_FLAGS,...extra});
assert.deepEqual(detailCaptionLines(data,flags({})),{eyebrow:'',title:'Made Web3 invisible',lead:'',results:'End-to-end 0 → 1',intro:'I designed a decentralised platform'},'Default: title, intro and summary, without company-year');
assert.deepEqual(detailCaptionLines(data,flags({clientAbove:true,showCategory:true})),{eyebrow:'Gala',title:'Web3 film platform',lead:'',results:'End-to-end 0 → 1',intro:'I designed a decentralised platform',year:'2025'},'Company and year above the category');
{const inline=detailCaptionLines(data,flags({clientInline:true,showCategory:true}));
 assert.equal(inline.title,'Web3 film platform','Inline client is for cards only: the page title stays clean');
 assert.equal(inline.eyebrow,'Gala','On the page an inline client sits above the title');}
assert.equal(detailCaptionLines(data,flags({clientAbove:true,clientInline:true})).title,'Made Web3 invisible','Above wins over inline, as on the cards');
assert.equal(detailCaptionLines(data,flags({companyYear:true})).lead,'Gala · 2025','Company and year replace the results line');
assert.equal(detailCaptionLines(data,flags({companyYear:true})).results,'End-to-end 0 → 1','The summary stays on the caption, under the intro');
assert.equal(detailCaptionLines(data,flags({companyYear:true,showDescription:false})).results,'','A hidden description hides the results line too');
assert.equal(detailCaptionLines(data,flags({showClient:false,clientAbove:true})).eyebrow,'','A hidden company shows nowhere');
assert.deepEqual(detailCaptionLines(data,flags({showTitle:false,showDescription:false})),{eyebrow:'',title:'',lead:'',results:'',intro:'I designed a decentralised platform'},'Title and description can be hidden; the intro stays');
assert.equal(detailCaptionLines({...data,category:''},flags({showCategory:true})).title,'Made Web3 invisible','No category falls back to the title');
assert.equal(detailCaptionInner({eyebrow:'<b>',title:'T',lead:''}),'<p class="detail-caption-client">&lt;b&gt;</p><h2 class="detail-caption-title">T</h2>','The detail caption title is a semantic heading and text remains escaped');
assert.equal(detailCaptionInner({eyebrow:'Merlin',year:'2026',title:'T',lead:'',intro:'I',disciplines:['AI','DS']}),'<p class="detail-caption-client">Merlin<sup class="detail-caption-year">2026</sup></p><h2 class="detail-caption-title">T</h2><p class="detail-caption-results"><span>AI</span><span>DS</span></p><p class="detail-caption-intro">I</p>','Year renders as superscript beside client and disciplines render as spaced tags before intro');
assert.equal(detailCaptionInner({eyebrow:'',title:'T',lead:'L',intro:'I',results:'R'}),'<h2 class="detail-caption-title">T</h2><p class="detail-caption-lead">L</p><p class="detail-caption-intro">I</p><p class="detail-caption-results">R</p>','The caption orders title, company-year, intro and summary');
const detailStyles=await readFile(new URL('../dist/project-media-focus.css',import.meta.url),'utf8');
assert(detailStyles.includes('.detail-caption-lead{color:var(--eyebrow-ink)}'),'The detail client and year use the quieter eyebrow ink');
assert(detailStyles.includes('.surface.detail[data-card-orientation]:not(.text-only-detail)>.detail-caption{display:block;grid-column:1;grid-row:1;width:100%;max-width:var(--page-intro-width);margin:0 0 var(--space-page-rhythm-md)}')&&detailStyles.includes('.detail-caption :is(p,h2){margin:0;font-size:var(--font-size-project-summary);')&&detailStyles.includes('.detail-caption-title + .detail-caption-lead{margin-top:var(--space-title-eyebrow)}')&&detailStyles.includes('.detail-caption .detail-caption-results{margin-top:var(--space-hero-heading-content);')&&detailStyles.includes('.surface.detail[data-card-orientation]:not(.text-only-detail)>.project-summary{display:none;')&&detailStyles.includes('>.detail-layout>.description{grid-column:1;grid-row:3}')&&detailStyles.includes(':root[data-heading-style="editorial"] .detail-caption .detail-caption-title{font-size:var(--detail-title-size);font-weight:var(--font-weight-heading);line-height:var(--detail-title-line);'),'The detail caption uses the first-column width, matches the Home carousel rhythm before the image, keeps the card title rhythm, puts intro and summary above the image, then starts Context below it');
// The page caption has its own Client, Title and Description menus; "cards" follows the Cards settings.
const cardFlags=flags({showClient:false,showTitle:true,showDescription:true,companyYear:true});
assert.deepEqual(detailCaptionFlags(cardFlags,{client:'cards',title:'cards',description:'cards'}),cardFlags,'Same as cards keeps the card flags');
assert.deepEqual(detailCaptionLines(data,detailCaptionFlags(cardFlags,{client:'above',title:'category',description:'hidden'})),{eyebrow:'Gala',title:'Web3 film platform',lead:'',results:'',intro:'I designed a decentralised platform',year:'2025'},'Each page part overrides its card part');
assert.deepEqual(Object.values(detailCaptionLines(data,detailCaptionFlags(flags({clientAbove:true}),{client:'inline'}))).slice(0,2),['Gala','Made Web3 invisible'],'A page set to inline also puts the company above the title');
{const css=await readFile(new URL('../dist/project-media-focus.css',import.meta.url),'utf8');
 assert(css.includes('.detail-caption .detail-caption-client{margin-bottom:var(--space-4);font-size:var(--exploded-lead-name-size);font-weight:var(--exploded-title-weight)'),'The page company uses the hero project lead name style');}
assert.throws(()=>detailCaptionFlags(cardFlags,{title:'nope'}),/no choice "nope"/,'An unknown choice fails loud');
const store=values=>({getItem:key=>values[key]??null});
assert.deepEqual(readDetailCaptionChoices(store({'prem-detail-caption-title':'hidden','prem-detail-caption-client':'bogus'})),{client:'cards',title:'hidden',description:'cards'},'Saved choices load; unknown or missing ones follow the cards');
const cardDetailsCss=await readFile(new URL('../dist/card-details.css',import.meta.url),'utf8');
assert(cardDetailsCss.includes('body.card-details.card-title-hidden.card-description-hidden:not(.card-status-shown):is(.card-client-hidden,.card-client-inline:not(.card-client-above)) .project-card.image-card>.card-copy>.card-tags{margin-top:0}'),'Tags shown alone sit where the title would');
const contentWidthsCss=await readFile(new URL('../dist/content-widths.css',import.meta.url),'utf8');
assert(contentWidthsCss.includes('grid-template-columns:var(--detail-facts-rail-width) minmax(0,1fr);column-gap:var(--detail-facts-rail-gap)')&&contentWidthsCss.includes('grid-column:1;grid-row:1 / span 7;position:sticky;top:min(var(--detail-tall-sticky-top),calc(100svh - var(--detail-rail-height,0px) - var(--space-6)));align-self:start;')&&contentWidthsCss.includes('>.detail-layout>.description>.detail-facts{grid-template-columns:minmax(0,1fr);row-gap:calc(var(--space-base) * 8);padding:0;border-radius:0;background:transparent}')&&contentWidthsCss.includes('>.detail-layout>.description .detail-fact dt{margin:0 0 var(--space-base)}')&&contentWidthsCss.includes('>.detail-layout>.description dd{font-size:var(--font-size-small);line-height:var(--line-height-label)}'),'Desktop project details place condensed, small-type facts in a sticky left rail alongside column 2 without overlap');
assert(!contentWidthsCss.includes('overflow-y:auto'),'Detail columns scroll with the page instead of an independent inner scrollbar');
assert(contentWidthsCss.includes('>.detail-caption>.detail-caption-results:has(>span){display:none}'),'Disciplines under the heading hide when the desktop left-rail facts layout shows Scope');
const railProps=new Map();const fakeRail={getBoundingClientRect:()=>({height:920.2}),style:{getPropertyValue:k=>railProps.get(k)||'',setProperty:(k,v)=>railProps.set(k,v)}};
const mountedRail=mountDetailRail({querySelector:s=>s.includes('.description')?fakeRail:null});
assert.equal(railProps.get('--detail-rail-height'),'921px','Sticky rail height is synced so tall rails scroll first with the right column');
mountedRail.destroy();
assert(contentWidthsCss.includes('>.detail-layout>.description[data-rail-pinned="true"]{position:fixed;left:var(--detail-rail-left);width:var(--detail-rail-width);margin-top:0;z-index:1}'),'Project detail rail stays pinned in place when reaching the footer');
const homeOverviewCss=await readFile(new URL('../dist/home-overview.css',import.meta.url),'utf8');
assert(homeOverviewCss.includes('>.home-overview:not([hidden])[data-rail-pinned="true"]{position:fixed;left:var(--detail-rail-left);width:var(--detail-rail-width);margin-top:0;z-index:1}'),'Home two-column rail stays pinned in place when reaching the footer');
assert(homeOverviewCss.includes(':root[data-rail-footer="on"] .site-footer{position:fixed;left:var(--rail-footer-left);bottom:var(--space-6);width:var(--rail-footer-width);')&&homeOverviewCss.includes(':root[data-rail-footer="on"] .site-footer .footer-links svg{display:none}')&&homeOverviewCss.includes(':root[data-rail-footer="on"] .site-footer .footer-link-label{display:inline}'),'Rail mode pins the footer to the bottom-left at normal text size with plain-text LinkedIn and Email links');
const explodedCss=await readFile(new URL('../dist/exploded-view.css',import.meta.url),'utf8');
assert(explodedCss.includes(':root[data-hero-project-impact="on"] :is(.exploded-view-head-bar,.detail-caption) .exploded-view-impact{grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0}')&&explodedCss.includes(':root[data-hero-project-impact="on"] .detail-caption .exploded-view-impact{max-width:none}'),'Impact metrics stay in one row on mobile at full width');
assert(contentWidthsCss.includes('>.detail-layout>.detail-media-column>.detail-media-actions{order:-1;align-self:flex-start;margin:0}'),'View prototype sits underneath the metrics above the hero image on mobile');
const appJs=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
assert(appJs.includes("if((current==='work'||current==='about'||projectIds.includes(current))&&!busy)")&&appJs.includes('detailContentReveal=createDetailContentReveal(main,{reduced:false,staggerFacts:true,titleStream:projectTitleStream});detailContentReveal.start();'),'Project detail pages run the landing page reveal including side facts on direct load');
assert(detailStyles.includes('.detail-caption .detail-caption-intro{margin-top:var(--space-5);font-size:var(--font-size-detail-intro);line-height:var(--line-height-label);color:var(--ink)}'),'The detail description under the title scales via --font-size-detail-intro');
assert(detailStyles.includes('>.detail-caption>.detail-caption-intro{max-width:var(--detail-intro-width)}'),'The detail description under the title spans two-thirds of the caption column on wide screens');
console.log('Detail caption passed: company position, title or category, results or company and year, hidden parts, fallbacks and escaping.');
