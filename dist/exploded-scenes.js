// Scenes for the exploded view (exploded-view.js). A scene names its capture (exploded-captures.js, made by
// scripts/capture-exploded-layers.mjs) and gives each captured layer a depth. Layers keep the position they
// had on screen unless a scene moves them, so at rest they reassemble the interface.
// A scene gives only where its plane ends up (`pose.to`); it starts straight-on (see resolveScene).
// Units: degrees for the pose, capture pixels for depth, thickness, shift and position; `y` is a share of
// the stage height. The first layer is the ground plane the others lift from.
// `appears` is for a panel from another screen: it has no place on the base, so it fades in as it lifts.
export const explodedScenes=Object.freeze({
 merlin:{
  id:'merlin',documentId:'merlin',capture:'merlin',label:'Portfolio',
  // Always its dark captures, whatever the site theme, so it sits with Bastion and Tracr; edges are dark to match.
  scheme:'dark',
  // Captured at 1760 wide, so it may fill more of the stage than the default to keep its text readable.
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:20,ry:-24,rz:5,y:.07}},
  // The portfolio with the sidebar collapsed and the Ask pane answering "hottest crypto this week". The pane lifts as one
  // object, rounded like Merlin's cards (its own edge is square). The price chart comes from Zenith's page.
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   {id:'overview',depth:46,edge:'dark'},
   {id:'value',depth:84,edge:'dark'},
   {id:'risk',depth:128,shift:[18,-10],edge:'dark'},
   {id:'allocation',depth:176,shift:[34,6],edge:'dark'},
   {id:'ask',depth:150,thickness:16,radius:12,shift:[60,0],edge:'dark'},
   {id:'price',depth:320,thickness:14,x:-260,y:560,appears:true,edge:'dark'}
  ]
 },
 // Merlin's second carousel scene (heroProjectCarousels): Zenith's asset page, same plane, pose and fit as the portfolio so the
 // swap keeps one footprint. Stories & Analysis comes from lower down the page (no hole on the base), so it floats in.
 'merlin-asset':{
  id:'merlin-asset',documentId:'merlin',capture:'merlin-asset',label:'Asset detail',
  scheme:'dark',
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:20,ry:-24,rz:5,y:.07}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   {id:'stats',depth:46,edge:'dark'},
   {id:'chart',depth:96,edge:'dark'},
   {id:'consensus',depth:150,shift:[18,-10],edge:'dark'},
   {id:'moving',depth:190,shift:[34,6],edge:'dark'},
   {id:'stories',depth:310,thickness:14,x:-280,y:740,appears:true,edge:'dark'}
  ]
 },
 // Vodafone's two carousel scenes (heroProjectCarousels), both following the site theme. Landscape 1760×990 like Merlin, so the
 // same fit; the lower panels run past the base's edge and stick out below it. Operations and the map play hover loops (clips) and lift
 // highest; the other cards stay near the surface, as in Merlin.
 'vodafone-iot':{
  id:'vodafone-iot',documentId:'vodafone-iot',capture:'vodafone-iot',label:'Home',
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:22,ry:-22,rz:4,y:.08}},
  layers:[
   {id:'base',thickness:40,radius:22},
   {id:'total-sims',depth:24},
   {id:'health',depth:40},
   {id:'attention',depth:64,shift:[10,-6]},
   {id:'usage',depth:32},
   {id:'operations',depth:120,thickness:14,shift:[30,6]}
  ]
 },
 'vodafone-iot-analytics':{
  id:'vodafone-iot-analytics',documentId:'vodafone-iot',capture:'vodafone-iot-analytics',label:'Analytics',
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:22,ry:-22,rz:4,y:.08}},
  layers:[
   {id:'base',thickness:40,radius:22},
   {id:'footprint',depth:120,thickness:14,shift:[30,6]},
   {id:'health',depth:56},
   {id:'active',depth:24},
   {id:'usage',depth:36},
   {id:'sessions',depth:50},
   {id:'anomalies',depth:68,shift:[10,-6]}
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
   {id:'mortgage',depth:50,edge:'dark'},
   {id:'money',depth:90,shift:[-10,-6],edge:'dark'},
   {id:'investments',depth:130,shift:[10,-6],edge:'dark'},
   {id:'transfer',depth:220,thickness:12,x:-360,y:400,appears:true,edge:'dark'}
  ]
 },
 // Tracr's inventory table taken apart: the frame (sidebar, header, tabs, toolbar, column header, footer) lifts a little,
 // and four rows that carry its story rise highest, each over its own slot (overSlot .6, tuned for the stage perspective) and slid out to the side
 // like a drawer: all clear, Locked, Missing check, Transferring.
 tracr:{
  id:'tracr',documentId:'tracr',capture:'tracr',
  pose:{to:{rx:22,ry:-22,rz:4,y:.08}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   // The Transfer drawer lifts as one rounded object, like Merlin's Ask pane (its own edge is square).
   {id:'drawer',depth:150,thickness:16,radius:12,shift:[60,0],edge:'dark'},
   // The failed lab-eligibility hover popover opens where the drawer sits, so it floats in front of it, drifting back
   // toward the table it belongs to. It had no hole in the base, so it fades in as it lifts.
   {id:'lab',depth:280,thickness:10,shift:[-140,0],appears:true,edge:'dark'}
  ]
 }
});
// Projects shown as full-viewport exploded views on the home page, in order. Every second one leans the other way.
export const heroProjectScenes=Object.freeze(['merlin','vodafone-iot','bastion','tracr']);
// Hero projects with more than one scene, keyed by their first: a picker on the stage swaps them (exploded-carousel.js), behind
// the Hero projects carousel setting. Every scene listed must share the first one's capture size, pose and fit.
export const heroProjectCarousels=Object.freeze({merlin:Object.freeze(['merlin','merlin-asset']),'vodafone-iot':Object.freeze(['vodafone-iot','vodafone-iot-analytics'])});
