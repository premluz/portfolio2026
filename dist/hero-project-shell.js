import {EXPLODED_DEFAULTS,EXPLODED_FLAT_MEDIA,explodedFlat,sceneScale,editorialSceneScale,explodedViewMarkup} from './exploded-view.js';
import {heroProjectBriefMarkup,heroProjectLeadMarkup,heroProjectHeadBarMarkup} from './hero-project-brief.js';

// Synchronous shell geometry for hero projects, so project copy renders immediately on first paint and the
// image-hero ghost matches the expected hero width and height before hero-projects.js finishes importing.
// Parity with resolved scenes/captures is asserted in tests/exploded-view.mjs.
export const HERO_SCENE_FRAMES=Object.freeze({
 merlin:Object.freeze({width:1760,height:990,fit:Object.freeze({width:.76,height:.7,narrowBelow:700,narrowWidth:.9}),poseY:.07,radius:22}),
 'vodafone-iot':Object.freeze({width:1760,height:990,fit:Object.freeze({width:.76,height:.7,narrowBelow:700,narrowWidth:.9}),poseY:.08,radius:22}),
 bastion:Object.freeze({width:393,height:852,fit:Object.freeze({width:.5,height:.7,narrowBelow:700,narrowWidth:.4}),poseY:-.03,radius:56}),
 tracr:Object.freeze({width:1440,height:900,fit:EXPLODED_DEFAULTS.fit,poseY:.08,radius:22}),
 playstation:Object.freeze({width:1440,height:900,fit:EXPLODED_DEFAULTS.fit,poseY:.08,radius:22}),
 'gala-defi':Object.freeze({width:1152,height:720,fit:EXPLODED_DEFAULTS.fit,poseY:.08,radius:18})
});
const DEFAULT_FRAME=Object.freeze({width:1760,height:990,fit:EXPLODED_DEFAULTS.fit,poseY:0,radius:22});

export function heroProjectShellScene(id,index){
 const frame=HERO_SCENE_FRAMES[id]||DEFAULT_FRAME;
 return {id,documentId:id,mirrored:Boolean(index%2),width:frame.width,height:frame.height,fit:frame.fit,pose:{from:{rx:0,ry:0,rz:0,y:frame.poseY},to:{rx:0,ry:0,rz:0,y:frame.poseY}},layers:[{id:'base',x:0,y:0,width:frame.width,height:frame.height,radius:frame.radius,shift:[0,0]}]};
}

export function heroProjectSectionMarkup(scene,doc,{clickThrough=()=>true,showStats=()=>true,controls='',shell=false}={}){
 const title=doc.client||doc.name;
 return explodedViewMarkup(scene,{href:'#'+doc.id,title,year:doc.year||'',lead:heroProjectLeadMarkup(doc),stageActions:heroProjectHeadBarMarkup(doc,{readMore:clickThrough(doc.id),showStats:showStats(doc.id)}),controls,after:heroProjectBriefMarkup(doc,{readMore:clickThrough(doc.id)}),shell});
}

export function heroProjectShellMarkup(documentIds,store,{clickThrough=()=>true,showStats=()=>true}={}){
 return documentIds.map((id,index)=>{
  const doc=store.get(id);if(!doc)return '';
  return heroProjectSectionMarkup(heroProjectShellScene(id,index),doc,{clickThrough,showStats,shell:true});
 }).join('');
}

export function applyGhostSize(stage,scene,scale,{y=0}={}){
 if(!stage||!(scale>0))return;
 const radius=(scene.layers?.[0]?.radius??0)*scale;
 stage.style.setProperty('--exploded-ghost-w',(scene.width*scale).toFixed(1)+'px');
 stage.style.setProperty('--exploded-ghost-h',(scene.height*scale).toFixed(1)+'px');
 stage.style.setProperty('--exploded-ghost-y',y.toFixed(1)+'px');
 stage.style.setProperty('--exploded-ghost-r',radius.toFixed(1)+'px');
 stage.style.setProperty('--exploded-ghost-max-h','none');
}

export function sizeHeroShell(section,scene,{environment=globalThis}={}){
 const doc=section.ownerDocument,stage=section.querySelector('.exploded-view-stage'),canvas=section.querySelector('.exploded-view-visual')||stage,head=section.querySelector('.exploded-view-head');
 if(!stage)return;
 const layout=doc.documentElement.dataset.heroProjectLayout||'default';
 const flat=explodedFlat(doc,environment.matchMedia?.(EXPLODED_FLAT_MEDIA)||null);
 if(layout==='editorial'){
  const width=canvas.clientWidth||stage.clientWidth,viewportHeight=environment.innerHeight||900;
  if(!(width>0))return;
  const scale=editorialSceneScale(scene,{width,viewportHeight},{flat}),height=scene.height*scale;
  canvas.style.setProperty('--exploded-editorial-center',(height/2).toFixed(1)+'px');
  canvas.style.setProperty('--exploded-editorial-height',height.toFixed(1)+'px');
  applyGhostSize(stage,scene,scale,{y:0});
  return;
 }
 if(layout==='split'){
  const width=canvas.clientWidth||stage.clientWidth,height=canvas.clientHeight||stage.clientHeight;
  if(!(width>0&&height>0))return;
  applyGhostSize(stage,scene,sceneScale(scene,{width,height},{flat,split:true}),{y:0});
  return;
 }
 const style=head&&environment.getComputedStyle?.(head),inFlow=Boolean(style)&&style.position!=='absolute';
 const offset=inFlow?head.offsetTop+head.offsetHeight:0,area=stage.clientHeight-offset;
 if(!(stage.clientWidth>0&&area>0))return;
 const scale=sceneScale(scene,{width:stage.clientWidth,height:area},{flat,split:false}),height=scene.height*scale,poseY=scene.pose?.to?.y??0;
 if(inFlow){
  const gap=Number.parseFloat(style.paddingBottom)||0,center=height/2-poseY*area;
  stage.style.setProperty('--exploded-scene-center',center.toFixed(1)+'px');
  stage.style.setProperty('--exploded-scene-fit',(center+poseY*area+height/2+gap).toFixed(1)+'px');
 }
 applyGhostSize(stage,scene,scale,{y:poseY*area});
}

export function sizeHeroShells(root,documentIds,options={}){
 const nodes=root?.querySelectorAll?.(':scope > [data-exploded-shell="true"]')||[];
 nodes.forEach((section,index)=>{
  const id=section.dataset.explodedView||documentIds[index];
  if(id)sizeHeroShell(section,heroProjectShellScene(id,index),options);
 });
}
