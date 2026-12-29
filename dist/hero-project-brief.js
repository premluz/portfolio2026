import {escapeText} from './content/html.js';

// The brief under a hero project's exploded view: the same fields the project page and cards use
// (category, pageTitle, intro, disciplines, prototype, the first `outcomes` metric), plus `glance`, the facts a reader
// needs in seconds.
// It lives inside the exploded-view section, because the prototype button opens from that section's stage.
export const READ_CASE_STUDY='Read more';
export const GLANCE_TITLE='Project at a glance';

const tags=(list,element='p')=>list?.length?`<${element} class="hero-project-tags text-eyebrow">${list.map(tag=>`<span>${escapeText(tag)}</span>`).join('')}</${element}>`:'';
// `readMore:false` (the project's Click-through is off) drops the case-study link; the prototype button stays.
export function heroProjectActionsMarkup(doc,{readMore=true,className=''}={}){
 const prototype=doc.prototype?.url?`<button class="detail-media-action glass-surface exploded-view-action" type="button" data-section-cta data-media-focus="prototype" data-prototype-url="${escapeText(doc.prototype.url)}" data-prototype-title="${escapeText(doc.prototype.label||'View prototype')}"${doc.prototype.device?` data-prototype-device="${escapeText(doc.prototype.device)}"`:''}>${escapeText(doc.prototype.label||'View prototype')}</button>`:'';
 const read=readMore?`<a class="detail-media-action glass-surface hero-project-read"${prototype?'':' data-section-cta'} href="#${escapeText(doc.id)}">${READ_CASE_STUDY}</a>`:'';
 const classes=className?`hero-project-actions ${className}`:'hero-project-actions';
 return prototype||read?`<div class="${classes}">${prototype}${read}</div>`:'';
}
// The panel leads with the project's first outcome that has a metric: the number large, its claim beneath, no label.
function leadMetric(doc){
 const outcome=doc.outcomes?.find(item=>item.metric);
 return outcome?`<p class="hero-project-metric"><strong class="hero-project-metric-value">${escapeText(outcome.metric)}</strong><span class="hero-project-metric-claim">${escapeText(outcome.claim)}</span></p>`:'';
}
function glance(doc){
 const metric=leadMetric(doc);
 if(!doc.glance?.length&&!metric)return '';
 const rows=(doc.glance||[]).map(fact=>`<div class="hero-project-fact"><dt class="text-eyebrow">${escapeText(fact.label)}</dt><dd>${escapeText(fact.value)}</dd></div>`).join('');
 // The title is for screen readers only: the panel reads as a quiet fact sheet without a visible label.
 return `<aside class="hero-project-glance" aria-label="${GLANCE_TITLE}">${metric}${rows?`<dl>${rows}</dl>`:''}</aside>`;
}
export function heroProjectImpactMarkup(doc){
 const items=(doc.impactMetrics||[]).filter(item=>item?.value&&item?.label).slice(0,4);
 if(!items.length)return '';
 const rows=items.map(item=>`<li class="exploded-view-impact-item"><strong class="exploded-view-impact-value">${escapeText(item.value)}</strong><span class="exploded-view-impact-label">${escapeText(item.label)}</span></li>`).join('');
 return `<ul class="exploded-view-impact" data-count="${items.length}">${rows}</ul>`;
}
// The stage head bar: holds `doc.title` (editorial layout), optional impact metrics (1-4), and the prototype / Read more actions.
export function heroProjectHeadBarMarkup(doc,{readMore=true,showStats=true}={}){
 const subtitle=doc.title?`<p class="exploded-view-head-subtitle">${escapeText(doc.title)}</p>`:'';
 const impact=showStats?heroProjectImpactMarkup(doc):'';
 const buttons=heroProjectActionsMarkup(doc,{readMore,className:'exploded-view-head-actions'});
 return subtitle||impact||buttons?`<div class="exploded-view-head-bar"${impact?' data-has-impact="true"':''}>${subtitle}${impact}${buttons}</div>`:'';
}
// The lead under the client name on the stage, shown only while the Hero project lead setting or split/editorial layout is on:
// short title, one sentence, then the tags (`doc.disciplines`), which the brief then drops.
export function heroProjectLeadMarkup(doc){
 return `<span class="exploded-view-lead">${doc.heroTitle?`<span class="exploded-view-lead-title">${escapeText(doc.heroTitle)}</span>`:''}${doc.heroSentence?`<span class="exploded-view-lead-sentence">${escapeText(doc.heroSentence)}</span>`:''}${tags(doc.disciplines,'span')}</span>`;
}
export function heroProjectBriefMarkup(doc,options={}){
 const headline=doc.pageTitle||doc.title;
 return `<div class="hero-project-brief"><div class="hero-project-copy">${doc.category?`<p class="hero-project-label text-eyebrow">${escapeText(doc.category)}</p>`:''}${headline?`<h3 class="hero-project-headline">${escapeText(headline)}</h3>`:''}${doc.intro?`<p class="hero-project-intro">${escapeText(doc.intro)}</p>`:''}${tags(doc.disciplines)}${heroProjectActionsMarkup(doc,options)}</div>${glance(doc)}</div>`;
}
