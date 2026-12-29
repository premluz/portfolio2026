import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {HOME_SECTION_DEFAULTS,readHomeSections} from '../dist/home-sections.js';
import {homeOverviewMarkup,homeOverview2Markup} from '../dist/home-overview.js';
import {contextualEntries} from '../dist/contextual-popovers.js';

assert.equal(HOME_SECTION_DEFAULTS['overview-2'],false,'At a glance 2 starts off behind a setting');
const saved=JSON.stringify({'overview-2':true});
assert.equal(readHomeSections({getItem:()=>saved})['overview-2'],true,'At a glance 2 persists in prem-home-content');

const index=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
assert(index.includes('data-home-section-control="overview-2"'),'Dev settings panel exposes the At a glance 2 switch');
assert(index.includes('id="homeDetailRail"'),'Dev settings panel exposes the two-column rail switch');
assert(index.includes('id="hideProjectIcons"'),'Dev settings panel exposes the Hide project icons switch');

const html=homeOverview2Markup();
assert(html.includes('data-home-section="overview-2"'),'Section uses the overview-2 home section key');
assert(html.includes('class="home-overview home-overview-2"'),'Section shares .home-overview for spacing and empty-hero rules');
assert.equal((html.match(/class="home-overview-2-column"/g)||[]).length,3,'At a glance 2 renders three columns');

assert(html.includes('class="hero-logos"')&&html.includes('class="hero-logos-track"'),'Column 1 reuses the hero-logos marquee scroller');
assert(!html.includes('data-home-section="logos"'),'Column 1 logo strip is independent of the standalone Logo strip switch');
for(const logo of ['Vodafone.svg','Kingfisher.svg','TheBodyShop.svg','GalaChain.svg']){
 assert(html.includes(`assets/logos/${logo}`),`Column 1 renders ${logo}`);
}

const contextIds=new Set(contextualEntries().map(entry=>entry.id));
for(const id of ['merlin','bastion','rios','porter']){
 assert(contextIds.has(id),`${id} exists in inline-context`);
 assert(html.includes(`data-context-id="${id}"`),`Column 2 placeholder icon triggers ${id} contextual popover`);
 assert(html.includes(`class="context-marker"`)&&new RegExp(`class="context-marker"[^>]*data-context-id="${id}"`).test(html),`Column 2 copy links ${id} as an inline contextual tooltip`);
}

const combined=homeOverviewMarkup();
assert(combined.includes('data-home-section="overview"')&&combined.includes('data-home-section="overview-2"'),'homeOverviewMarkup renders both At a glance variants');

const css=await readFile(new URL('../dist/home-overview.css',import.meta.url),'utf8');
assert(css.includes(':root[data-hide-project-icons="on"] .home-overview-2-icons{display:none}'),'Hide project icons setting hides the At a glance 2 product icons');
const app=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
assert(app.includes("readFlag('prem-hide-project-icons')")&&app.includes('dataset.hideProjectIcons'),'App wires and persists the Hide project icons switch');
assert(!/#[0-9a-fA-F]{3,8}\b/.test(css),'home-overview.css has no hex colour literals');
assert(!/(?<![\w.-])\d*\.?\d+(?:ms|s)\b/.test(css),'home-overview.css uses duration tokens');
assert(!/font-size\s*:\s*(?![^;}]*var\()[^;}]*\d/.test(css),'home-overview.css uses font-size tokens');

console.log('Home overview 2 passed: opt-in setting, 3 columns, 4 logos, 4 contextual product icons and token-clean styles.');
