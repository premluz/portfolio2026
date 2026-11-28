// Scenes for the exploded view (exploded-view.js). A scene names its capture (exploded-captures.js, made by
// scripts/capture-exploded-layers.mjs) and gives each captured layer a depth. Layers keep the position they
// had on screen unless a scene moves them, so at rest they reassemble the interface.
// A scene gives only where its plane ends up (`pose.to`); it starts straight-on (see resolveScene).
// Units: degrees for the pose, capture pixels for depth, thickness, shift and position; `y` is a share of
// the stage height. The first layer is the ground plane the others lift from.
// `appears` is for a panel from another screen: it has no place on the base, so it fades in as it lifts.
export const explodedScenes=Object.freeze({
 merlin:{
  id:'merlin',documentId:'merlin',capture:'merlin',
  // Captured at 1760 wide, so it may fill more of the stage than the default to keep its text readable.
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:20,ry:-24,rz:5,y:.07}},
  // The portfolio with the sidebar collapsed and the Ask pane answering "hottest crypto this week". The pane is its
  // own slab; its two asset cards and the composer lift further out of it. The price chart comes from Zenith's page.
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   {id:'overview',depth:46},
   {id:'value',depth:84},
   {id:'risk',depth:128,shift:[18,-10]},
   {id:'allocation',depth:176,shift:[34,6]},
   {id:'ask',depth:110,thickness:16,shift:[60,0]},
   {id:'composer',depth:180,shift:[74,8]},
   {id:'zenith',depth:240,shift:[70,-14]},
   {id:'brightlane',depth:285,shift:[88,-22]},
   {id:'price',depth:320,thickness:14,x:-260,y:560,appears:true}
  ]
 },
 // The analytics screen with its KPI row lifting card by card, and the home page's Total SIMs card alongside.
 'vodafone-iot':{
  id:'vodafone-iot',documentId:'vodafone-iot',capture:'vodafone-iot',
  pose:{to:{rx:22,ry:-22,rz:4,y:.08}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   {id:'footprint',depth:60},
   {id:'active',depth:110,shift:[0,-12]},
   {id:'usage',depth:150,shift:[8,-18]},
   {id:'sessions',depth:190,shift:[16,-24]},
   {id:'anomalies',depth:230,shift:[24,-30]},
   {id:'total-sims',depth:290,thickness:14,x:-250,y:440,appears:true}
  ]
 },
 // A phone: the home screen as the device, the assistant's finished $50 transfer to Daniel floating beside it, and
 // Bastion's own 3D payment card (decor, bastion-card.js). A tall scene, so it may fill more of the stage height.
 bastion:{
  id:'bastion',documentId:'bastion',capture:'bastion',decor:'bastion-card',
  fit:{width:.5,height:.84,narrowBelow:700,narrowWidth:.7},
  pose:{to:{rx:16,ry:-24,rz:6,y:.04}},
  layers:[
   {id:'base',thickness:34,radius:56,edge:'dark'},
   {id:'mortgage',depth:50},
   {id:'money',depth:90,shift:[-10,-6]},
   {id:'investments',depth:130,shift:[10,-6]},
   {id:'transfer',depth:220,thickness:12,x:-360,y:400,appears:true}
  ]
 }
});
// Projects shown as full-viewport exploded views on the home page, in order. Every second one leans the other way.
export const heroProjectScenes=Object.freeze(['merlin','vodafone-iot','bastion']);
