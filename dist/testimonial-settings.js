import {escapeText} from './content/html.js';
import {MAX_GRID_RANK,orderProjects,rankFromIds} from './portfolio-grid.js';

// Content › Testimonials in the dev panel: per-quote visibility switch and display order (drag or arrow keys).
// {id: false} hides a testimonial; a quote missing from it is shown, so new testimonials arrive switched on.
export const TESTIMONIALS_VISIBLE_KEY='prem-testimonials-visible';
// {id: rank}. Published settings hold only single values, so order travels as one rank per testimonial.
export const TESTIMONIALS_ORDER_KEY='prem-testimonials-order';
export const MAX_TESTIMONIAL_RANK=MAX_GRID_RANK;
export const TESTIMONIAL_CONTROL_PREFIX='testimonialItem.';
export const TESTIMONIAL_ORDER_PREFIX='testimonialOrder.';
// Both follow the served content set, so a profile made on another set may name quotes this one lacks.
export const isTestimonialSettingKey=key=>key.startsWith(TESTIMONIAL_CONTROL_PREFIX)||key.startsWith(TESTIMONIAL_ORDER_PREFIX);
export {rankFromIds};

function readTestimonialMap(key,valid,storage){
 let saved=null;
 try{saved=JSON.parse((storage===undefined?globalThis.localStorage:storage)?.getItem(key)||'null');}
 catch(error){console.warn(`Preference ${key} unreadable; using the catalog's testimonials and order`,error);}
 return saved&&typeof saved==='object'&&!Array.isArray(saved)?Object.fromEntries(Object.entries(saved).filter(([,value])=>valid(value))):{};
}
export const readTestimonialsVisible=storage=>readTestimonialMap(TESTIMONIALS_VISIBLE_KEY,value=>typeof value==='boolean',storage);
export const readTestimonialsOrder=storage=>readTestimonialMap(TESTIMONIALS_ORDER_KEY,value=>Number.isInteger(value)&&value>=0&&value<=MAX_TESTIMONIAL_RANK,storage);
export const testimonialBlocks=doc=>(doc?.blocks||[]).filter(block=>block.type==='quote'&&block.id);
export const orderTestimonials=(blocks,order={})=>orderProjects(blocks,order);

export function testimonialListMarkup(blocks){
 return blocks.map(block=>{
  const id=escapeText(block.id);
  const label=escapeText([block.attribution,block.label].filter(Boolean).join(' · ')||block.id);
  return `<li data-testimonial-item="${id}"><button class="portfolio-project-handle" type="button" data-testimonial-handle aria-label="Move ${label}" aria-describedby="testimonialOrderHint"></button><label class="check"><input type="checkbox" data-testimonial-control="${id}" checked> ${label}</label></li>`;
 }).join('');
}

export function syncTestimonialList(list,{visible={},order={}}={}){
 const rows=[...list.querySelectorAll('[data-testimonial-item]')],byId=new Map(rows.map(row=>[row.dataset.testimonialItem,row]));
 const ordered=orderTestimonials(rows.map(row=>({id:row.dataset.testimonialItem})),order).map(({id})=>byId.get(id));
 if(ordered.some((row,index)=>row!==rows[index]))list.append(...ordered);
 for(const row of ordered){
  const id=row.dataset.testimonialItem;
  row.querySelector('[data-testimonial-control]').checked=visible[id]!==false;
 }
}

// Applies visibility and order to every home-testimonials grid (Home and About) without touching project-detail quotes.
// Visible figures lead so CSS :nth-child grid rhythm stays intact; hidden ones stay in DOM for instant re-enabling.
export function applyTestimonialSelection(root,{visible={},order={}}={}){
 for(const grid of root.querySelectorAll('[data-component="testimonials"][data-content-document="home-testimonials"] .home-testimonials-grid')){
  const figures=[...grid.querySelectorAll('figure[data-testimonial-id]')],byId=new Map(figures.map(el=>[el.dataset.testimonialId,el]));
  const ordered=orderTestimonials(figures.map(el=>({id:el.dataset.testimonialId})),order).map(({id})=>byId.get(id));
  const shown=ordered.filter(el=>visible[el.dataset.testimonialId]!==false);
  const hidden=ordered.filter(el=>visible[el.dataset.testimonialId]===false);
  const next=[...shown,...hidden];
  if(next.some((el,index)=>el!==figures[index]))grid.append(...next);
  shown.forEach((figure,index)=>{figure.hidden=false;figure.classList.toggle('is-featured',index===0);});
  hidden.forEach(figure=>{figure.hidden=true;figure.classList.remove('is-featured');});
 }
}
