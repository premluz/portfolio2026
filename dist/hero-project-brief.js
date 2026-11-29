import {escapeText} from './content/html.js';

// The brief under a hero project's exploded view: the same fields the project page and cards use
// (category, pageTitle, intro, disciplines, prototype), plus `glance`, the three facts a reader needs in seconds.
// It lives inside the exploded-view section, because the prototype button opens from that section's stage.
export const READ_CASE_STUDY='Read case study';
export const GLANCE_TITLE='Project at a glance';

const tags=list=>list?.length?`<p class="hero-project-tags text-eyebrow">${list.map(tag=>`<span>${escapeText(tag)}</span>`).join('')}</p>`:'';
function actions(doc){
 const prototype=doc.prototype?.url?`<button class="detail-media-action glass-surface exploded-view-action" type="button" data-section-cta data-media-focus="prototype" data-prototype-url="${escapeText(doc.prototype.url)}" data-prototype-title="${escapeText(doc.prototype.label||'View prototype')}">${escapeText(doc.prototype.label||'View prototype')}</button>`:'';
 return `<div class="hero-project-actions">${prototype}<a class="detail-media-action glass-surface hero-project-read"${prototype?'':' data-section-cta'} href="#${escapeText(doc.id)}">${READ_CASE_STUDY}</a></div>`;
}
function glance(doc,titleId){
 if(!doc.glance?.length)return '';
 const rows=doc.glance.map(fact=>`<div class="hero-project-fact"><dt class="text-eyebrow">${escapeText(fact.label)}</dt><dd>${escapeText(fact.value)}</dd></div>`).join('');
 return `<aside class="hero-project-glance" aria-labelledby="${titleId}"><p class="hero-project-glance-title text-eyebrow" id="${titleId}">${GLANCE_TITLE}</p><dl>${rows}</dl></aside>`;
}
export function heroProjectBriefMarkup(doc){
 const headline=doc.pageTitle||doc.title;
 return `<div class="hero-project-brief"><div class="hero-project-copy">${doc.category?`<p class="hero-project-label text-eyebrow">${escapeText(doc.category)}</p>`:''}${headline?`<h3 class="hero-project-headline">${escapeText(headline)}</h3>`:''}${doc.intro?`<p class="hero-project-intro">${escapeText(doc.intro)}</p>`:''}${tags(doc.disciplines)}${actions(doc)}</div>${glance(doc,`hero-${escapeText(doc.id)}-glance`)}</div>`;
}
