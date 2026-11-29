import {extrusionFaces} from './gallery-extrusion.js';
import {layerSource,clipSource,sceneTheme,visibleFaces,faceShade,explodedProgress,smooth,sceneTransform,scenePose,sceneScale,layerTransform,shadowTransform} from './exploded-view.js';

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
 Object.assign(video,{src:clipSource(layer,theme),muted:true,loop:true,playsInline:true,preload:'auto',disablePictureInPicture:true,width:layer.width,height:layer.height});
 // The attribute, not just the property: some browsers only autoplay what is muted in the markup.
 video.setAttribute('muted','');video.setAttribute('aria-hidden','true');
 video.addEventListener('playing',()=>{video.dataset.playing='true';});
 return video;
}
function layerNode(layer,scene,document,theme,clips){
 const node=document.createElement('div'),image=document.createElement('img');
 node.className='exploded-layer';node.dataset.explodedLayer=layer.id;node.dataset.edge=layer.edge;place(node,layer);
 Object.assign(image,{src:layerSource(layer,theme),alt:'',decoding:'async',width:layer.width,height:layer.height});
 node.append(edgeNode(layer,scene,document),image);
 if(clips&&layer.clip)node.append(clipNode(layer,theme,document));
 return node;
}
// A set is one scene's ground, layers and shadows in its own 3D container. It starts hidden; `ExplodedView.setMix` shows it.
function layerSet(scene,document,theme,clips){
 const base=scene.layers[0],node=document.createElement('div');node.className='exploded-view-set';node.hidden=true;
 const ground=document.createElement('div');ground.className='exploded-view-ground';place(ground,base);ground.style.transform=`translateZ(${-base.thickness-1}px)`;
 const shadowBox=document.createElement('div');shadowBox.className='exploded-view-shadows';place(shadowBox,base);
 const layers=scene.layers.map(layer=>({layer,node:layerNode(layer,scene,document,theme,clips)}));
 // The first layer is the ground plane the others lift from; only lifted layers cast a shadow onto it.
 const shadows=scene.layers.slice(1).map(layer=>{const shadow=document.createElement('i');place(shadow,{...layer,x:layer.x-base.x,y:layer.y-base.y});shadowBox.append(shadow);return {layer,node:shadow};});
 node.append(ground,layers[0].node,shadowBox,...layers.slice(1).map(item=>item.node));
 return {scene,theme,node,ground,shadowBox,layers,shadows};
}

// A layer at home: on its captured place along the plane, fully opaque.
const HOME=Object.freeze({x:0,fade:1});
const fadeValue=fade=>fade<1?fade.toFixed(3):'';

