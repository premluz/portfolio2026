import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {EXPLODED_FLAT_MEDIA,explodedFlat,sceneLayers,flatSceneTransform,flatLayerTransform,explodedGhostShape,explodedGhostMarkup,clipSource,layerSource,sceneTheme,resolveScene,mirrorScene,explodedProgress,scenePose,sceneScale,editorialSceneScale,sceneTransform,layerTransform,shadowTransform,faceNormal,visibleFaces,faceShade,smooth,explodedViewMarkup,EXPLODED_DEFAULTS,mergeCaptures} from '../dist/exploded-view.js';
import {HERO_SCENE_FRAMES,heroProjectShellScene,heroProjectShellMarkup,sizeHeroShell} from '../dist/hero-project-shell.js';
import {content} from '../dist/content/local.js';
import {extrusionFaces} from '../dist/gallery-extrusion.js';
import {explodedScenes,heroProjectScenes,heroProjectCarousels} from '../dist/exploded-scenes.js';
import {CAROUSEL_START,carouselTarget,swapMix,swapDuration,slideProgress,assertCarousel,carouselMarkup,SLIDE} from '../dist/exploded-carousel.js';
import {DURATION} from '../dist/motion-tokens.js';
import {explodedCaptures as capturedRecords} from '../dist/exploded-captures.js';
import {explodedManualCaptures} from '../dist/exploded-manual.js';
import {HOME_SECTION_DEFAULTS} from '../dist/home-sections.js';
import {clientStyles} from '../scripts/client-styles.mjs';

const dist=new URL('../dist/',import.meta.url);
// Shipped scenes read generated and hand-authored captures together; a project in both files fails loud.
const explodedCaptures=mergeCaptures(capturedRecords,explodedManualCaptures);
assert.throws(()=>mergeCaptures({tracr:{}},{tracr:{}}),/"tracr" is in both exploded-captures\.js and exploded-manual\.js/);
assert(Object.keys(explodedManualCaptures).every(id=>!Object.hasOwn(capturedRecords,id)),'No manual record shadows a capture');
const captures={demo:{width:1000,height:600,layers:{base:{src:'base.webp',x:0,y:0,width:1000,height:600,radius:0},card:{src:'card.webp',x:100,y:50,width:300,height:200,radius:12}}}};
const authored={id:'demo',capture:'demo',pose:{from:{rx:60,y:.3},to:{rx:20,ry:-24,rz:5}},layers:[{id:'base',thickness:16,edge:'dark'},{id:'card',depth:80,shift:[10,-20]}]};
const scene=resolveScene(authored,captures);

// A scene is authored data over a capture: position and size come from the capture, the scene adds depth.
assert.deepEqual([scene.width,scene.height],[1000,600]);
assert.deepEqual({x:scene.layers[1].x,width:scene.layers[1].width,depth:scene.layers[1].depth,thickness:scene.layers[1].thickness,edge:scene.layers[1].edge},{x:100,width:300,depth:80,thickness:EXPLODED_DEFAULTS.thickness,edge:'light'});
assert.equal(scene.layers[0].depth,0,'The first layer is the ground plane');
assert.throws(()=>resolveScene({...authored,capture:'nope'},captures),/no capture "nope"/);
{const drawer=resolveScene({...authored,layers:[{id:'base'},{id:'card',depth:100,shift:[10,5],overSlot:true}]},captures).layers[1];
 assert.equal(drawer.shift[0],10,'overSlot leaves the sideways shift alone');
 assert(Math.abs(drawer.shift[1]-(5+100*Math.tan(20*Math.PI/180)))<1e-9,'and slides it down the plane by depth × tan(rx) of the final pose');
 const half=resolveScene({...authored,layers:[{id:'base'},{id:'card',depth:100,overSlot:.5}]},captures).layers[1];
 assert(Math.abs(half.shift[1]-50*Math.tan(20*Math.PI/180))<1e-9,'A number cancels only that share of the climb');}
{const straight=resolveScene({...authored,pose:{to:{rx:20,ry:-24,rz:5,y:.07}}},captures);
 assert.deepEqual(scenePose(straight,0),{rx:0,ry:0,rz:0,y:.07},'Without pose.from it starts straight-on at its final height');
 assert.deepEqual(scenePose(straight,1),{rx:20,ry:-24,rz:5,y:.07});}
