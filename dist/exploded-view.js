import {extrusionFaces} from './gallery-extrusion.js';
import {escapeText} from './content/html.js';

// Exploded view: one interface shown as slabs with real thickness on a slanted plane, coming apart along
// its depth as the section scrolls into view. Nothing pins: the page scrolls normally and the explosion is
// tied to how far the section has entered the viewport, so scrolling back reverses it. A scene is data (exploded-scenes.js) over captured layers
// (exploded-captures.js), so another project needs a capture and a scene, not new code.
// Everything below `ExplodedView` is pure geometry and is tested in tests/exploded-view.mjs.
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const mix=(from,to,t)=>from+(to-from)*t;
const RAD=Math.PI/180,POSE_KEYS=['rx','ry','rz','y'];
export const smooth=(p,[start,end])=>{const t=clamp((p-start)/(end-start),0,1);return t*t*(3-2*t);};

export const EXPLODED_DEFAULTS=Object.freeze({
 // Share of the stage the resting scene may fill; the smaller of the two wins. A stage narrower than
 // `narrowBelow` pixels gives the scene nearly its full width, or the interface becomes a thumbnail.
 fit:{width:.66,height:.62,narrowBelow:700,narrowWidth:.9},
 // Shares of the section's entry into the viewport: the plane slants first, then the layers lift.
 timing:{pose:[.08,.6],explode:[.32,.88]},
 // Screen-space direction the light comes from; edges facing it are lighter and shadows fall away from it.
 light:[-.5,-.8],shadowReach:.3,
 thickness:10,
 // Perspective shows a little of an edge that faces slightly away, so those faces are kept too.
 faceSlack:.2
});

// A mirrored scene leans the other way: the turn and roll flip, sideways shifts and the light follow them.
// Layer positions stay, because they are pictures of a real interface and cannot be flipped.
export function mirrorScene(scene){
 const flip=pose=>({...pose,ry:-(pose.ry??0),rz:-(pose.rz??0)});
 return {...scene,mirrored:true,pose:{from:flip(scene.pose.from),to:flip(scene.pose.to)},light:[-scene.light[0],scene.light[1]],layers:scene.layers.map(layer=>({...layer,shift:[-layer.shift[0],layer.shift[1]]}))};
}
export function resolveScene(scene,captures){
 const capture=captures[scene.capture];if(!capture)throw new Error(`Exploded scene "${scene.id}" has no capture "${scene.capture}"`);
 const layers=scene.layers.map(layer=>{
  const shot=capture.layers[layer.id];if(!shot)throw new Error(`Exploded scene "${scene.id}" has no captured layer "${layer.id}"`);
  return {depth:0,thickness:EXPLODED_DEFAULTS.thickness,shift:[0,0],edge:'light',appears:false,...shot,...layer};
 });
 // Without `pose.from` the interface starts straight-on, at its final height, and eases into its slant.
 const pose={from:{rx:0,ry:0,rz:0,y:scene.pose.to.y??0},...scene.pose};
 return {...EXPLODED_DEFAULTS,mirrored:false,...scene,pose,width:capture.width,height:capture.height,layers};
}
// 0 as the section's top reaches the bottom of the viewport, 1 as it reaches the top.
export function explodedProgress({top,viewport}){return viewport>0?clamp((viewport-top)/viewport,0,1):0;}
export function scenePose(scene,p){const t=smooth(p,scene.timing.pose);return Object.fromEntries(POSE_KEYS.map(key=>[key,mix(scene.pose.from[key]??0,scene.pose.to[key]??0,t)]));}
export function sceneScale(scene,stage){const share=stage.width<scene.fit.narrowBelow?scene.fit.narrowWidth:scene.fit.width;return Math.min(stage.width*share/scene.width,stage.height*scene.fit.height/scene.height);}
// `pose.y` is a share of the stage height, so the rise reads the same on every screen.
export function sceneTransform(pose,scale,stageHeight){
 const s=scale.toFixed(4);
 return `translate3d(-50%,calc(-50% + ${(pose.y*stageHeight).toFixed(1)}px),0) scale3d(${s},${s},${s}) rotateX(${pose.rx.toFixed(2)}deg) rotateY(${pose.ry.toFixed(2)}deg) rotateZ(${pose.rz.toFixed(2)}deg)`;
}
export function layerTransform(layer,e){return `translate3d(${(layer.shift[0]*e).toFixed(1)}px,${(layer.shift[1]*e).toFixed(1)}px,${(layer.depth*e).toFixed(1)}px)`;}
export function shadowTransform(layer,e,scene){
 const reach=layer.depth*e*scene.shadowReach;
 return `translate(${(layer.shift[0]*e-scene.light[0]*reach).toFixed(1)}px,${(layer.shift[1]*e-scene.light[1]*reach).toFixed(1)}px)`;
}
// Outward normal of a perimeter face (see extrusionFaces: clockwise, `turn` in degrees) after the scene's
// rotateX · rotateY · rotateZ. z above zero faces the viewer.
export function faceNormal(turn,pose){
 const nx=Math.sin(turn*RAD),ny=-Math.cos(turn*RAD),a=pose.rx*RAD,b=pose.ry*RAD,c=pose.rz*RAD;
 const x=nx*Math.cos(c)-ny*Math.sin(c),y=nx*Math.sin(c)+ny*Math.cos(c),z=-x*Math.sin(b);
 return [x*Math.cos(b),y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];
}
// Only edges that can face the viewer somewhere between the two poses become elements.
// A capture may carry a dark twin of a layer (`darkSrc`, same geometry). Only the current theme's image is loaded;
// a layer without a twin (a dark-only app, or one not yet captured in dark) shows its one image in both themes.
export const layerSource=(layer,theme)=>theme==='dark'&&layer.darkSrc?layer.darkSrc:layer.src;
export const siteTheme=document=>document.documentElement.dataset.theme==='dark'?'dark':'light';
export function visibleFaces(faces,scene){
 const steps=[0,.25,.5,.75,1].map(t=>Object.fromEntries(POSE_KEYS.map(key=>[key,mix(scene.pose.from[key]??0,scene.pose.to[key]??0,t)])));
 return faces.filter(face=>steps.some(pose=>faceNormal(face.turn,pose)[2]>-scene.faceSlack));
}
export function faceShade(turn,scene){
 const [x,y]=faceNormal(turn,scene.pose.to),[lx,ly]=scene.light;
 return clamp(.5+.5*(x*lx+y*ly)/Math.hypot(lx,ly),0,1);
}

