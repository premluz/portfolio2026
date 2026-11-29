import {content} from './content/local.js';
import {explodedCaptures} from './exploded-captures.js';
import {explodedScenes,heroProjectScenes,heroProjectCarousels} from './exploded-scenes.js';
import {resolveScene,mirrorScene,explodedViewMarkup} from './exploded-view.js';
import {ExplodedView} from './exploded-stage.js';
import {ExplodedCarousel,carouselMarkup} from './exploded-carousel.js';
import {heroProjectBriefMarkup} from './hero-project-brief.js';

// Hero projects: selected projects under the home hero, each a full-viewport exploded view of its interface.
// Wording and the link come from the project document, so renaming a project updates it here. The stage carries
// only the client name; the brief under it (hero-project-brief.js) carries the copy, actions and glance facts.
// home-layout.js imports this module on demand, the first time the section is shown.
// A scene may name a `decor`: a bespoke extra for that project only, loaded with it. A decor module exports
// mountDecor(stage,{reduced}) returning {paint(e), destroy()}; paint hears the explode progress every frame.
const DECOR=Object.freeze({'bastion-card':()=>import('./bastion-card.js')});
// Every second project leans the other way, so a run of them alternates instead of repeating one slant.
// A carousel's other scenes lean with their first.
const lean=(id,index)=>{const scene=resolveScene(explodedScenes[id],explodedCaptures);return index%2?mirrorScene(scene):scene;};
const scenes=new Map(heroProjectScenes.map((id,index)=>[id,lean(id,index)]));
const carousels=new Map(heroProjectScenes.filter(id=>heroProjectCarousels[id]).map(id=>[id,heroProjectCarousels[id].map(other=>lean(other,heroProjectScenes.indexOf(id)))]));

export function heroProjectsMarkup(store=content){
 const views=[...scenes.values()].map(scene=>{
  const doc=store.get(scene.documentId);if(!doc)throw new Error(`Hero project scene "${scene.id}" references missing document ${scene.documentId}`);
  const title=doc.client||doc.name,carousel=carousels.get(scene.id);
  return explodedViewMarkup(scene,{href:'#'+doc.id,title,controls:carousel?carouselMarkup(carousel,title):'',after:heroProjectBriefMarkup(doc)});
 });
 return views.join('');
}
function mountDecor(view,name,options,decors){
 const load=DECOR[name];if(!load)throw new Error(`Exploded scene "${view.scene.id}" names unknown decor "${name}"`);
 load().then(module=>{if(view.dead)return;const decor=module.mountDecor(view.stage,options);decors.push(decor);view.onPaint=e=>decor.paint(e);view.schedule();});
}
export function mountHeroProjects(root,options){
 root.innerHTML=heroProjectsMarkup();const decors=[],pickers=[];
 const views=[...root.querySelectorAll('[data-exploded-view]')].map(node=>{
  const scene=scenes.get(node.dataset.explodedView),view=new ExplodedView(node,scene,options);
  if(scene.decor)mountDecor(view,scene.decor,options,decors);
  if(carousels.has(scene.id))pickers.push(new ExplodedCarousel(view,carousels.get(scene.id),options));
  return view;
 });
 return {destroy(){for(const picker of pickers)picker.destroy();for(const view of views)view.destroy();for(const decor of decors)decor.destroy();root.replaceChildren();}};
}
