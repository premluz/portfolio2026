import {extrusionFaces} from './gallery-extrusion.js';
import {ImageDecodeGate} from './image-handoff.js';
import {EXPLODED_FLAT_MEDIA,EXPLODED_FLAT_ALL_ATTRIBUTE,HERO_PROJECT_LAYOUT_ATTRIBUTE,explodedFlat,sceneLayers,layerSource,clipSource,sceneTheme,visibleFaces,faceShade,explodedProgress,smooth,sceneTransform,flatSceneTransform,scenePose,sceneScale,editorialSceneScale,layerTransform,flatLayerTransform,shadowTransform} from './exploded-view.js';
import {applyGhostSize} from './hero-project-shell.js';

// The DOM half of the exploded view (the pure geometry is exploded-view.js). One stage can hold several layer sets, one per
// scene, so a carousel (exploded-carousel.js) can swap them on one plane; a project with one scene has one set.
const place=(node,rect)=>Object.assign(node.style,{left:rect.x+'px',top:rect.y+'px',width:rect.width+'px',height:rect.height+'px',borderRadius:(rect.radius||0)+'px'});
function edgeNode(layer,scene,document){
 const edge=document.createElement('span');edge.className='exploded-layer-edge';
 for(const face of visibleFaces(extrusionFaces(layer.width,layer.height,layer.radius||0,layer.thickness),scene)){
  const wall=document.createElement('i');
  Object.assign(wall.style,{left:face.x+'px',top:face.y+'px',width:face.width+'px',height:face.height+'px',transform:`rotateZ(${face.turn}deg) rotateX(90deg) translateY(${-face.height}px)`});
  wall.style.setProperty('--exploded-shade',faceShade(face.turn,scene).toFixed(3));edge.append(wall);
 }
 return edge;
}
function clipNode(layer,theme,document){
 const video=document.createElement('video');video.className='exploded-layer-clip';
 Object.assign(video,{muted:true,loop:true,playsInline:true,preload:'none',disablePictureInPicture:true,width:layer.width,height:layer.height});
 video.dataset.clipSrc=clipSource(layer,theme);
 video.setAttribute('muted','');video.setAttribute('aria-hidden','true');
 video.addEventListener('playing',()=>{video.dataset.playing='true';});
 return video;
}
function layerNode(layer,scene,document,theme,{clips,flat,priority,isBase,base}){
 const node=document.createElement('div'),image=document.createElement('img');
 node.className='exploded-layer';node.dataset.explodedLayer=layer.id;node.dataset.edge=layer.edge;
 place(node,flat?{...layer,x:layer.x-base.x,y:layer.y-base.y}:layer);
 Object.assign(image,{alt:'',decoding:'async',loading:'eager',fetchPriority:priority?(isBase?'high':'auto'):'low',width:layer.width,height:layer.height});
 image.src=layerSource(layer,theme);
 if(!flat)node.append(edgeNode(layer,scene,document));
 node.append(image,...(clips&&layer.clip?[clipNode(layer,theme,document)]:[]));
 return {node,image};
}
function layerSet(scene,document,theme,{clips,flat,priority}){
 const base=scene.layers[0],node=document.createElement('div');node.className='exploded-view-set';node.hidden=true;
 const ground=document.createElement('div');ground.className='exploded-view-ground';place(ground,base);
 if(!flat)ground.style.transform=`translateZ(${-base.thickness-1}px)`;
 const frame=flat?document.createElement('div'):null;
 if(frame){frame.className='exploded-view-frame';place(frame,base);}
 const shadowBox=flat?null:document.createElement('div');if(shadowBox){shadowBox.className='exploded-view-shadows';place(shadowBox,base);}
 const kept=new Set(sceneLayers(scene,flat)),layers=[];
 scene.layers.forEach((layer,sceneIndex)=>{if(kept.has(layer))layers.push({layer,sceneIndex,...layerNode(layer,scene,document,theme,{clips,flat,priority,isBase:sceneIndex===0,base})});});
 const shadows=flat?[]:layers.slice(1).map(({layer,sceneIndex})=>{const shadow=document.createElement('i');place(shadow,{...layer,x:layer.x-base.x,y:layer.y-base.y});shadowBox.append(shadow);return {layer,sceneIndex,node:shadow};});
 if(frame){frame.append(...layers.map(item=>item.node));node.append(ground,frame);}
 else node.append(ground,layers[0].node,...(shadowBox?[shadowBox]:[]),...layers.slice(1).map(item=>item.node));
 return {scene,theme,node,ground,frame,shadowBox,layers,shadows,ready:false};
}
// Ready means decoded, not just downloaded: Chromium decodes a still only when its pane first rasters, so a section reached
// by a fast scroll showed empty panes for 50-300 ms (FACT-014). A still that fails to load still counts, as before.
function watchSetReady(set,onReady){
 const waiting=new Set(set.layers.map(item=>item.image));
 const settle=image=>{if(waiting.delete(image)&&!waiting.size){set.ready=true;onReady(set);}};
 set.gates=set.layers.map(({image})=>{image.addEventListener('error',()=>settle(image),{once:true});return new ImageDecodeGate(image,()=>settle(image));});
}