// `action` is an optional prototype: the button reuses the project page's full-screen prototype dialog (project-media-focus.js).
export function explodedViewMarkup(scene,{href,eyebrow='',title,summary='',action=null}){
 const id='exploded-'+escapeText(scene.id)+'-title';
 return `<section class="exploded-view" data-exploded-view="${escapeText(scene.id)}" data-exploded-mirrored="${scene.mirrored}" aria-labelledby="${id}"><div class="exploded-view-stage"><div class="exploded-view-head"><a class="exploded-view-copy" href="${escapeText(href)}">${eyebrow?`<span class="exploded-view-eyebrow text-eyebrow">${escapeText(eyebrow)}</span>`:''}<h2 class="exploded-view-title" id="${id}">${escapeText(title)}</h2>${summary?`<span class="exploded-view-summary">${escapeText(summary)}</span>`:''}</a>${action?`<button class="detail-media-action glass-surface exploded-view-action" type="button" data-media-focus="prototype" data-prototype-url="${escapeText(action.url)}" data-prototype-title="${escapeText(action.label)}">${escapeText(action.label)}</button>`:''}</div><div class="exploded-view-scene" data-exploded-scene aria-hidden="true"></div></div></section>`;
}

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
function layerNode(layer,scene,document,theme){
 const node=document.createElement('div'),image=document.createElement('img');
 node.className='exploded-layer';node.dataset.explodedLayer=layer.id;node.dataset.edge=layer.edge;place(node,layer);
 Object.assign(image,{src:layerSource(layer,theme),alt:'',decoding:'async',width:layer.width,height:layer.height});
 // The ground layer is the picture the prototype dialog grows from.
 if(layer===scene.layers[0])image.dataset.explodedFocus='';
 node.append(edgeNode(layer,scene,document),image);return node;
}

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
  const {scene,document}=this,base=scene.layers[0];
  Object.assign(this.plane.style,{width:scene.width+'px',height:scene.height+'px'});
  const ground=document.createElement('div');ground.className='exploded-view-ground';place(ground,base);ground.style.transform=`translateZ(${-base.thickness-1}px)`;
  const shadows=document.createElement('div');shadows.className='exploded-view-shadows';place(shadows,base);
  this.theme=siteTheme(document);
  this.layers=scene.layers.map(layer=>({layer,node:layerNode(layer,scene,document,this.theme)}));
  // The first layer is the ground plane the others lift from; only lifted layers cast a shadow onto it.
  this.shadows=scene.layers.slice(1).map(layer=>{const node=document.createElement('i');place(node,{...layer,x:layer.x-base.x,y:layer.y-base.y});shadows.append(node);return {layer,node};});
  this.plane.replaceChildren(ground,this.layers[0].node,shadows,...this.layers.slice(1).map(item=>item.node));
  this.resize=new this.environment.ResizeObserver(()=>this.schedule());this.resize.observe(this.stage);
  // The site theme can change while the page is open (Settings, or the system scheme under `system`): swap each image.
  this.themes=new this.environment.MutationObserver(()=>this.applyTheme());this.themes.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  this.built=true;
 }
 applyTheme(){
  const theme=siteTheme(this.document);if(this.dead||theme===this.theme)return;this.theme=theme;
  for(const {layer,node} of this.layers){const image=node.querySelector(':scope>img'),source=layerSource(layer,theme);if(!image.src.endsWith(source))image.src=source;}
 }
 setActive(active){
  if(this.dead||active===this.active)return;this.active=active;
  if(!active){this.environment.removeEventListener('scroll',this.onScroll);return;}
  if(!this.built)this.build();
  this.environment.addEventListener('scroll',this.onScroll,{passive:true});this.schedule();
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
  for(const {layer,node} of this.layers){if(layer.depth||layer.shift[0]||layer.shift[1])node.style.transform=layerTransform(layer,e);if(layer.appears)node.style.opacity=e.toFixed(3);}
  for(const {layer,node} of this.shadows){node.style.transform=shadowTransform(layer,e,scene);node.style.opacity=e.toFixed(3);}
  this.onPaint(e);
 }
 destroy(){this.dead=true;this.observer.disconnect();this.resize?.disconnect();this.themes?.disconnect();this.environment.cancelAnimationFrame(this.frame);this.environment.removeEventListener('scroll',this.onScroll);}
}