assert.throws(()=>resolveScene({...authored,layers:[{id:'ghost'}]},captures),/no captured layer "ghost"/);
assert.equal(resolveScene({...authored,layers:[{id:'card',x:-40}]},captures).layers[0].x,-40,'A scene may move a layer off its captured position');

// Nothing pins: progress runs from the section's top entering at the bottom of the viewport to reaching its top.
assert.equal(explodedProgress({top:800,viewport:800}),0);
assert.equal(explodedProgress({top:400,viewport:800}),.5);
assert.equal(explodedProgress({top:0,viewport:800}),1);
assert.equal(explodedProgress({top:-5000,viewport:800}),1,'Scrolled past, it stays exploded');
assert.equal(explodedProgress({top:5000,viewport:800}),0,'Below the screen, it is at rest');
assert.equal(explodedProgress({top:0,viewport:0}),0,'No viewport, no progress');

// Mirroring flips the lean (turn, roll), the sideways shifts and the light; positions and depths stay.
{const mirrored=mirrorScene(scene);
 assert.equal(scene.mirrored,false);assert.equal(mirrored.mirrored,true);
 assert.deepEqual(scenePose(mirrored,1),{rx:20,ry:24,rz:-5,y:0});
 assert.deepEqual(mirrored.light,[-scene.light[0],scene.light[1]]);
 assert.deepEqual(mirrored.layers[1].shift,[-10,-20]);
 assert.deepEqual([mirrored.layers[1].x,mirrored.layers[1].depth],[scene.layers[1].x,scene.layers[1].depth]);
 assert(visibleFaces(extrusionFaces(300,200,12,6),mirrored).some(face=>face.turn===-90),'Leaning the other way shows the left edge');
 assert.match(explodedViewMarkup(mirrored,{href:'#d',title:'T'}),/data-exploded-mirrored="true"/);}

// The plane slants first, then the layers lift; both end exactly on the authored values.
assert.deepEqual(scenePose(scene,0),{rx:60,ry:0,rz:0,y:.3});
assert.deepEqual(scenePose(scene,1),{rx:20,ry:-24,rz:5,y:0});
assert.equal(smooth(scene.timing.explode[0],scene.timing.explode),0);
assert(scene.timing.pose[0]<scene.timing.explode[0],'The slant leads the lift');
assert.equal(layerTransform(scene.layers[1],0),'translate3d(0.0px,0.0px,0.0px)','At rest the layers reassemble the interface');
assert.equal(layerTransform(scene.layers[1],1),'translate3d(10.0px,-20.0px,80.0px)');
assert.equal(layerTransform(scene.layers[1],1,-300),'translate3d(-290.0px,-20.0px,80.0px)','A carousel slide moves a layer along the plane, on top of its own shift');
assert.equal(shadowTransform(scene.layers[1],0,scene),'translate(0.0px,0.0px)');
{const [x,y]=shadowTransform(scene.layers[1],1,scene).match(/-?[\d.]+(?=px)/g).map(Number);assert(x>10&&y>-20,'A shadow falls away from the light, further the higher the layer');}
assert.equal(sceneScale(scene,{width:2000,height:1000}),Math.min(2000*scene.fit.width/1000,1000*scene.fit.height/600));
assert.equal(sceneScale(scene,{width:400,height:800}),400*scene.fit.narrowWidth/1000,'A narrow stage gives the scene nearly its full width');
assert.match(sceneTransform(scenePose(scene,1),.5,800),/^translate3d\(-50%,calc\(-50% \+ 0\.0px\),0\) scale3d\(0\.5000,0\.5000,0\.5000\) rotateX\(20\.00deg\) rotateY\(-24\.00deg\) rotateZ\(5\.00deg\)$/);

