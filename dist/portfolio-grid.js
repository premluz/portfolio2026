import {explodedScenes,heroProjectScenes} from './exploded-scenes.js';
import {escapeText} from './content/html.js';

// Content › Portfolio in the dev panel: per project a switch (shown or not), the grid order (drag in the list) and,
// for a project with a hero scene, where it shows: on the grid or as an exploded hero view under the home hero.
// A project shows in one place only, and the hero section exists only while some shown project is set to the hero.
// {id: false} takes a project off the grid; a project missing from it is shown, so new projects arrive switched on.
export const GRID_PROJECTS_KEY='prem-grid-projects';
// {id: rank}. Published settings hold only single values, so the order travels as one rank per project.
// Ranked projects lead in rank order; unranked ones (new to the set) follow in catalog order.
export const GRID_ORDER_KEY='prem-grid-order';
// {id: 'hero'|'grid'}. A project missing from it is on the grid, so the live site changes only once one is set.
export const PROJECT_DISPLAY_KEY='prem-project-display';
export const PROJECT_DISPLAYS=Object.freeze(['grid','hero']);
// {id: false} keeps a project's cards and exploded hero on Home (NDA work): no link through, an NDA cursor instead.
// A project missing from it opens as usual.
export const CLICK_THROUGH_KEY='prem-project-click-through';
// {id: false} hides the impact metrics bar on a project's exploded hero view; missing shows stats as usual.
export const HERO_STATS_KEY='prem-project-hero-stats';
export const MAX_GRID_RANK=999;
export const PROJECT_CONTROL_PREFIX='portfolioProject.';
export const ORDER_CONTROL_PREFIX='portfolioOrder.';
export const DISPLAY_CONTROL_PREFIX='portfolioDisplay.';
export const CLICK_CONTROL_PREFIX='portfolioClick.';
export const STATS_CONTROL_PREFIX='portfolioStats.';
// Both follow the served content set, so a profile made on another set may name projects this one lacks.
export const isProjectSettingKey=key=>key.startsWith(PROJECT_CONTROL_PREFIX)||key.startsWith(ORDER_CONTROL_PREFIX)||key.startsWith(DISPLAY_CONTROL_PREFIX)||key.startsWith(CLICK_CONTROL_PREFIX)||key.startsWith(STATS_CONTROL_PREFIX);
export const heroDocumentIds=Object.freeze([...new Set(heroProjectScenes.map(id=>{
 const scene=explodedScenes[id];if(!scene)throw new Error(`Hero project scene "${id}" has no entry in explodedScenes`);
 return scene.documentId;
}))]);

function readProjectMap(key,valid,storage){
 let saved=null;
 try{saved=JSON.parse((storage===undefined?globalThis.localStorage:storage)?.getItem(key)||'null');}
 catch(error){console.warn(`Preference ${key} unreadable; using the catalog's projects and order`,error);}
 return saved&&typeof saved==='object'&&!Array.isArray(saved)?Object.fromEntries(Object.entries(saved).filter(([,value])=>valid(value))):{};
}
export const readGridProjects=storage=>readProjectMap(GRID_PROJECTS_KEY,value=>typeof value==='boolean',storage);
export const readGridOrder=storage=>readProjectMap(GRID_ORDER_KEY,value=>Number.isInteger(value)&&value>=0&&value<=MAX_GRID_RANK,storage);
export const readProjectDisplay=storage=>readProjectMap(PROJECT_DISPLAY_KEY,value=>PROJECT_DISPLAYS.includes(value),storage);
export const readProjectClickThrough=storage=>readProjectMap(CLICK_THROUGH_KEY,value=>typeof value==='boolean',storage);
export const readProjectHeroStats=storage=>readProjectMap(HERO_STATS_KEY,value=>typeof value==='boolean',storage);
export const clickLockedIds=clickThrough=>Object.keys(clickThrough).filter(id=>clickThrough[id]===false);
export const rankFromIds=ids=>Object.fromEntries(ids.map((id,index)=>[id,index]));

