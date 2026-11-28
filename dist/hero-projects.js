import {content} from './content/local.js';
import {explodedCaptures} from './exploded-captures.js';
import {explodedScenes,heroProjectScenes} from './exploded-scenes.js';
import {resolveScene,mirrorScene,explodedViewMarkup,ExplodedView} from './exploded-view.js';

// Hero projects: selected projects under the home hero, each a full-viewport exploded view of its interface.
// Wording and the link come from the project document, so renaming a project updates it here.
// home-layout.js imports this module on demand, the first time the section is shown.
// A scene may name a `decor`: a bespoke extra for that project only, loaded with it. A decor module exports
// mountDecor(stage,{reduced}) returning {paint(e), destroy()}; paint hears the explode progress every frame.
const DECOR=Object.freeze({'bastion-card':()=>import('./bastion-card.js')});
// Every second project leans the other way, so a run of them alternates instead of repeating one slant.
const scenes=new Map(heroProjectScenes.map((id,index)=>{const scene=resolveScene(explodedScenes[id],explodedCaptures);return [id,index%2?mirrorScene(scene):scene];}));

export function heroProjectsMarkup(store=content){
 const views=[...scenes.values()].map(scene=>{
  const doc=store.get(scene.documentId);if(!doc)throw new Error(`Hero project scene "${scene.id}" references missing document ${scene.documentId}`);
  return explodedViewMarkup(scene,{href:'#'+doc.id,eyebrow:doc.category,title:doc.client||doc.name,summary:doc.name,action:doc.prototype?.url?{label:doc.prototype.label||'View prototype',url:doc.prototype.url}:null});
 });
 return views.join('');
}
function mountDecor(view,name,options,decors){
 const load=DECOR[name];if(!load)throw new Error(`Exploded scene "${view.scene.id}" names unknown decor "${name}"`);
 load().then(module=>{if(view.dead)return;const decor=module.mountDecor(view.stage,options);decors.push(decor);view.onPaint=e=>decor.paint(e);view.schedule();});
}
export function mountHeroProjects(root,options){
 root.innerHTML=heroProjectsMarkup();const decors=[];
 const views=[...root.querySelectorAll('[data-exploded-view]')].map(node=>{
  const scene=scenes.get(node.dataset.explodedView),view=new ExplodedView(node,scene,options);
  if(scene.decor)mountDecor(view,scene.decor,options,decors);
  return view;
 });
 return {destroy(){for(const view of views)view.destroy();for(const decor of decors)decor.destroy();root.replaceChildren();}};
}
