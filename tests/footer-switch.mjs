import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DEFAULT_STORAGE_VALUES} from '../dist/default-settings.js';

// The footer has its own switch, on by default, saved and exported like the other settings.
const read=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
const [app,transfer,design,index]=await Promise.all(['app.js','settings-transfer.js','design-system.css','index.html'].map(read));
assert.equal(DEFAULT_STORAGE_VALUES['prem-show-footer'],'true');
assert(transfer.includes("showFooter:'prem-show-footer'"),'The switch is part of settings export and import');
assert(index.includes('<input id="showFooter" type="checkbox" checked> Show footer'),'The page carries the switch');
// Footer options live together in their own Developer settings group, and the title stays on one line.
const group=index.split('<summary>Footer</summary>')[1]?.split('</details>')[0]??'';
for(const id of ['showFooter','showFooterInvitation','showFooterContactLinks','footerLinksAsText'])assert(group.includes(`id="${id}"`),`${id} is in the Footer group`);
assert(!index.includes('Building something<br>'),'The footer title is one line');
assert.equal(DEFAULT_STORAGE_VALUES['prem-footer-invitation'],'true');assert.equal(DEFAULT_STORAGE_VALUES['prem-footer-links-text'],'false');
assert(transfer.includes("footerLinksAsText:'prem-footer-links-text'")&&transfer.includes("showFooterInvitation:'prem-footer-invitation'"),'New switches are exported');
// Every route change re-syncs the footer; it must follow the switch instead of always showing it.
// Contact carries its own links, so the footer is also hidden there.
assert(app.includes("footer.hidden=!showFooter||current==='contact';"),'Route changes respect the switch');
assert(!app.includes("if(footer)footer.hidden=false;"),'Nothing forces the footer visible');
// The footer is a flex container, which would override the hidden attribute without a rule.
assert(design.includes('.site-footer[hidden]{display:none}'),'A hidden footer is removed from layout');
assert(design.includes('.site-footer{min-height:auto;padding-block:var(--space-footer-inset) var(--space-6)}'),'Footer trims vertical height with no top hairline and sits the credit near the bottom edge');
assert(design.includes('.footer-invitation{margin-top:var(--space-footer-heading-content);'),'Footer subline locks closer to the title using the footer heading gap token');
assert(/<button type="button" data-copy-email data-section-cta\b/.test(index),'Footer Email button carries data-section-cta to match View prototype');
assert(index.includes('<p class="footer-credit">© 2026 Prem Luczak</p>'),'Footer pins the quiet copyright credit at the bottom');
console.log('Footer switch passed: default on, saved and exported, both pages, route changes respect it, hidden rule.');
{const style=await (await import('node:fs/promises')).readFile(new URL('../dist/style.css',import.meta.url),'utf8');
 assert(style.includes('.site-footer{min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;'),'The footer fills the screen and centres its content, so at the end of the page the text sits in the middle');
 assert(!/\.site-footer\{min-height:\d+svh\}/.test(style),'No narrower screen shortens it');}
