import {escapeText} from './content/html.js';

// Exploded view: one interface shown as slabs with real thickness on a slanted plane, coming apart along
// its depth as the section scrolls into view. Nothing pins: the page scrolls normally and the explosion is
// tied to how far the section has entered the viewport, so scrolling back reverses it. A scene is data (exploded-scenes.js) over captured layers
// (exploded-captures.js), so another project needs a capture and a scene, not new code.
// This file is pure geometry and markup, tested in tests/exploded-view.mjs; the DOM half is exploded-stage.js.
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const mix=(from,to,t)=>from+(to-from)*t;
const RAD=Math.PI/180,POSE_KEYS=['rx','ry','rz','y'];
export const smooth=(p,[start,end])=>{const t=clamp((p-start)/(end-start),0,1);return t*t*(3-2*t);};

export const EXPLODED_DEFAULTS=Object.freeze({
 // Share of the stage the resting scene may fill; the smaller of the two wins. A stage narrower than
 // `narrowBelow` pixels gives the scene nearly its full width, or the interface becomes a thumbnail.
 fit:{width:.66,height:.62,narrowBelow:700,narrowWidth:.9},
 // Shares of the section's entry into the viewport: the plane slants first, then the layers lift. The slant waits until
 // the section is a fifth in and spreads over most of the entry, so it reads as a slow tilt rather than a snap.
 timing:{pose:[.2,.92],explode:[.4,1]},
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
// On a plane tipped back by rx, lifting a layer toward the viewer also carries it up the screen, across its neighbours.
// `overSlot` slides it down the plane by depth × tan(rx), so at the final pose it hovers above the slot it left: thin
// strips such as table rows then read as pulled-out drawers instead of overlapping the rows above. That is exact without
// perspective; perspective pushes lifted layers away from the centre, so a number below 1 cancels only that share.
export function overSlotShift(layer,to){const share=layer.overSlot===true?1:Number(layer.overSlot)||0;return [layer.shift[0],layer.shift[1]+share*layer.depth*Math.tan((to.rx??0)*RAD)];}
export function resolveScene(scene,captures){
 const capture=captures[scene.capture];if(!capture)throw new Error(`Exploded scene "${scene.id}" has no capture "${scene.capture}"`);
 if(scene.scheme!==undefined&&!SCHEMES.includes(scene.scheme))throw new Error(`Exploded scene "${scene.id}" has scheme "${scene.scheme}"; use ${SCHEMES.join(' or ')}`);
 // Without `pose.from` the interface starts straight-on, at its final height, and eases into its slant.
 const pose={from:{rx:0,ry:0,rz:0,y:scene.pose.to.y??0},...scene.pose};
 const layers=scene.layers.map(layer=>{
  const shot=capture.layers[layer.id];if(!shot)throw new Error(`Exploded scene "${scene.id}" has no captured layer "${layer.id}"`);
  const resolved={depth:0,thickness:EXPLODED_DEFAULTS.thickness,shift:[0,0],edge:'light',appears:false,overSlot:false,...shot,...layer};
  return resolved.overSlot?{...resolved,shift:overSlotShift(resolved,pose.to)}:resolved;
 });
 return {...EXPLODED_DEFAULTS,mirrored:false,...scene,pose,width:capture.width,height:capture.height,layers};
}
// Captured records (exploded-captures.js, rewritten by the capture script) beside hand-authored ones (exploded-manual.js, for
// projects with no running app). A project lives in one file only, so a recapture can never silently shadow a manual record.
export function mergeCaptures(generated,manual){
 const both=Object.keys(manual).filter(id=>Object.hasOwn(generated,id));
 if(both.length)throw new Error(`Exploded capture ${both.map(id=>`"${id}"`).join(', ')} is in both exploded-captures.js and exploded-manual.js; keep it in one`);
 return {...generated,...manual};
}
// 0 as the section's top reaches the bottom of the viewport, 1 as it reaches the top.
export const EXPLODED_FLAT_MEDIA='(max-width: 750px), (hover: none) and (pointer: coarse) and (max-width: 900px)';
// The Flat hero projects setting (`data-exploded-flat-all="on"` on <html>) gives every width the phone's flat 2D stage.
export const EXPLODED_FLAT_ALL_ATTRIBUTE='data-exploded-flat-all';
export const HERO_PROJECT_LAYOUT_ATTRIBUTE='data-hero-project-layout';
export const HERO_PROJECT_LAYOUTS=Object.freeze(['default','split','editorial']);
export const explodedFlat=(document,media)=>document?.documentElement?.dataset?.explodedFlatAll==='on'||Boolean(media?.matches);
export const sceneLayers=(scene,flat=false)=>flat?scene.layers.filter((layer,index)=>index===0||!layer.appears):scene.layers;
export function explodedProgress({top,viewport}){return viewport>0?clamp((viewport-top)/viewport,0,1):0;}
export function scenePose(scene,p){const t=smooth(p,scene.timing.pose);return Object.fromEntries(POSE_KEYS.map(key=>[key,mix(scene.pose.from[key]??0,scene.pose.to[key]??0,t)]));}
export function sceneScale(scene,stage,{flat=false,split=false}={}){
 const widthShare=split?(flat?.94:.86):flat&&scene.height>scene.width?.88:stage.width<scene.fit.narrowBelow?scene.fit.narrowWidth:scene.fit.width;
 const heightShare=split?(flat?.9:.84):scene.fit.height;
 return Math.min(stage.width*widthShare/scene.width,stage.height*heightShare/scene.height);
}
export function editorialSceneScale(scene,{width,viewportHeight},{flat=false}={}){
 const widthShare=flat?1:.92,byWidth=width*widthShare/scene.width;
 if(scene.width>=scene.height)return byWidth;
 return Math.min(byWidth,viewportHeight*(flat?.82:.74)/scene.height);
}
// `pose.y` is a share of the stage height, so the rise reads the same on every screen.
export function sceneTransform(pose,scale,stageHeight,{split=false}={}){
 const s=scale.toFixed(4),y=split?0:pose.y*stageHeight;
 return `translate3d(-50%,calc(-50% + ${y.toFixed(1)}px),0) scale3d(${s},${s},${s}) rotateX(${pose.rx.toFixed(2)}deg) rotateY(${pose.ry.toFixed(2)}deg) rotateZ(${pose.rz.toFixed(2)}deg)`;
}
export function flatSceneTransform(scene,scale,stageHeight,{split=false}={}){
 const y=(split?0:(scene.pose.to.y??0)*stageHeight).toFixed(1),s=scale.toFixed(4);
 return `translate(-50%,calc(-50% + ${y}px)) scale(${s})`;
}
// `dx` slides a layer along the plane's own x axis (a carousel swap), so it travels with the slant.
export function layerTransform(layer,e,dx=0){return `translate3d(${(layer.shift[0]*e+dx).toFixed(1)}px,${(layer.shift[1]*e).toFixed(1)}px,${(layer.depth*e).toFixed(1)}px)`;}
export const flatLayerTransform=(dx=0)=>dx?`translateX(${dx.toFixed(1)}px)`:'';
export function shadowTransform(layer,e,scene,dx=0){
 const reach=layer.depth*e*scene.shadowReach;
 return `translate(${(layer.shift[0]*e-scene.light[0]*reach+dx).toFixed(1)}px,${(layer.shift[1]*e-scene.light[1]*reach).toFixed(1)}px)`;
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
// A layer may also carry a short looping clip (`clip:{src,darkSrc?}`, muted) that plays over its still while the section is on
// screen. The still stays underneath as the poster, and is all that reduced motion shows. Clips follow the theme like stills.
export const clipSource=(layer,theme)=>layer.clip?(theme==='dark'&&layer.clip.darkSrc?layer.clip.darkSrc:layer.clip.src):undefined;
export const siteTheme=document=>document.documentElement.dataset.theme==='dark'?'dark':'light';
// A scene may pin itself to one scheme (`scheme:'dark'`): it then shows that set of images whatever the site theme is.
export const SCHEMES=Object.freeze(['light','dark']);
export const sceneTheme=(scene,document)=>scene.scheme||siteTheme(document);
export function visibleFaces(faces,scene){
 const steps=[0,.25,.5,.75,1].map(t=>Object.fromEntries(POSE_KEYS.map(key=>[key,mix(scene.pose.from[key]??0,scene.pose.to[key]??0,t)])));
 return faces.filter(face=>steps.some(pose=>faceNormal(face.turn,pose)[2]>-scene.faceSlack));
}
export function faceShade(turn,scene){
 const [x,y]=faceNormal(turn,scene.pose.to),[lx,ly]=scene.light;
 return clamp(.5+.5*(x*lx+y*ly)/Math.hypot(lx,ly),0,1);
}

// `action` is an optional prototype: the button reuses the project page's full-screen prototype dialog (project-media-focus.js).
// `controls` is markup placed on the stage, over the scene (a carousel's scene picker).
// The scene is a second, pointer-only link to the same page as the title: the title stays the one link keyboards and screen readers meet.
export const explodedGhostShape=({width,height}={})=>height>width?'tall':width&&height&&width/height<=1.65?'screen':'';
export const explodedGhostMarkup=({tall=false,shape=''}={})=>{const resolved=shape||(tall?'tall':'');return `<div class="exploded-view-ghost"${resolved?` data-exploded-shape="${resolved}"`:''} data-exploded-ghost aria-hidden="true"><span class="exploded-view-ghost-wash"></span><span class="exploded-view-ghost-bar"></span><span class="exploded-view-ghost-grid"><i></i><i></i><i></i></span></div>`;};
export function explodedViewMarkup(scene,{href,eyebrow='',title,year='',summary='',lead='',action=null,stageActions='',controls='',after='',shell=false}){
 const id='exploded-'+escapeText(scene.id)+'-title',ghost=explodedGhostMarkup({shape:explodedGhostShape(scene)});
 const yearTag=year?`<span class="exploded-view-year">${escapeText(year)}</span>`:'';
 return `<section class="exploded-view" data-exploded-view="${escapeText(scene.id)}" data-exploded-mirrored="${scene.mirrored}"${shell?' data-exploded-shell="true"':''} aria-labelledby="${id}"><div class="exploded-view-stage"><div class="exploded-view-head"><a class="exploded-view-copy" href="${escapeText(href)}">${eyebrow?`<span class="exploded-view-eyebrow text-eyebrow">${escapeText(eyebrow)}</span>`:''}<h2 class="exploded-view-title" id="${id}">${escapeText(title)}${yearTag}</h2>${summary?`<span class="exploded-view-summary">${escapeText(summary)}</span>`:''}${lead}</a>${action?`<button class="detail-media-action glass-surface exploded-view-action" type="button" data-media-focus="prototype" data-prototype-url="${escapeText(action.url)}" data-prototype-title="${escapeText(action.label)}"${action.device?` data-prototype-device="${escapeText(action.device)}"`:''}>${escapeText(action.label)}</button>`:''}${stageActions}</div><div class="exploded-view-visual">${ghost}<a class="exploded-view-scene" href="${escapeText(href)}" tabindex="-1" data-exploded-scene aria-hidden="true"></a>${controls}</div></div>${after}</section>`;
}
