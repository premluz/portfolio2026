import {content} from './content/local.js';
import {explodedCaptures as capturedRecords} from './exploded-captures.js';
import {explodedManualCaptures} from './exploded-manual.js';
import {explodedScenes,heroProjectScenes,heroProjectCarousels} from './exploded-scenes.js';
import {resolveScene,mirrorScene,mergeCaptures} from './exploded-view.js';
import {ExplodedView} from './exploded-stage.js';
import {ExplodedCarousel,carouselMarkup} from './exploded-carousel.js';
import {heroProjectSectionMarkup} from './hero-project-shell.js';

// Hero projects: the projects set to Exploded hero in Content › Portfolio, in the list's order, under the home hero,
// each a full-viewport exploded view of its interface.
// Wording and the link come from the project document, so renaming a project updates it here. The stage carries
// only the client name (plus, with the Hero project lead setting, a short title, one sentence and the tags); the brief
// under it (hero-project-brief.js) carries the copy, actions and glance facts.
// home-layout.js imports this module on demand, the first time the section is shown.
// A scene may name a `decor`: a bespoke extra for that project only, loaded with it. A decor module exports
// mountDecor(stage,{reduced}) returning {paint(e), destroy()}; paint hears the explode progress every frame.
const explodedCaptures=mergeCaptures(capturedRecords,explodedManualCaptures);
const DECOR=Object.freeze({'bastion-card':()=>import('./bastion-card.js')});
// Every second project leans the other way, so a run of them alternates instead of repeating one slant.
// A carousel's other scenes lean with their first.
const lean=(id,index)=>{const scene=resolveScene(explodedScenes[id],explodedCaptures);return index%2?mirrorScene(scene):scene;};
const sceneOfDocument=new Map(heroProjectScenes.map(id=>[explodedScenes[id].documentId,id]));
function heroViews(documentIds){
 return documentIds.map((documentId,index)=>{
  const id=sceneOfDocument.get(documentId);if(!id)throw new Error(`Project ${documentId} is set to Exploded hero but has no hero scene`);
  return {scene:lean(id,index),carousel:heroProjectCarousels[id]?.map(other=>lean(other,index))};
 });
}

export function heroProjectsMarkup(views,store=content,{clickThrough=()=>true,showStats=()=>true}={}){
 return views.map(({scene,carousel})=>{
  const doc=store.get(scene.documentId);if(!doc)throw new Error(`Hero project scene "${scene.id}" references missing document ${scene.documentId}`);
  const title=doc.client||doc.name;
  return heroProjectSectionMarkup(scene,doc,{clickThrough,showStats,controls:carousel?carouselMarkup(carousel,title):''});
 }).join('');
}
function mountDecor(view,name,options,decors){
 const load=DECOR[name];if(!load)throw new Error(`Exploded scene "${view.scene.id}" names unknown decor "${name}"`);
 load().then(module=>{if(view.dead)return;const decor=module.mountDecor(view.stage,options);decors.push(decor);view.onPaint=e=>decor.paint(e);view.schedule();});
}
function preloadHeroViews(views,{environment=globalThis}={}){
 let cancelled=false;
 if(!environment.navigator?.connection?.saveData){
  (async()=>{
   for(const view of views){if(cancelled)return;await view.preload();}
   if(!cancelled)environment.dispatchEvent?.(new environment.Event('hero-projects-preloaded'));
  })();
 }
 return ()=>{cancelled=true;};
}
export function mountHeroProjects(root,documentIds,options){
 const shown=heroViews(documentIds),byScene=new Map(shown.map(entry=>[entry.scene.id,entry]));
 const existing=[...root.querySelectorAll(':scope > [data-exploded-view]')];
 const reuse=existing.length===shown.length&&existing.every((node,index)=>node.dataset.explodedView===shown[index].scene.id&&node.dataset.explodedShell==='true');
 if(reuse){
  for(const node of existing){
   delete node.dataset.explodedShell;
   const {scene,carousel}=byScene.get(node.dataset.explodedView);
   if(carousel&&!node.querySelector('.exploded-carousel')){
    const doc=content.get(scene.documentId);
    node.querySelector('.exploded-view-visual')?.insertAdjacentHTML('beforeend',carouselMarkup(carousel,doc?.client||doc?.name||''));
   }
  }
 }else{
  root.innerHTML=heroProjectsMarkup(shown,content,options);
 }
 const decors=[],pickers=[];
 const views=[...root.querySelectorAll('[data-exploded-view]')].map((node,index)=>{
  const {scene,carousel}=byScene.get(node.dataset.explodedView),view=new ExplodedView(node,scene,{...options,priority:index===0});
  if(scene.decor)mountDecor(view,scene.decor,options,decors);
  if(carousel)pickers.push(new ExplodedCarousel(view,carousel,options));
  return view;
 });
 const cancelPreload=preloadHeroViews(views,options);
 return {destroy(){cancelPreload();for(const picker of pickers)picker.destroy();for(const view of views)view.destroy();for(const decor of decors)decor.destroy();root.replaceChildren();}};
}