// Edge geometry: turn 0 is the top edge, 90 the right, 180 the bottom, 270 the left (clockwise, y down).
const near=(a,b)=>Math.abs(a-b)<1e-9;
assert(faceNormal(90,{rx:0,ry:0,rz:0}).every((value,index)=>near(value,[1,0,0][index])),'Unrotated, the right edge points right');
assert(faceNormal(90,{rx:0,ry:-30,rz:0})[2]>0,'Turning the plane to face left shows its right edge');
assert(faceNormal(-90,{rx:0,ry:-30,rz:0})[2]<0);
assert(faceNormal(180,{rx:30,ry:0,rz:0})[2]>0,'Tipping the plane back shows its bottom edge');
const faces=extrusionFaces(300,200,12,6),kept=visibleFaces(faces,scene);
assert(kept.length<faces.length&&kept.length>0,'Edges that never face the viewer are not built');
// The plane only ever tips back, so its top edge never shows; the left edge is edge-on at the start and kept by the slack.
assert(kept.some(face=>face.turn===90)&&kept.some(face=>face.turn===180)&&!kept.some(face=>face.turn===0));
assert(faceShade(0,scene)>faceShade(180,scene),'The edge facing the light is the lighter one');
for(const face of faces){const shade=faceShade(face.turn,scene);assert(shade>=0&&shade<=1);}

// Markup: one labelled section with a real link; the scene itself is decoration.
const markup=explodedViewMarkup(scene,{href:'#demo',eyebrow:'R&D',title:'A <b>',summary:'S'});
assert.match(markup,/<section class="exploded-view" data-exploded-view="demo" data-exploded-mirrored="false" aria-labelledby="exploded-demo-title">/);
assert.match(markup,/<a class="exploded-view-copy" href="#demo">/);assert.match(markup,/A &lt;b&gt;/);
assert.match(markup,/data-exploded-scene aria-hidden="true"/);
assert.match(markup,/<a class="exploded-view-scene" href="#demo" tabindex="-1" data-exploded-scene/,'Clicking the exploded scene opens the project, without adding a second tab stop');
assert(!/style=/.test(markup),'No inline styles in markup');
assert(!markup.includes('data-media-focus'),'Without a prototype there is no button');
{const withPrototype=explodedViewMarkup(scene,{href:'#demo',title:'T',action:{label:'View "x"',url:'https://example.test/?a=1&b=2'}});
 assert.match(withPrototype,/data-media-focus="prototype" data-prototype-url="https:\/\/example\.test\/\?a=1&amp;b=2" data-prototype-title="View &quot;x&quot;"/,'The button carries the prototype for the shared full-screen dialog, escaped');}

// Theme: a layer with a dark twin shows it in dark; one without shows its single image in both themes.
assert.equal(layerSource({src:'a.webp',darkSrc:'a.dark.webp'},'dark'),'a.dark.webp');
assert.equal(layerSource({src:'a.webp',darkSrc:'a.dark.webp'},'light'),'a.webp');
{const page=theme=>({documentElement:{dataset:{theme}}});
 assert.equal(sceneTheme({},page('light')),'light','An unpinned scene follows the site');assert.equal(sceneTheme({},page('dark')),'dark');
 assert.equal(sceneTheme({scheme:'dark'},page('light')),'dark','A scene pinned to dark stays dark on a light site');
 assert.throws(()=>resolveScene({...explodedScenes.merlin,scheme:'dusk'},explodedCaptures),/scheme "dusk"/,'An unknown scheme fails loud');
 const merlin=explodedScenes.merlin;assert.equal(merlin.scheme,'dark','Merlin always shows its dark captures');
 assert(resolveScene(merlin,explodedCaptures).layers.every(layer=>layer.darkSrc&&layer.edge==='dark'),'Every Merlin layer has a dark twin and dark edges');}
assert.equal(layerSource({src:'a.webp'},'dark'),'a.webp','No twin: the one image serves both themes');

