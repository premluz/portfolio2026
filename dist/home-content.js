import {contextualText} from './contextual-popovers.js';
import {timelineMarkup} from './hero-timeline.js';
import {content} from './content/local.js';
import {escapeText,headingText} from './content/html.js';
import {badgeMarkup} from './badge.js';
import {heroLogosMarkup} from './hero-logos.js';
export function normalizeHeroContent(value='timeline'){
 if(value&&typeof value==='object')return {timeline:value.timeline!==false,timelineText:value.timelineText??value.timeline!==false,description:value.description===true};
 return value==='paragraph'?{timeline:false,timelineText:false,description:true}:{timeline:true,timelineText:true,description:false};
}
export function heroCopyMarkup(mode='timeline'){
 const hero=content.get('home'),timeline=hero.blocks.find(b=>b.id==='home-timeline'||b.type==='timeline'),description=hero.blocks.find(b=>b.id==='home-description');
 const selection=normalizeHeroContent(mode),parts=[];
 if(selection.description&&description)parts.push((description.paragraphs||[]).map(text=>`<p data-hero-description>${contextualText(text)}</p>`).join(''));
 if((selection.timeline||selection.timelineText)&&timeline)parts.push(timelineMarkup(timeline,{graphic:selection.timeline,text:selection.timelineText}));
 return parts.join('');
}
// Strapline: one line under the hero heading; the Content Home "Strapline" switch shows it.
const straplineMarkup=hero=>{const text=hero.blocks.find(block=>block.id==='home-strapline')?.paragraphs?.join(' ');return text?`<p class="hero-strapline" data-home-section="strapline">${escapeText(text)}</p>`:'';};
export function homeHero({heroContent='timeline'}={}){const hero=content.get('home'),intro=hero.blocks.find(b=>b.id==='home-introduction'),selection=normalizeHeroContent(heroContent);return `<section class="home-hero" aria-label="Introduction">
 <div class="hero-about" data-hero-combined-content="${(selection.timeline||selection.timelineText)&&selection.description}">
  ${badgeMarkup(hero.badge,{section:'available'})}<h1 data-hero-title data-home-section="heading"><span class="hero-greeting">${headingText(hero.title)}</span> ${headingText(intro?.title||'')}</h1>${straplineMarkup(hero)}
  <div class="hero-copy" data-hero-copy>${heroCopyMarkup(heroContent)}</div>${heroLogosMarkup()}
 </div>
 </section>`;}
// The header's name and role, and the tab title built from them, come from the site-header component. The same text sits
// in index.html so the header reads right before scripts run; tests/site-header.mjs keeps the two in step.
export function siteHeader(store=content){
 const header=store.get('site-header');
 if(!header?.name||!header.role)throw new Error('Content component "site-header" needs a name and a role');
 return {name:header.name,role:header.role,title:`${header.name} - ${header.role}`};
}
export function hydrateHeader(root=document,store=content){
 const {name,role}=siteHeader(store);
 for(const node of root.querySelectorAll('header .brand-name'))node.textContent=name;
 for(const node of root.querySelectorAll('header .brand-role'))node.textContent=role;
 for(const node of root.querySelectorAll('header .brand'))node.setAttribute('aria-label',`${name}, home`);
}
export function hydrateFooter(root=document){
 const footer=content.get('site-footer'),invitation=footer?.blocks.find(block=>block.id==='footer-invitation');if(!footer||!invitation)return;
 const title=root.querySelector('#footer-title'),body=root.querySelector('.footer-invitation');
 if(title)title.textContent=invitation.title.replace(/\s*\n\s*/g,' ');if(body)body.textContent=invitation.paragraphs?.join(' ')||'';
 const links=root.querySelectorAll('.footer-links a');footer.links?.forEach((link,index)=>{if(links[index]){links[index].href=link.url;links[index].setAttribute('aria-label',link.label);}});
}
