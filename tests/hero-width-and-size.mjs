import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {DEFAULT_STORAGE_VALUES} from '../dist/default-settings.js';

const read=file=>fs.readFile(new URL(`../${file}`,import.meta.url),'utf8');
const [html,app,transfer,widthsCss,designCss,tokensCss]=await Promise.all([
 read('dist/index.html'),read('dist/app.js'),read('dist/settings-transfer.js'),
 read('dist/content-widths.css'),read('dist/design-system.css'),read('dist/tokens.css')
]);

// Both controls live under Content › Home › Hero, with safe opt-in defaults.
const homeGroup=html.slice(html.indexOf('<summary>Home</summary>'),html.indexOf('<div class="setting-subsection">Sections</div>'));
assert.match(homeGroup,/<select id="heroWidth">[\s\S]*value="page" selected[\s\S]*value="xsmall"[\s\S]*value="small"[\s\S]*value="medium"[\s\S]*value="large"/,'Hero width dropdown sits in Content › Home › Hero with Page width presets');
assert.match(homeGroup,/<select id="heroHeadingSize">[\s\S]*value="auto" selected[\s\S]*value="small"[\s\S]*value="medium"[\s\S]*value="large"[\s\S]*value="xlarge"[\s\S]*value="display"[\s\S]*value="giant"/,'Hero heading (h1) size dropdown sits in Content › Home › Hero');

assert.equal(DEFAULT_STORAGE_VALUES['prem-hero-width'],'page');
assert.equal(DEFAULT_STORAGE_VALUES['prem-hero-heading-size'],'auto');
assert(transfer.includes("heroWidth:'prem-hero-width'")&&transfer.includes("heroHeadingSize:'prem-hero-heading-size'"),'Both settings export and import with the other developer settings');
assert(app.includes('root.dataset.heroWidth=heroWidth')&&app.includes('root.dataset.heroHeadingSize=heroHeadingSize'),'app.js writes both data attributes onto the root');

assert(widthsCss.includes(':root[data-hero-width="xsmall"]{--hero-section-width:var(--content-width-xs)}')&&widthsCss.includes(':root[data-hero-width]:not([data-hero-width="page"]) :is(#main,.retained-home).home-canvas:not(.home-view-split) .home-hero')&&widthsCss.includes('.home-hero .hero-about :is(h1,.hero-strapline){max-width:none}')&&widthsCss.includes('.home-hero .hero-copy>[data-hero-description]{grid-column:1 / -1;width:100%;max-width:none}'));
assert(tokensCss.includes('--font-size-hero-h1:')&&designCss.includes(':root[data-hero-heading-size="giant"]{--hero-heading-scale:2}')&&designCss.includes(':root[data-hero-heading-size]:not([data-hero-heading-size="auto"]) .home-canvas .home-hero .hero-about h1{font-size:var(--font-size-hero-h1)'));
console.log('Hero width and h1 size passed: Home > Hero controls, defaults, export/import, width presets and scoped h1 scale.');