// Clips follow the theme like stills; a layer without one has none, and the still is always the poster underneath.
assert.equal(clipSource({src:'a.webp'},'light'),undefined);
assert.equal(clipSource({src:'a.webp',clip:{src:'a.mp4',darkSrc:'a.dark.mp4'}},'dark'),'a.dark.mp4');
assert.equal(clipSource({src:'a.webp',clip:{src:'a.mp4',darkSrc:'a.dark.mp4'}},'light'),'a.mp4');
assert.equal(clipSource({src:'a.webp',clip:{src:'a.mp4'}},'dark'),'a.mp4','No dark clip: the one clip serves both themes');

// Shipped scenes resolve against the shipped captures, and every layer image exists.
for(const id of [...heroProjectScenes,...Object.values(heroProjectCarousels).flat()]){
 const shipped=resolveScene(explodedScenes[id],explodedCaptures);
 assert.equal(shipped.layers[0].depth,0);assert(shipped.layers.slice(1).every(layer=>layer.depth>0),'Every lifted layer has a depth');
 for(const layer of shipped.layers){await access(new URL(layer.src,dist));if(layer.darkSrc)await access(new URL(layer.darkSrc,dist));
  if(layer.clip){await access(new URL(layer.clip.src,dist));if(layer.clip.darkSrc)await access(new URL(layer.clip.darkSrc,dist));}}
 // A project is dark for every layer or for none: a half-dark scene would flash its light panels on a dark page.
 const twins=shipped.layers.filter(layer=>layer.darkSrc).length;
 assert(twins===0||twins===shipped.layers.length,`${id}: ${twins} of ${shipped.layers.length} layers have a dark twin; capture them all or none`);
 const clips=shipped.layers.filter(layer=>layer.clip),darkClips=clips.filter(layer=>layer.clip.darkSrc).length;
 assert(twins===0?darkClips===0:darkClips===clips.length,`${id}: clips must be dark exactly where the stills are (${darkClips} of ${clips.length} have a dark clip)`);
 assert(clips.every(layer=>layer.src),'Every clip has its still as the poster');
}

