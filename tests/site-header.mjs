import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {siteHeader} from '../dist/home-content.js';
import {contentModel} from '../dist/content/model.js';
import {catalog} from '../dist/content/catalog.js';

// The header's name and role come from content/catalog/components/site-header.json.
const store={get:id=>catalog.documents.find(doc=>doc.id===id)};
const {name,role,title}=siteHeader(store);
assert.equal(title,`${name} - ${role}`,'The tab title is the name and role');
assert.throws(()=>siteHeader({get:()=>({name})}),/site-header/,'A missing role fails loudly');

// index.html and lab.html carry the same text so the page reads right before scripts run.
const escape=value=>value.replace(/&/g,'&amp;');
const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
assert(html.includes(`<span class="brand-name">${escape(name)}</span>`),'index.html brand name matches content');
assert(html.includes(`<span class="brand-role">${escape(role)}</span>`),'index.html brand role matches content');
assert(html.includes(`aria-label="${escape(name)}, home"`),'index.html brand label matches content');
assert(html.includes(`<title>${escape(title)}</title>`),'index.html title matches content');
// Link previewers without og: tags scrape the first h1 and body text, which is the settings panel.
assert(html.includes(`<meta property="og:title" content="${escape(title)}">`),'index.html og:title matches the title');
const description=html.match(/<meta name="description" content="([^"]*)">/)?.[1];
assert(description,'index.html has a meta description');
assert(html.includes(`<meta property="og:description" content="${description}">`),'index.html og:description matches the meta description');
const lab=await readFile(new URL('../dist/lab.html',import.meta.url),'utf8');
assert(lab.includes(`<title>Lab — ${escape(title)}</title>`),'lab.html title matches content');

// role is an optional short string on a component, nothing else.
const withRole=role=>{const c=structuredClone(catalog);c.documents.find(d=>d.id==='site-header').role=role;return contentModel.validate(c);};
assert.deepEqual(withRole('Designer'),[]);
assert.notDeepEqual(withRole(42),[],'A non-string role is rejected');