// A layer at home: on its captured place along the plane, fully opaque.
const HOME=Object.freeze({x:0,fade:1});
const fadeValue=fade=>fade<1?fade.toFixed(3):'';

export class ExplodedView{
 // `onPaint(e)` hears the explode progress every frame, so a project's own extras can move with its layers.
 constructor(root,scene,{reduced=()=>false,flat,priority=false,environment=globalThis,onPaint=()=>{}}={}){
  this.root=root;this.scene=scene;this.reduced=reduced;this.priority=Boolean(priority);this.environment=environment;this.document=root.ownerDocument;this.onPaint=onPaint;
  this.stage=root.querySelector('.exploded-view-stage');this.canvas=root.querySelector('.exploded-view-visual')||this.stage;this.head=root.querySelector('.exploded-view-head');this.carousel=root.querySelector('.exploded-carousel');this.offset=0;this.plane=root.querySelector('[data-exploded-scene]');
  this.flatMedia=typeof flat==='function'?null:environment.matchMedia?.(EXPLODED_FLAT_MEDIA)||null;
  this.isFlat=typeof flat==='function'?flat:()=>explodedFlat(this.document,this.flatMedia);
  this.flat=Boolean(this.isFlat());this.root.dataset.explodedFlat=String(this.flat);
  this.onScroll=()=>this.schedule();
  this.onFlatChange=()=>{if(!this.dead&&Boolean(this.isFlat())!==this.flat)this.syncMode();};
  this.flatMedia?.addEventListener?.('change',this.onFlatChange);
  this.flatSetting=typeof flat==='function'?null:new environment.MutationObserver(this.onFlatChange);
  this.flatSetting?.observe(this.document.documentElement,{attributes:true,attributeFilter:[EXPLODED_FLAT_ALL_ATTRIBUTE]});
  this.layoutSetting=new environment.MutationObserver(()=>{if(!this.dead){this.measure();this.schedule();}});
  this.layoutSetting.observe(this.document.documentElement,{attributes:true,attributeFilter:[HERO_PROJECT_LAYOUT_ATTRIBUTE]});
  this.readyPromise=new Promise(resolve=>{this.resolveReady=resolve;});
  // Size every hero ghost immediately (even below-the-fold projects) so placeholders match expected dimensions.
  this.measure();
  // The first hero project peeks into the initial viewport, so build its stills immediately at high priority.
  if(this.priority)this.build();
  this.observer=new environment.IntersectionObserver(([entry])=>this.setActive(entry.isIntersecting),{rootMargin:'50% 0px'});
  this.observer.observe(root);
 }
 layoutMode(){return this.document.documentElement.dataset.heroProjectLayout||'default';}
 isSplit(){return this.layoutMode()==='split';}
 isEditorial(){return this.layoutMode()==='editorial';}
 clearStageVars(){
  for(const name of ['--exploded-scene-center','--exploded-scene-fit','--exploded-carousel-room'])this.stage.style.removeProperty(name);
  for(const name of ['--exploded-editorial-center','--exploded-editorial-height'])this.canvas.style.removeProperty(name);
 }
 // The head overlays the stage unless Hero project lead or editorial puts it in flow; split & editorial give the visual its own box.
 measure(){
  if(this.isSplit()){
   this.offset=0;this.clearStageVars();
   const width=this.canvas.clientWidth||this.stage.clientWidth,height=this.canvas.clientHeight||this.stage.clientHeight;
   if(width>0&&height>0)applyGhostSize(this.stage,this.scene,sceneScale(this.scene,{width,height},{flat:this.flat,split:true}),{y:0});
   return;
  }
  if(this.isEditorial()){
   this.offset=0;for(const name of ['--exploded-scene-center','--exploded-scene-fit','--exploded-carousel-room'])this.stage.style.removeProperty(name);
   const {scene}=this,width=this.canvas.clientWidth||this.stage.clientWidth,viewportHeight=this.environment.innerHeight||900;
   if(!(width>0))return;
   const scale=editorialSceneScale(scene,{width,viewportHeight},{flat:this.flat}),height=scene.height*scale;
   const layers=this.flat?[]:[scene,...(this.sets||[]).map(set=>set.scene)].flatMap(item=>sceneLayers(item,this.flat));
   const above=Math.max(0,...layers.map(layer=>-(layer.y+Math.min(0,layer.shift?.[1]??0))))*scale;
   const below=Math.max(0,...layers.map(layer=>layer.y+layer.height+Math.max(0,layer.shift?.[1]??0)-scene.height))*scale;
   const pickerGap=Number.parseFloat(this.environment.getComputedStyle(this.stage).getPropertyValue('--exploded-carousel-gap'))||48;
   const pickerRoom=this.carousel?.offsetHeight?this.carousel.offsetHeight+pickerGap:0;
   this.canvas.style.setProperty('--exploded-editorial-center',(above+height/2).toFixed(1)+'px');
   this.canvas.style.setProperty('--exploded-editorial-height',(above+height+below+pickerRoom).toFixed(1)+'px');
   applyGhostSize(this.stage,scene,scale,{y:0});
   return;
  }
  for(const name of ['--exploded-editorial-center','--exploded-editorial-height'])this.canvas.style.removeProperty(name);
  const style=this.head&&this.environment.getComputedStyle(this.head),inFlow=Boolean(style)&&style.position!=='absolute';
  this.offset=inFlow?this.head.offsetTop+this.head.offsetHeight:0;
  const {scene}=this,area=this.stage.clientHeight-this.offset;
  if(!(this.stage.clientWidth>0&&area>0))return;
  const scale=sceneScale(scene,{width:this.stage.clientWidth,height:area},{flat:this.flat}),height=scene.height*scale;
  applyGhostSize(this.stage,scene,scale,{y:(scene.pose.to.y??0)*area});
  if(!inFlow){for(const name of ['--exploded-scene-center','--exploded-scene-fit'])this.stage.style.removeProperty(name);return;}
  const gap=Number.parseFloat(style.paddingBottom)||0;
  // Panels may run past the base (Vodafone's lower cards): every scene this stage has shown counts, at full lift.
  const layers=this.flat?[]:[scene,...(this.sets||[]).map(set=>set.scene)].flatMap(item=>sceneLayers(item,this.flat));
  const above=Math.max(0,...layers.map(layer=>-(layer.y+Math.min(0,layer.shift?.[1]??0))))*scale;
  const below=Math.max(0,...layers.map(layer=>layer.y+layer.height+Math.max(0,layer.shift?.[1]??0)-scene.height))*scale;
  const ys=this.flat?[scene.pose.to.y??0]:[scene.pose.from.y??0,scene.pose.to.y??0],center=above+height/2-Math.min(...ys)*area;
  this.stage.style.setProperty('--exploded-scene-center',center.toFixed(1)+'px');
  this.stage.style.setProperty('--exploded-scene-fit',(center+Math.max(...ys)*area+height/2+below+gap).toFixed(1)+'px');
  // The scene picker sits below the scene, never over it, so the stage keeps room for it (zero while the setting hides it).
  this.stage.style.setProperty('--exploded-carousel-room',(this.carousel?.offsetHeight??0)+'px');
 }
 allowClips(){return !this.reduced()&&!this.environment.navigator?.connection?.saveData;}
 whenReady(){return this.readyPromise;}
 preload(){if(!this.dead&&!this.built)this.build();return this.readyPromise;}
 build(){
  if(this.built)return;
  const {scene,document}=this;
  Object.assign(this.plane.style,{width:scene.width+'px',height:scene.height+'px'});
  this.sets=[];const set=this.addScene(scene,{priority:this.priority});this.setMix([{set,layers:scene.layers.map(()=>HOME)}]);
  this.measure();this.resize=new this.environment.ResizeObserver(()=>{this.measure();this.schedule();});this.resize.observe(this.stage);if(this.canvas!==this.stage)this.resize.observe(this.canvas);if(this.head)this.resize.observe(this.head);if(this.carousel)this.resize.observe(this.carousel);
  // The site theme can change while the page is open (Settings, or the system scheme under `system`): swap each image.
  this.themes=new this.environment.MutationObserver(()=>this.applyTheme());this.themes.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  this.built=true;
 }
 // Builds a scene's set once (its images start loading then) and returns it. Every scene shares the plane, its pose and size.
 addScene(scene,{priority=false}={}){
  const found=this.sets.find(set=>set.scene.id===scene.id);if(found)return found;
  const set=layerSet(scene,this.document,sceneTheme(scene,this.document),{clips:this.allowClips(),flat:this.flat,priority});
  this.plane.append(set.node);this.sets.push(set);if(this.built)this.measure();
  watchSetReady(set,settled=>{if(this.dead)return;if(settled===this.sets[0]){this.root.dataset.explodedReady='true';this.resolveReady();}this.syncClips();});
  return set;
 }
 syncMode(){
  this.flat=Boolean(this.isFlat());this.root.dataset.explodedFlat=String(this.flat);this.measure();
  if(!this.built)return;
  const scenes=this.sets.map(set=>set.scene),mixScenes=this.mix.map(item=>({id:item.set.scene.id,layers:item.layers}));
  this.plane.replaceChildren();this.sets=[];delete this.root.dataset.explodedReady;
  scenes.forEach((scene,index)=>this.addScene(scene,{priority:this.priority&&index===0}));
  this.setMix(mixScenes.map(({id,layers})=>({set:this.sets.find(set=>set.scene.id===id),layers})));
  if(this.active&&!this.flat)this.environment.addEventListener('scroll',this.onScroll,{passive:true});
  else this.environment.removeEventListener('scroll',this.onScroll);
 }
 // What is on screen: each entry is a set and, per layer in scene order, `x` (capture pixels along the plane's own x axis)
 // and `fade`. Sets not listed are hidden. The prototype dialog grows from the ground image of the most visible set.
 setMix(mix){
  this.mix=mix;const top=mix.reduce((best,item)=>item.layers[0].fade>best.layers[0].fade?item:best,mix[0]);
  const swapping=mix.length>1||mix.some(item=>item.layers.some(layer=>layer.fade<1));
  for(const set of this.sets){
   set.node.hidden=!mix.some(item=>item.set===set);
   const image=set.layers[0].image;
   if(set===top.set)image.dataset.explodedFocus='';else delete image.dataset.explodedFocus;
  }
  const settled=swapping?null:top.set;
  if(swapping!==this.swapping||settled!==this.settledSet){this.swapping=swapping;this.settledSet=settled;this.syncClips();}
  this.schedule();
 }
 applyTheme(){
  if(this.dead)return;
  for(const set of this.sets){
   const theme=sceneTheme(set.scene,this.document);if(theme===set.theme)continue;set.theme=theme;
   for(const {layer,node,image} of set.layers){
    const source=layerSource(layer,theme),video=node.querySelector(':scope>video'),clip=clipSource(layer,theme);
    if(!image.src.endsWith(source))image.src=source;
    if(video){video.dataset.clipSrc=clip;if(video.getAttribute('src')&&!video.src.endsWith(clip)){delete video.dataset.playing;video.src=clip;}}
   }
  }
  this.syncClips();
 }
 // Clips hydrate and play only once stills are ready, while their set is shown, settled and near the screen.
 restartClips(scene){
  const set=this.sets?.find(item=>item.scene.id===scene.id);
  if(!set)return;
  set.restartPending=true;
  for(const video of set.node.querySelectorAll(':scope .exploded-layer-clip')){
   // Hide the old frame during the slide so the poster travels cleanly; seek runs once the swap settles.
   delete video.dataset.playing;
   if(!this.swapping&&!set.node.hidden&&video.currentTime!==0)video.currentTime=0;
  }
 }
 syncClips(){
  for(const set of this.sets||[])for(const video of set.node.querySelectorAll(':scope .exploded-layer-clip')){
   if(this.swapping||!this.active||set.node.hidden||!set.ready){video.pause();continue;}
   if(!video.getAttribute('src')&&video.dataset.clipSrc){video.preload='auto';video.src=video.dataset.clipSrc;}
   if(set.restartPending&&video.currentTime!==0)video.currentTime=0;
   // A browser may refuse autoplay (the still then simply stays); pause() interrupting a pending play() is expected.
   video.play().catch(error=>{if(error.name!=='NotAllowedError'&&error.name!=='AbortError')throw error;});
  }
  if(!this.swapping)for(const set of this.sets||[])if(!set.node.hidden&&set.ready)set.restartPending=false;
 }
 setActive(active){
  if(this.dead||active===this.active)return;this.active=active;
  if(!active){this.environment.removeEventListener('scroll',this.onScroll);if(this.built)this.syncClips();return;}
  if(!this.built)this.build();
  // The browser may drop a decode it made long ago; asking again as the section nears is free while it is still held.
  else for(const set of this.sets)for(const gate of set.gates)void gate.check();
  if(!this.flat)this.environment.addEventListener('scroll',this.onScroll,{passive:true});
  this.schedule();this.syncClips();
 }
 schedule(){if(this.dead||this.frame)return;this.frame=this.environment.requestAnimationFrame(()=>{this.frame=0;this.update();});}
 update(){
  // A repaint can be asked for before the section has come near the screen (a decor arriving); nothing is built yet.
  if(!this.built)return;
  const still=this.reduced(),split=this.isSplit(),editorial=this.isEditorial(),framed=split||editorial;
  const box=framed&&this.canvas.clientWidth>0?this.canvas:this.stage;
  const stage={width:box.clientWidth,height:framed?box.clientHeight:this.stage.clientHeight-this.offset};
  const scale=editorial?editorialSceneScale(this.scene,{width:stage.width,viewportHeight:this.environment.innerHeight||900},{flat:this.flat}):sceneScale(this.scene,stage,{flat:this.flat,split});
  this.root.dataset.explodedReduced=String(still);
  if(this.flat){this.paintFlat(stage,scale,framed);return;}
  const rect=this.root.getBoundingClientRect();
  // Reduced motion shows the finished composition and never animates.
  this.paint(still?1:explodedProgress({top:rect.top+this.offset,viewport:this.environment.innerHeight}),stage,scale,framed);
 }
 paintFlat(stage,scale,framed=false){
  const {scene}=this;
  this.plane.style.transform=flatSceneTransform(scene,scale,stage.height,{split:framed});
  for(const {set,layers:slide} of this.mix){
   const base=slide[0],sliding=slide.some(item=>item.fade<1);
   set.ground.style.transform=flatLayerTransform(base.x);set.ground.style.opacity=fadeValue(base.fade);
   if(set.frame)set.frame.style.transform=flatLayerTransform(base.x);
   set.node.toggleAttribute('data-sliding',sliding);
   for(const {sceneIndex,node} of set.layers){
    const {x,fade}=slide[sceneIndex]??HOME;
    node.style.transform=flatLayerTransform(set.frame?x-base.x:x);
    if(fade<1)node.style.setProperty('--exploded-fade',fade.toFixed(3));else node.style.removeProperty('--exploded-fade');
   }
  }
  this.onPaint(0);
  if(!this.exploded){this.exploded=true;this.root.dispatchEvent(new this.environment.Event('exploded-view-settled'));}
 }
 paint(p,stage,scale,framed=false){
  const {scene}=this,e=smooth(p,scene.timing.explode);
  this.plane.style.transform=sceneTransform(scenePose(scene,p),scale,stage.height,{split:framed});
  for(const {set,layers:slide} of this.mix){
   const base=slide[0],sliding=slide.some(item=>item.fade<1);
   // The ground and the shadow sheet travel with the base; each shadow follows its own card relative to it.
   set.ground.style.transform=`translate3d(${base.x.toFixed(1)}px,0,${-set.layers[0].layer.thickness-1}px)`;set.ground.style.opacity=fadeValue(base.fade);
   if(set.shadowBox)set.shadowBox.style.transform=`translate3d(${base.x.toFixed(1)}px,0,1px)`;
   // Fade goes on the leaves (image, clip, edge walls) through --exploded-fade: opacity on a 3D layer would flatten its edges.
   set.node.toggleAttribute('data-sliding',sliding);
   for(const {layer,sceneIndex,node} of set.layers){
    const {x,fade}=slide[sceneIndex]??HOME;
    if(layer.depth||layer.shift[0]||layer.shift[1]||x||node.style.transform)node.style.transform=layerTransform(layer,e,x);
    if(layer.appears)node.style.opacity=e.toFixed(3);
    if(fade<1)node.style.setProperty('--exploded-fade',fade.toFixed(3));else node.style.removeProperty('--exploded-fade');
   }
   for(const {layer,sceneIndex,node} of set.shadows){const {x,fade}=slide[sceneIndex]??HOME;node.style.transform=shadowTransform(layer,e,set.scene,x-base.x);node.style.opacity=(e*fade).toFixed(3);}
  }
  this.onPaint(e);
  // Announced once, so a carousel can fetch its other scenes after the first has finished exploding.
  if(e===1&&!this.exploded){this.exploded=true;this.root.dispatchEvent(new this.environment.Event('exploded-view-settled'));}
 }
 destroy(){this.dead=true;this.resolveReady();this.observer.disconnect();this.flatMedia?.removeEventListener?.('change',this.onFlatChange);this.flatSetting?.disconnect();this.layoutSetting?.disconnect();this.resize?.disconnect();this.themes?.disconnect();this.active=false;if(this.built)this.syncClips();this.environment.cancelAnimationFrame(this.frame);this.environment.removeEventListener('scroll',this.onScroll);}
}