// Carousel: a click slides the shown scene out along the plane and the next one in on the same line, card by card.
{const two=[{width:1000,layers:[{},{},{}]},{width:1000,layers:[{},{}]}],distance=SLIDE.travel*1000;
 assert.deepEqual(swapMix(CAROUSEL_START,two),[{index:0,layers:[{x:0,fade:1},{x:0,fade:1},{x:0,fade:1}]}],'Settled, one scene is shown at home');
 const go=carouselTarget(CAROUSEL_START,1);assert.deepEqual(go,{from:0,to:1,s:0,aim:1});
 const [out0,in0]=swapMix(go,two);
 assert(out0.layers.every(layer=>layer.x===0&&layer.fade===1)&&in0.layers.every(layer=>layer.x===distance&&layer.fade===0),'Forward: the next scene waits on the right, invisible');
 const [out1,in1]=swapMix({...go,s:1-1e-9},two);
 assert(out1.layers.every(layer=>Math.abs(layer.x+distance)<1e-3),'and the shown scene leaves to the left');
 assert(in1.layers.every(layer=>Math.abs(layer.x)<1e-3),'while the next one arrives home');
 assert.deepEqual(swapMix({...go,s:1},two),[{index:1,layers:[{x:0,fade:1},{x:0,fade:1}]}]);
 const back=swapMix({from:1,to:0,s:.999999,aim:1},two);assert(back[0].layers[0].x>0,'Back to an earlier scene runs the other way');
 const mid=slideProgress(3,.3);assert(mid[2]>mid[1]&&mid[1]>mid[0],'The highest card leads, the ground follows');
 assert(slideProgress(30,.999999).every(p=>p>.99)&&slideProgress(30,1e-6).every(p=>p<.01),'Many layers still all start and finish inside the swap');
 assert.deepEqual(carouselTarget({...go,s:.3},0),{...go,s:.3,aim:0},'A click back mid-swap plays the same swap back from where it is');
 assert.equal(carouselTarget(go,1),go,'Clicking the scene it is going to changes nothing');
 assert.deepEqual(carouselTarget({from:0,to:1,s:.5,aim:1},2),{from:0,to:1,s:.5,aim:1},'A third scene waits for the swap to finish');
 assert.deepEqual(carouselTarget({from:0,to:1,s:0,aim:0},1),{from:0,to:1,s:0,aim:1},'Played all the way back, it rests on the first scene and a click starts afresh');}
{const carousel=Object.values(heroProjectCarousels).map(ids=>ids.map(id=>resolveScene(explodedScenes[id],explodedCaptures)));
 for(const scenes of carousel)assertCarousel(scenes);
 assert.deepEqual(Object.keys(heroProjectCarousels),['merlin','vodafone-iot','bastion'],'Merlin, Vodafone and Bastion have carousels');
 const [first,second]=carousel[0];
 assert.throws(()=>assertCarousel([first,{...second,pose:{...second.pose,to:{rx:1}}}]),/differs .* in pose/,'Scenes in one carousel share the pose');
 assert.throws(()=>assertCarousel([first,{...second,width:10}]),/differs .* in width/);
 assert.throws(()=>assertCarousel([first,{...second,label:''}]),/no label/);
 const picker=carouselMarkup([first,second],'M&M');
 assert.match(picker,/role="group" aria-label="M&amp;M views"/);
 assert.match(picker,/aria-pressed="true">Portfolio<\/button>.*aria-pressed="false">Risk<\/button>/,'The first scene starts pressed');
 assert.match(explodedViewMarkup(first,{href:'#m',title:'M',controls:picker}),/data-exploded-scene aria-hidden="true"><\/a><div class="exploded-carousel/,'The picker sits on the stage, after the scene');}

// Wiring: off by default (ADR-005), controlled from index.html, styled through the shared stylesheet list.
assert(!Object.hasOwn(HOME_SECTION_DEFAULTS,'hero-projects'),'The hero section follows Content › Portfolio, not a Home switch');
assert(clientStyles.includes('exploded-view.css'));
{const [index,defaults,transfer,app]=await Promise.all(['index.html','default-settings.js','settings-transfer.js','app.js'].map(file=>readFile(new URL(file,dist),'utf8')));
 assert(index.includes('id="explodedCarousel"')&&defaults.includes("'prem-exploded-carousel':'false'")&&transfer.includes("explodedCarousel:'prem-exploded-carousel'"),'The carousel setting is off by default, persisted and exported');
 assert(app.includes("dataset.explodedCarousel=explodedCarousel?'on':'off'"));
 assert(index.includes('id="explodedFlat"')&&defaults.includes("'prem-exploded-flat':'false'")&&transfer.includes("explodedFlat:'prem-exploded-flat'"),'The flat hero setting is off by default, persisted and exported');
 assert(app.includes("dataset.explodedFlatAll=explodedFlatAll?'on':'off'"));
 assert(index.includes('id="heroProjectLayout"')&&index.includes('value="editorial"')&&defaults.includes("'prem-hero-project-layout':'default'")&&transfer.includes("heroProjectLayout:'prem-hero-project-layout'"),'The hero project layout setting defaults to default, offers split and editorial, persisted and exported');
 assert(app.includes('dataset.heroProjectLayout=heroProjectLayout'));
 const portfolioGroup=index.match(/<summary>Portfolio<\/summary>[\s\S]*?<\/details>/)?.[0]||'';
 assert.match(portfolioGroup,/<select id="heroProjectTitleSize">[\s\S]*value="xsmall"[\s\S]*value="small"[\s\S]*value="medium"[\s\S]*value="large" selected/,'Hero project title size sits in Content › Portfolio with 3 smaller sizes below current large');
 assert(defaults.includes("'prem-hero-project-title-size':'large'")&&transfer.includes("heroProjectTitleSize:'prem-hero-project-title-size'")&&app.includes('dataset.heroProjectTitleSize=heroProjectTitleSize'),'Hero project title size defaults to large, persists, exports and sets the root attribute');
 const explodedCssText=await readFile(new URL('exploded-view.css',dist),'utf8');
 for(const size of ['xsmall','small','medium','large'])assert(explodedCssText.includes(`:root[data-hero-project-title-size="${size}"]{--exploded-lead-title-size:var(--exploded-lead-title-size-${size})}`),`Hero project title size ${size} maps to its token`);
 assert(index.includes('id="heroProjectBrief"')&&defaults.includes("'prem-hero-project-brief':'true'")&&transfer.includes("heroProjectBrief:'prem-hero-project-brief'"),'The hero project details setting defaults to shown, persisted and exported');
 assert(app.includes("dataset.heroProjectBrief=heroProjectBrief?'on':'off'"));
 assert(index.includes('id="heroProjectReadCursor"')&&defaults.includes("'prem-hero-project-read-cursor':'false'")&&transfer.includes("heroProjectReadCursor:'prem-hero-project-read-cursor'"),'The hero project Read more cursor setting is off by default, persisted and exported');
 assert(app.includes("dataset.heroProjectReadCursor=heroProjectReadCursor?'on':'off'"));
 assert(index.includes('id="heroProjectImpact"')&&defaults.includes("'prem-hero-project-impact':'false'")&&transfer.includes("heroProjectImpact:'prem-hero-project-impact'"),'The hero project impact setting is off by default, persisted and exported');
 assert(app.includes("dataset.heroProjectImpact=heroProjectImpact?'on':'off'"));}
{const page=value=>({documentElement:{dataset:value?{explodedFlatAll:value}:{}}});
 assert.equal(explodedFlat(page('on'),{matches:false}),true,'The setting flattens desktop stages');
 assert.equal(explodedFlat(page('off'),{matches:false}),false,'Desktop stays slanted while the setting is off');
 assert.equal(explodedFlat(page(),{matches:true}),true,'Phones stay flat whatever the setting');
 assert.equal(explodedFlat(page(),null),false,'No media query, no setting: slanted');
 assert.match(await readFile(new URL('exploded-view.css',dist),'utf8'),/\.exploded-carousel\{[^}]*display:none/,'The picker is hidden unless the setting is on');}
{const [carouselCode,carouselCss,stageCode]=await Promise.all(['exploded-carousel.js','exploded-view.css','exploded-stage.js'].map(file=>readFile(new URL(file,dist),'utf8')));
 assert(carouselCode.includes("mountSelectionPill(this.group,{items:'[data-exploded-carousel-option]',current:'[aria-pressed=\"true\"]'})")&&carouselCode.includes('this.pill.destroy()'),'The scene picker mounts and cleans up the shared sliding selection pill');
 assert(carouselCode.includes('this.view.restartClips?.(this.scenes[target])')&&stageCode.includes('restartClips(scene){'),'Switching scene with the pill restarts clips of the target scene from the beginning');
 assert(stageCode.includes('this.swapping||!this.active||set.node.hidden||!set.ready'),'Clips pause while a carousel swap is in flight and resume on settle');
 assert.equal(swapDuration({width:1760,height:990}),DURATION.explodedSwap,'Landscape scenes keep the full swap duration');
 assert(swapDuration({width:393,height:852})<DURATION.explodedSwap&&swapDuration({width:393,height:852})===Math.round(DURATION.explodedSwap*SLIDE.minDurationShare),'Narrow portrait scenes scale down swap duration to the minimum share');
 assert(carouselCss.includes('--control-item-fill:var(--exploded-carousel-pressed)')&&carouselCss.includes(':root.section-cta-reverse .exploded-carousel{--control-item-fill:var(--button-reverse-fill)}'),'The scene picker pill uses the picker pressed fill and follows Reverse primary buttons');}
const layout=await readFile(new URL('home-layout.js',dist),'utf8');
assert(layout.includes('${homeOverviewMarkup()}<div class="hero-projects" data-home-section="hero-projects" hidden></div>'),'Hero projects follow the hero, hidden until a project is set to Exploded hero');
assert(layout.includes("import('./hero-projects.js')")&&!/^import .*hero-projects/m.test(layout),'The section is off by default, so its code stays out of the first load');

// Ghost loader and flat 2D mobile geometry: out-of-frame floating layers drop on phones, and 2D transforms avoid 3D planes.
assert.match(markup,/data-exploded-ghost aria-hidden="true"/,'Every exploded stage renders a ghost frame while layer stills load');
assert.match(explodedGhostMarkup({tall:true}),/data-exploded-shape="tall"/,'Tall phone captures get a phone-proportioned ghost');
{const merlin=resolveScene(explodedScenes.merlin,explodedCaptures),bastion=resolveScene(explodedScenes.bastion,explodedCaptures);
 assert(sceneLayers(merlin,false).some(l=>l.appears)&&sceneLayers(merlin,true).every(l=>!l.appears),'Flat mobile mode drops appears-only floating panels while keeping all slot layers');
 assert.equal(sceneLayers(bastion,true).length,1,'Bastion flat mode keeps its phone screen and drops side-floating perps cards');
 assert(sceneScale(bastion,{width:390,height:535},{flat:true})>sceneScale(bastion,{width:390,height:535}),'Tall phone captures use fuller width once side-floating cards are dropped');
 assert.equal(flatSceneTransform(merlin,.25,600),'translate(-50%,calc(-50% + 42.0px)) scale(0.2500)');
 assert.equal(flatSceneTransform(merlin,.25,600,{split:true}),'translate(-50%,calc(-50% + 0.0px)) scale(0.2500)','Split layout centres the scene vertically in its column');
 assert(sceneScale(merlin,{width:720,height:600},{flat:true,split:true})>sceneScale(merlin,{width:720,height:600},{flat:true}),'Split layout fills more of its dedicated visual column');
 assert.equal(editorialSceneScale(merlin,{width:1340,viewportHeight:900},{flat:true}),1340/merlin.width,'Editorial flat layout fills the full page width for landscape scenes');
 assert(editorialSceneScale(bastion,{width:1340,viewportHeight:900},{flat:true})<1340/bastion.width,'Editorial layout caps tall portrait scenes by viewport height');
 assert.equal(flatLayerTransform(0),'','Settled flat layers carry no per-layer transform');
 assert.equal(flatLayerTransform(-120),'translateX(-120.0px)','Carousel slides still move along X in flat mode');
 assert(EXPLODED_FLAT_MEDIA.includes('max-width: 750px'));}
{const [stageCode,heroCode,cssCode]=await Promise.all(['exploded-stage.js','hero-projects.js','exploded-view.css'].map(file=>readFile(new URL(file,dist),'utf8')));
 assert(stageCode.includes('new ImageDecodeGate(image')&&!stageCode.includes("addEventListener('load'"),'A scene is ready once its stills are decoded, not merely downloaded (FACT-014)');
 assert(stageCode.includes('preload(){')&&heroCode.includes('await view.preload()')&&heroCode.includes('hero-projects-preloaded'),'Hero projects preload sequentially in page order and signal MediaLoader when done');
 assert(!cssCode.includes('.hero-projects:not([hidden]):empty::before'),'No single-slab empty skeleton hides project text before hero-projects.js loads');
 assert(heroCode.includes("node.dataset.explodedShell==='true'"),'Hero projects hydrate pre-rendered text shells in place');}

// Synchronous hero project shells: text renders immediately before hero-projects.js loads, and ghost frames match exact scene geometry.
for(const id of heroProjectScenes){
 const resolved=resolveScene(explodedScenes[id],explodedCaptures),frame=HERO_SCENE_FRAMES[id];
 assert(frame,`HERO_SCENE_FRAMES covers hero scene "${id}"`);
 assert.deepEqual({width:frame.width,height:frame.height,fit:frame.fit,poseY:frame.poseY,radius:frame.radius},{width:resolved.width,height:resolved.height,fit:resolved.fit,poseY:resolved.pose.to.y??0,radius:resolved.layers[0].radius??0},`Shell frame for "${id}" matches its resolved capture and scene`);
}
assert.equal(explodedGhostShape({width:1760,height:990}),'');
assert.equal(explodedGhostShape({width:1440,height:900}),'screen');
assert.equal(explodedGhostShape({width:393,height:852}),'tall');
{const shellHtml=heroProjectShellMarkup(['merlin','bastion','tracr'],content);
 assert.match(shellHtml,/data-exploded-view="merlin"[^>]*data-exploded-shell="true"/);
 assert.match(shellHtml,/data-exploded-view="bastion"[^>]*data-exploded-mirrored="true"[^>]*data-exploded-shell="true"/);
 assert.match(shellHtml,/data-exploded-shape="tall"/);
 assert.match(shellHtml,/data-exploded-shape="screen"/);
 assert.match(shellHtml,/Merlin/,'Hero project copy is rendered synchronously in the shell');
 assert(!/style=/.test(shellHtml),'No inline styles in shell markup');}
{const vars=()=>({map:new Map(),setProperty(k,v){this.map.set(k,v);},get(k){return this.map.get(k);}});
 const makeSection=({layout='editorial',flat='on',width=1200,height=900,headHeight=240,headPos='relative'})=>{
  const stageStyle=vars(),canvasStyle=vars();
  const stage={clientWidth:width,clientHeight:height,style:stageStyle};
  const canvas={clientWidth:width,clientHeight:height,style:canvasStyle};
  const head={offsetTop:0,offsetHeight:headHeight};
  const section={
   ownerDocument:{documentElement:{dataset:{heroProjectLayout:layout,explodedFlatAll:flat}}},
   querySelector:sel=>sel==='.exploded-view-stage'?stage:sel==='.exploded-view-visual'?canvas:sel==='.exploded-view-head'?head:null
  };
  const environment={innerHeight:900,matchMedia:()=>({matches:false}),getComputedStyle:()=>({position:headPos,paddingBottom:'32px'})};
  return {section,stageStyle,canvasStyle,environment};
 };
 // Editorial flat: landscape fills 100% of column width at its exact aspect ratio; portrait caps by 82% viewport height.
 const edMerlin=makeSection({layout:'editorial',flat:'on',width:1200});
 sizeHeroShell(edMerlin.section,heroProjectShellScene('merlin',0),{environment:edMerlin.environment});
 assert.equal(edMerlin.stageStyle.get('--exploded-ghost-w'),'1200.0px');
 assert.equal(edMerlin.stageStyle.get('--exploded-ghost-h'),'675.0px');
 assert.equal(edMerlin.canvasStyle.get('--exploded-editorial-height'),'675.0px');
 const edBastion=makeSection({layout:'editorial',flat:'on',width:1200});
 sizeHeroShell(edBastion.section,heroProjectShellScene('bastion',1),{environment:edBastion.environment});
 assert.equal(edBastion.stageStyle.get('--exploded-ghost-h'),'738.0px');
 assert.equal(edBastion.stageStyle.get('--exploded-ghost-w'),(393*(738/852)).toFixed(1)+'px');
 // Default + lead: ghost matches sceneScale and carries the scene's vertical pose offset.
 const leadMerlin=makeSection({layout:'default',flat:'on',width:1200,height:1140,headHeight:240,headPos:'relative'});
 sizeHeroShell(leadMerlin.section,heroProjectShellScene('merlin',0),{environment:leadMerlin.environment});
 const leadScale=sceneScale(heroProjectShellScene('merlin',0),{width:1200,height:900},{flat:true});
 assert.equal(leadMerlin.stageStyle.get('--exploded-ghost-w'),(1760*leadScale).toFixed(1)+'px');
 assert.equal(leadMerlin.stageStyle.get('--exploded-ghost-h'),(990*leadScale).toFixed(1)+'px');
 assert.equal(leadMerlin.stageStyle.get('--exploded-ghost-y'),(0.07*900).toFixed(1)+'px');}
console.log('exploded-view: ok');
