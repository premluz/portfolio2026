import {content} from './content/local.js';
import {escapeText,safeHref} from './content/html.js';
import {HERO_LOGOS,heroLogosMarkup} from './hero-logos.js';
import {contextualEntries,contextualText} from './contextual-popovers.js';

const OVERVIEW_2_PRODUCTS=Object.freeze(['merlin','bastion','rios','porter']);

// "At a glance" under the hero: one column per timeline block of the home-overview document. References
// take their wording and link from the referenced project or article, so renaming one updates it here.
function referenceItem(block,store){
 const doc=store.get(block.documentId);if(!doc)throw new Error(`home-overview references missing document ${block.documentId}`);
 const text=doc.type==='portfolio-item'?[doc.client,doc.name].filter(Boolean).join(' '):doc.title;
 return `<li><a href="#${escapeText(doc.id)}">${escapeText(text)}</a></li>`;
}
function textItem(block){
 const body=(block.paragraphs||[]).map(escapeText).join(' ');
 if(block.label)return `<li class="home-overview-row"><span class="home-overview-label">${escapeText(block.label)}</span><span>${body}</span></li>`;
 return `<li>${escapeText(block.title||body)}</li>`;
}
const column=(block,store)=>`<div class="home-overview-column"><h2 class="home-overview-title text-eyebrow">${escapeText(block.title||'')}</h2><ul class="home-overview-list">${block.items.map(item=>item.type==='reference'?referenceItem(item,store):textItem(item)).join('')}</ul></div>`;

const overview2Logos=()=>heroLogosMarkup(HERO_LOGOS,{section:null});

function productIcon(entry){
 const label=escapeText(entry.title),id=escapeText(entry.id),href=safeHref(entry.link?.url);
 const attrs=`class="home-overview-2-icon" data-product-icon="${id}" data-context-id="${id}" aria-haspopup="dialog" aria-expanded="false" aria-label="${label}"`;
 const mark=`<span class="home-overview-2-icon-mark" aria-hidden="true">${escapeText(entry.title.slice(0,1))}</span>`;
 return href?`<a href="${href}"${/^https?:/.test(entry.link.url)?' target="_blank" rel="noopener"':''} ${attrs}>${mark}</a>`:`<button type="button" ${attrs}>${mark}</button>`;
}

const overview2Icons=entries=>{
 const byId=new Map(entries.map(entry=>[entry.id,entry]));
 const icons=OVERVIEW_2_PRODUCTS.map(id=>byId.get(id)).filter(Boolean).map(productIcon).join('');
 return icons?`<div class="home-overview-2-icons" role="group" aria-label="Independent products">${icons}</div>`:'';
};

export function homeOverview2Markup(doc=content.get('home-overview-2'),entries=contextualEntries()){
 if(!doc)return '';
 const blocks=doc.blocks.filter(block=>block.type==='text');
 const copy=block=>{
  const parts=(block?.paragraphs||[]).flatMap(text=>String(text).split(/\n{2,}/)).filter(Boolean);
  const render=text=>contextualText(text,entries);
  if(parts.length<=1)return `<p class="home-overview-2-copy">${parts.map(render).join('')}</p>`;
  return `<div class="home-overview-2-copy-group">${parts.map(text=>`<p class="home-overview-2-copy">${render(text)}</p>`).join('')}</div>`;
 };
 const columns=[
  `<div class="home-overview-2-column">${copy(blocks[0])}${overview2Logos()}</div>`,
  `<div class="home-overview-2-column">${copy(blocks[1])}${overview2Icons(entries)}</div>`,
  `<div class="home-overview-2-column">${copy(blocks[2])}</div>`
 ];
 return `<section class="home-overview home-overview-2" data-home-section="overview-2" data-content-document="${escapeText(doc.id)}" aria-label="${escapeText(doc.title)}"><div class="home-overview-2-columns">${columns.join('')}</div></section>`;
}

export function homeOverviewMarkup(doc=content.get('home-overview'),store=content){
 const first=doc?`<section class="home-overview" data-home-section="overview" data-content-document="${escapeText(doc.id)}" aria-label="${escapeText(doc.title)}"><div class="home-overview-columns">${doc.blocks.filter(block=>block.type==='timeline').map(block=>column(block,store)).join('')}</div></section>`:'';
 return first+homeOverview2Markup(store.get('home-overview-2'));
}