export class ExplodedView{
 // `onPaint(e)` hears the explode progress every frame, so a project's own extras can move with its layers.
 constructor(root,scene,{reduced=()=>false,environment=globalThis,onPaint=()=>{}}={}){
  this.root=root;this.scene=scene;this.reduced=reduced;this.environment=environment;this.document=root.ownerDocument;this.onPaint=onPaint;
  this.stage=root.querySelector('.exploded-view-stage');this.plane=root.querySelector('[data-exploded-scene]');
  this.onScroll=()=>this.schedule();
  // Nothing is built or listened to until the section is near the screen; a hidden section never is.
  this.observer=new environment.IntersectionObserver(([entry])=>this.setActive(entry.isIntersecting),{rootMargin:'50% 0px'});
  this.observer.observe(root);
 }
 build(){
  const {scene,document}=this;
  Object.assign(this.plane.style,{width:scene.width+'px',height:scene.height+'px'});
  this.sets=[];const set=this.addScene(scene);this.setMix([{set,layers:set.layers.map(()=>HOME)}]);
  this.resize=new this.environment.ResizeObserver(()=>this.schedule());this.resize.observe(this.stage);
  // The site theme can change while the page is open (Settings, or the system scheme under `system`): swap each image.
  this.themes=new this.environment.MutationObserver(()=>this.applyTheme());this.themes.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  this.built=true;
 }
 // Builds a scene's set once (its images start loading then) and returns it. Every scene shares the plane, its pose and size.
 addScene(scene){
  const found=this.sets.find(set=>set.scene.id===scene.id);if(found)return found;
  const set=layerSet(scene,this.document,sceneTheme(scene,this.document),!this.reduced());
  this.plane.append(set.node);this.sets.push(set);return set;
 }
 // What is on screen: each entry is a set and, per layer in scene order, `x` (capture pixels along the plane's own x axis)
 // and `fade`. Sets not listed are hidden. The prototype dialog grows from the ground image of the most visible set.
 setMix(mix){
  this.mix=mix;const top=mix.reduce((best,item)=>item.layers[0].fade>best.layers[0].fade?item:best,mix[0]);
  for(const set of this.sets){
   set.node.hidden=!mix.some(item=>item.set===set);
   const image=set.layers[0].node.querySelector(':scope>img');
   if(set===top.set)image.dataset.explodedFocus='';else delete image.dataset.explodedFocus;
  }
  this.syncClips();this.schedule();
 }
 applyTheme(){
  if(this.dead)return;
  for(const set of this.sets){
   const theme=sceneTheme(set.scene,this.document);if(theme===set.theme)continue;set.theme=theme;
   for(const {layer,node} of set.layers){
    const image=node.querySelector(':scope>img'),source=layerSource(layer,theme),video=node.querySelector(':scope>video'),clip=clipSource(layer,theme);
    if(!image.src.endsWith(source))image.src=source;
    if(video&&!video.src.endsWith(clip)){delete video.dataset.playing;video.src=clip;}
   }
  }
  this.syncClips();
 }
 // Clips play only while their set is shown and the section is near the screen. Reduced motion builds none.
 syncClips(){
  for(const set of this.sets||[])for(const video of set.node.querySelectorAll(':scope .exploded-layer-clip')){
   if(!this.active||set.node.hidden){video.pause();continue;}
   // A browser may refuse autoplay (the still then simply stays); pause() interrupting a pending play() is expected.
   video.play().catch(error=>{if(error.name!=='NotAllowedError'&&error.name!=='AbortError')throw error;});
  }
 }
 setActive(active){
  if(this.dead||active===this.active)return;this.active=active;
  if(!active){this.environment.removeEventListener('scroll',this.onScroll);if(this.built)this.syncClips();return;}
  if(!this.built)this.build();
  this.environment.addEventListener('scroll',this.onScroll,{passive:true});this.schedule();this.syncClips();
 }
 schedule(){if(this.dead||this.frame)return;this.frame=this.environment.requestAnimationFrame(()=>{this.frame=0;this.update();});}
 update(){
  // A repaint can be asked for before the section has come near the screen (a decor arriving); nothing is built yet.
  if(!this.built)return;
  const still=this.reduced(),rect=this.root.getBoundingClientRect(),stage={width:this.stage.clientWidth,height:this.stage.clientHeight};
  this.root.dataset.explodedReduced=String(still);
  // Reduced motion shows the finished composition and never animates.
  this.paint(still?1:explodedProgress({top:rect.top,viewport:this.environment.innerHeight}),stage);
 }
 paint(p,stage){
  const {scene}=this,e=smooth(p,scene.timing.explode);
  this.plane.style.transform=sceneTransform(scenePose(scene,p),sceneScale(scene,stage),stage.height);
  for(const {set,layers:slide} of this.mix){
   const base=slide[0],sliding=slide.some(item=>item.fade<1);
   // The ground and the shadow sheet travel with the base; each shadow follows its own card relative to it.
   set.ground.style.transform=`translate3d(${base.x.toFixed(1)}px,0,${-set.layers[0].layer.thickness-1}px)`;set.ground.style.opacity=fadeValue(base.fade);
   set.shadowBox.style.transform=`translate3d(${base.x.toFixed(1)}px,0,1px)`;
   // Fade goes on the leaves (image, clip, edge walls) through --exploded-fade: opacity on a 3D layer would flatten its edges.
   set.node.toggleAttribute('data-sliding',sliding);
   set.layers.forEach(({layer,node},index)=>{
    const {x,fade}=slide[index];
    if(layer.depth||layer.shift[0]||layer.shift[1]||x||node.style.transform)node.style.transform=layerTransform(layer,e,x);
    if(layer.appears)node.style.opacity=e.toFixed(3);
    if(fade<1)node.style.setProperty('--exploded-fade',fade.toFixed(3));else node.style.removeProperty('--exploded-fade');
   });
   set.shadows.forEach(({layer,node},index)=>{const {x,fade}=slide[index+1];node.style.transform=shadowTransform(layer,e,set.scene,x-base.x);node.style.opacity=(e*fade).toFixed(3);});
  }
  this.onPaint(e);
  // Announced once, so a carousel can fetch its other scenes after the first has finished exploding.
  if(e===1&&!this.exploded){this.exploded=true;this.root.dispatchEvent(new this.environment.Event('exploded-view-settled'));}
 }
 destroy(){this.dead=true;this.observer.disconnect();this.resize?.disconnect();this.themes?.disconnect();this.active=false;if(this.built)this.syncClips();this.environment.cancelAnimationFrame(this.frame);this.environment.removeEventListener('scroll',this.onScroll);}
}
