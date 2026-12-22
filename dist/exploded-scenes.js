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
 // Merlin's Risk tab (heroProjectCarousels), same plane, pose and fit as the portfolio. The two tables lift highest, like the
 // portfolio's lower cards.
 'merlin-risk':{
  id:'merlin-risk',documentId:'merlin',capture:'merlin-risk',label:'Risk',
  scheme:'dark',
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:20,ry:-24,rz:5,y:.07}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   {id:'exposure',depth:46,edge:'dark'},
   {id:'limits',depth:96,edge:'dark'},
   {id:'drivers',depth:150,shift:[18,-10],edge:'dark'},
   {id:'sectors',depth:190,shift:[34,6],edge:'dark'}
  ]
 },
 // Merlin's Discover page (heroProjectCarousels), same plane, pose and fit. The top row lifts near the surface; the two bond
 // cards from the grid rise highest, like the portfolio's lower cards.
 'merlin-discover':{
  id:'merlin-discover',documentId:'merlin',capture:'merlin-discover',label:'Discover',
  scheme:'dark',
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:20,ry:-24,rz:5,y:.07}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   {id:'alderney',depth:46,edge:'dark'},
   {id:'rosmoor',depth:70,edge:'dark'},
   {id:'cresthaven',depth:96,edge:'dark'},
   {id:'ostrand',depth:150,shift:[18,-10],edge:'dark'},
   {id:'kesteren',depth:190,shift:[34,6],edge:'dark'}
  ]
 },
 // Merlin's Screener page (heroProjectCarousels), same plane, pose and fit as the portfolio.
 'merlin-screener':{
  id:'merlin-screener',documentId:'merlin',capture:'merlin-screener',label:'Screener',
  scheme:'dark',
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:20,ry:-24,rz:5,y:.07}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   {id:'popular',depth:46,edge:'dark'},
   {id:'nordbond',depth:74,edge:'dark'},
   {id:'aldergate',depth:96,edge:'dark'},
   {id:'helios',depth:120,edge:'dark'},
   {id:'ondo',depth:156,shift:[18,-10],edge:'dark'},
   {id:'circle',depth:190,shift:[34,6],edge:'dark'}
  ]
 },
 // Merlin's Market Pulse page (heroProjectCarousels), same plane, pose and fit as the portfolio.
 'merlin-market-pulse':{
  id:'merlin-market-pulse',documentId:'merlin',capture:'merlin-market-pulse',label:'Market Pulse',
  scheme:'dark',
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:20,ry:-24,rz:5,y:.07}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   {id:'outlier',depth:52,edge:'dark'},
   {id:'sector-split',depth:78,edge:'dark'},
   {id:'breadth',depth:104,edge:'dark'},
   {id:'summary',depth:148,shift:[18,-10],edge:'dark'},
   {id:'map',depth:190,shift:[34,6],edge:'dark'}
  ]
 },
 // Merlin's fourth carousel scene (heroProjectCarousels): Zenith's asset page, same plane, pose and fit as the portfolio so the
 // swap keeps one footprint. Stories & Analysis comes from lower down the page (no hole on the base), so it floats in.
 'merlin-asset':{
  id:'merlin-asset',documentId:'merlin',capture:'merlin-asset',label:'Asset',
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
  id:'vodafone-iot',documentId:'vodafone-iot',capture:'vodafone-iot',label:'Dashboard',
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
 // Vodafone's third carousel scene is not exploded: one plane whose whole screen plays a bulk Change State on the slow network
 // (the base layer's clip), as Bastion's phone does.
 'vodafone-iot-change-state':{
  id:'vodafone-iot-change-state',documentId:'vodafone-iot',capture:'vodafone-iot-change-state',label:'Action',
  fit:{width:.76,height:.7,narrowBelow:700,narrowWidth:.9},
  pose:{to:{rx:22,ry:-22,rz:4,y:.08}},
  layers:[
   {id:'base',thickness:40,radius:22}
  ]
 },
 // A phone whose whole screen plays the assistant journey, from "Send $50 to Daniel for coffee" to Transfer complete folding back
 // into the chat; Explore's three big perps cards float side by side to its right. Tall, so its fit keeps the phone clear of the
 // stage foot.
 bastion:{
  id:'bastion',documentId:'bastion',capture:'bastion',label:'Home',
  fit:{width:.5,height:.7,narrowBelow:700,narrowWidth:.4},
  pose:{to:{rx:16,ry:-24,rz:6,y:-.03}},
  layers:[
   {id:'base',thickness:34,radius:56,edge:'dark'},
   {id:'btc',depth:160,thickness:12,x:320,y:120,appears:true,edge:'dark'},
   {id:'eth',depth:200,thickness:12,x:490,y:120,appears:true,edge:'dark'},
   {id:'hype',depth:240,thickness:12,x:660,y:120,appears:true,edge:'dark'}
  ]
 },
 // Bastion's mortgage banner resolving in place (heroProjectCarousels, "Mortgage"), same phone, pose and fit: the whole screen
 // plays Top up, the question, the full-screen review, Transfer complete, Done and the banner turning to dust.
 'bastion-mortgage':{
  id:'bastion-mortgage',documentId:'bastion',capture:'bastion-mortgage',label:'Mortgage',
  fit:{width:.5,height:.7,narrowBelow:700,narrowWidth:.4},
  pose:{to:{rx:16,ry:-24,rz:6,y:-.03}},
  layers:[
   {id:'base',thickness:34,radius:56,edge:'dark'}
  ]
 },
 // Bastion's Explore tab (heroProjectCarousels), same phone, pose and fit: the top Trending row and the BTC and ETH perps cards
 // lift from their slots, the cards highest.
 'bastion-explore':{
  id:'bastion-explore',documentId:'bastion',capture:'bastion-explore',label:'Explore',
  fit:{width:.5,height:.7,narrowBelow:700,narrowWidth:.4},
  pose:{to:{rx:16,ry:-24,rz:6,y:-.03}},
  layers:[
   {id:'base',thickness:34,radius:56,edge:'dark'},
   {id:'lisk',depth:60,thickness:10,edge:'dark'},
   {id:'btc',depth:120,thickness:12,shift:[-14,-8],edge:'dark'},
   {id:'eth',depth:160,thickness:12,shift:[14,6],edge:'dark'}
  ]
 },
 // Bastion's Bitcoin page (heroProjectCarousels, "Asset"): only the Market card lifts (owner's choice, 2026-12-02).
 'bastion-btc':{
  id:'bastion-btc',documentId:'bastion',capture:'bastion-btc',label:'Asset',
  fit:{width:.5,height:.7,narrowBelow:700,narrowWidth:.4},
  pose:{to:{rx:16,ry:-24,rz:6,y:-.03}},
  layers:[
   {id:'base',thickness:34,radius:56,edge:'dark'},
   {id:'market',depth:150,thickness:12,shift:[18,6],edge:'dark'}
  ]
 },
 // Tracr: the whole screen plays the full transfer flow; the failed lab-eligibility popover floats beside it.
 tracr:{
  id:'tracr',documentId:'tracr',capture:'tracr',
  pose:{to:{rx:22,ry:-22,rz:4,y:.08}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'dark'},
   // The failed lab-eligibility hover popover sits off the screen's right edge, slightly overlapping the drawer and lifted
   // in front of it (owner's choice, 2026-11-30). It had no hole in the base, so it fades in as it lifts.
   {id:'lab',depth:240,thickness:10,x:1360,y:560,appears:true,edge:'dark'}
  ]
 },
 // No running app: a hand-authored capture (exploded-manual.js) whose ground plays the Concept Proposal recording whole, like
 // Vodafone's Action scene. The recording exists only in light, so the scene is pinned light and its edge is light on a dark
 // site too.
 playstation:{
  id:'playstation',documentId:'playstation',capture:'playstation',label:'Concept proposal',
  scheme:'light',
  pose:{to:{rx:22,ry:-22,rz:4,y:.08}},
  layers:[
   {id:'base',thickness:40,radius:22,edge:'light'}
  ]
 },
 // No running app: a hand-authored capture (exploded-manual.js) whose ground plays the Gala DeFi recording whole,
 // like PlayStation and Vodafone's Action scene. Dark only, so its edge is dark in both themes.
 'gala-defi':{
  id:'gala-defi',documentId:'gala-defi',capture:'gala-defi',label:'DeFi ecosystem',
  pose:{to:{rx:22,ry:-22,rz:4,y:.08}},
  layers:[
   {id:'base',thickness:32,radius:18,edge:'dark'}
  ]
 }
});
// Projects shown as full-viewport exploded views on the home page, in order. Every second one leans the other way.
export const heroProjectScenes=Object.freeze(['merlin','vodafone-iot','bastion','tracr','playstation','gala-defi']);
// Hero projects with more than one scene, keyed by their first: a picker on the stage swaps them (exploded-carousel.js), behind
// the Hero projects carousel setting. Every scene listed must share the first one's capture size, pose and fit.
export const heroProjectCarousels=Object.freeze({merlin:Object.freeze(['merlin','merlin-risk','merlin-screener','merlin-market-pulse','merlin-asset']),'vodafone-iot':Object.freeze(['vodafone-iot','vodafone-iot-analytics','vodafone-iot-change-state']),bastion:Object.freeze(['bastion','bastion-mortgage','bastion-explore','bastion-btc'])});