const shownAsHero=(id,{gridProjects={},projectDisplay={}})=>gridProjects[id]!==false&&projectDisplay[id]==='hero'&&heroDocumentIds.includes(id);
export function gridHiddenIds(state){
 const {gridProjects={},projectDisplay={}}=state;
 const hidden=new Set(Object.keys(gridProjects).filter(id=>gridProjects[id]===false));
 for(const id of Object.keys(projectDisplay))if(shownAsHero(id,state))hidden.add(id);
 return [...hidden];
}
// The hero views to build, in the list's order; empty keeps the hero section (and its code) out of the page.
export const heroShownIds=(documents,state)=>orderProjects(documents.filter(doc=>!doc.body),state.gridOrder).map(doc=>doc.id).filter(id=>shownAsHero(id,state));
export function orderProjects(documents,gridOrder={}){
 const ranked=documents.filter(doc=>Object.hasOwn(gridOrder,doc.id)).sort((a,b)=>gridOrder[a.id]-gridOrder[b.id]);
 return [...ranked,...documents.filter(doc=>!Object.hasOwn(gridOrder,doc.id))];
}
// HomeLayout's `arrange`: grid projects in the chosen order without the hidden ones; information cards keep their place.
export function arrangeGrid(documents,{hidden,gridOrder}){
 const projects=orderProjects(documents.filter(doc=>!doc.body),gridOrder);
 return [...projects,...documents.filter(doc=>doc.body)].filter(doc=>!hidden.includes(doc.id));
}
// Detail next/prev sequence: shown projects (including exploded hero) in the list's order, skipping hidden or click-locked ones.
export function orderedProjects(documents,{gridProjects={},gridOrder={},clickThrough={}}={}){
 return orderProjects(documents.filter(doc=>!doc.body),gridOrder).filter(doc=>gridProjects[doc.id]!==false&&clickThrough[doc.id]!==false);
}

// The projects the served content set puts on the home grid. A client can have several projects (Vodafone), so the
// project name follows it. The handle drags the row and moves it with the arrow keys (portfolio-order.js).
export function portfolioListMarkup(documents){
 return documents.map(doc=>{
  const id=escapeText(doc.id),label=escapeText([doc.client,doc.name].filter(Boolean).join(' · ')||doc.id);
  const hasHero=heroDocumentIds.includes(doc.id);
  const display=hasHero?`<select data-portfolio-display-control="${id}" aria-label="Where ${label} shows">${PROJECT_DISPLAYS.map(value=>`<option value="${value}">${value==='hero'?'Exploded hero':'Grid'}</option>`).join('')}</select>`:'';
  const stats=hasHero?`<label class="check portfolio-project-stats" data-portfolio-stats-wrap hidden><input type="checkbox" data-portfolio-stats-control="${id}" checked> Show stats</label>`:'';
  return `<li data-portfolio-project="${id}"><button class="portfolio-project-handle" type="button" data-portfolio-handle aria-label="Move ${label}" aria-describedby="portfolioOrderHint"></button><label class="check"><input type="checkbox" data-portfolio-project-control="${id}" checked> ${label}</label><label class="check portfolio-project-click"><input type="checkbox" data-portfolio-click-control="${id}" checked> Click-through</label>${display}${stats}</li>`;
 }).join('');
}
export function syncPortfolioList(list,state){
 const rows=[...list.querySelectorAll('[data-portfolio-project]')],byId=new Map(rows.map(row=>[row.dataset.portfolioProject,row]));
 const ordered=orderProjects(rows.map(row=>({id:row.dataset.portfolioProject})),state.gridOrder).map(({id})=>byId.get(id));
 if(ordered.some((row,index)=>row!==rows[index]))list.append(...ordered);
 for(const row of ordered){
  const id=row.dataset.portfolioProject;row.querySelector('[data-portfolio-project-control]').checked=state.gridProjects[id]!==false;
  row.querySelector('[data-portfolio-click-control]').checked=state.clickThrough?.[id]!==false;
  const display=row.querySelector('[data-portfolio-display-control]');if(display)display.value=state.projectDisplay[id]||'grid';
  const statsWrap=row.querySelector('[data-portfolio-stats-wrap]'),statsInput=row.querySelector('[data-portfolio-stats-control]');
  if(statsWrap)statsWrap.hidden=state.projectDisplay[id]!=='hero';
  if(statsInput)statsInput.checked=state.heroStats?.[id]!==false;
 }
}
