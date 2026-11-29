import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {contactLinksMarkup} from '../dist/contact-actions.js';
import {systemMarkup} from '../dist/system-specimen.js';
import {heroProjectBriefMarkup} from '../dist/hero-project-brief.js';
import {cardDetail} from '../dist/card-renderer.js';
import {clientStyles} from '../scripts/client-styles.mjs';

const read=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
const [tokens,controls,html,app,defaults,transfer]=await Promise.all(['tokens.css','control-style.css','index.html','app.js','default-settings.js','settings-transfer.js'].map(read));

// The reverse surface is built from theme tokens only, so it flips with --ink and --page and carries no literal colour.
for(const token of ['--button-reverse-fill:','--button-reverse-ink:','--button-reverse-hover-fill:'])assert(tokens.includes(token),`${token} is a token`);
const rules=controls.slice(controls.indexOf('/* Reverse:'));
assert(rules.includes('var(--button-reverse-fill)')&&rules.includes('var(--button-reverse-ink)')&&rules.includes('var(--button-reverse-hover-fill)'),'The component paints from its tokens');
assert(!/#[0-9a-f]{3,8}\b|oklch\(|rgba?\(/i.test(rules),'No literal colour in the component');
// It must follow the control-variant rules in the cascade, or Outline/Glass would repaint it.
assert(controls.indexOf('/* Reverse:')>controls.indexOf(':root .control-surface:not(.assistant-back):is(:hover'),'Reverse comes after the variant rules');
assert(clientStyles.indexOf('control-style.css')>clientStyles.indexOf('design-system.css'),'and after the footer-link layout');

// Contact marks exactly one primary action; it paints reverse only with the setting on, which starts off and is exported.
assert.equal((contactLinksMarkup().match(/data-section-cta/g)||[]).length,1,'One primary action on Contact');
assert(/<a [^>]*data-section-cta[^>]*>LinkedIn<\/a>/.test(contactLinksMarkup()),'LinkedIn is the primary action');
assert(/<summary>Controls<\/summary>[^]*?<input id="sectionCtaReverse" type="checkbox"> Reverse primary buttons[^]*?<\/details>/.test(html.slice(html.indexOf('<summary>Controls</summary>')-1)),'The setting sits in the Controls group');
assert(defaults.includes("'prem-section-cta-reverse':'false'"),'It starts off');
assert(transfer.includes("sectionCtaReverse:'prem-section-cta-reverse'"),'It is exported and imported');
assert(app.includes("classList.toggle('section-cta-reverse',sectionCtaReverse)"),'app.js applies it to the root');

// Each hero brief and project page marks exactly one primary: the prototype when there is one, otherwise the next action.
const primaries=markup=>[...markup.matchAll(/<(?:a|button)\b[^>]*\bdata-section-cta\b[^>]*>([^<]*)/g)].map(match=>match[1]);
assert.deepEqual(primaries(heroProjectBriefMarkup({id:'p',title:'P',prototype:{url:'https://example.com',label:'Try P'}})),['Try P'],'Hero brief: the prototype is primary');
assert.deepEqual(primaries(heroProjectBriefMarkup({id:'p',title:'P'})),['Read case study'],'Hero brief without a prototype: Read case study is primary');
const page=fields=>cardDetail({id:'p',documentId:'p',title:'P',name:'P',role:'r',context:'c',keyWork:'k',image:'assets/specimen/wide.svg',cardRatio:2.33,...fields},'regular',{});
assert.deepEqual(primaries(page({prototype:{url:'https://example.com'},watchPrototype:{url:'v.mp4'}})),['View prototype'],'Project page: View prototype is primary');
assert.deepEqual(primaries(page({watchPrototype:{url:'v.mp4',label:'Watch it'}})),['Watch it'],'Project page without a live prototype: Watch prototype is primary');
assert.deepEqual(primaries(page({})),[],'A project page without either has no primary');

// Every primary action gets the nav's press state, which comes from the control-surface class that control-style.js applies by selector.
const controlStyle=await read('control-style.js');
for(const selector of ['.detail-media-actions button','.hero-project-actions :is(a,button)','.footer-links :is(a,button)'])assert(controlStyle.includes(selector),`${selector} is a styled control, so it scales on hover and press like the nav`);

// The specimen shows the component as an inert button.
assert(/data-specimen-item="button:reverse"><div[^>]*><button type="button" class="button-reverse">/.test(systemMarkup()),'The specimen shows Reverse');
console.log('button-reverse: ok');
