// Capture recipes for scripts/capture-exploded-layers.mjs, one per project. Authored data; the runner is the script.
// A panel is found by selector and, where the app gives it no stable id, by the heading its text starts with
// (prose in other panels may mention the same words). Only visible elements count (apps keep zero-size measuring
// copies). Exactly one element must match, so a renamed heading stops the capture instead of photographing the wrong panel.
// Where the app marks its card titles, `headingSelector` names them and the heading must match a title exactly.
// `route` is resolved against the origin, so it is a hash for hash-routed apps and a path for the others.
// `identity` proves the origin serves this app (a selector, or the document title); `hide` lists overlays such as
// developer widgets that must not appear in any layer, and each must match, so a stale entry is noticed.
// `device` adds browser-context options for phone captures (isMobile, hasTouch). A screen's `steps` drive a flow before
// it is captured: `press` a button by its accessible name, `type` into the first text box (or the one named `into`) and send, `choose` a visible
// option by its exact text, `wait` until a text is visible. Each waits for its target, so a scripted flow needs no delays.
// `schemes` (default light only) lists the colour schemes to capture. Each runs in a browser set to that scheme, so an app
// that follows the system scheme themes itself. A dark capture is written beside the light one as `<id>.dark.webp` and
// recorded as that layer's `darkSrc`. Both runs must find every panel at the same position and size (within a pixel), or the
// capture stops: the scene's depths and shifts are shared between themes, so a layout that differs would jump on a theme switch.
const CAPTURES={
 merlin:{
  // 1760×990 is wide enough for the portfolio's full card layout beside the open Ask pane.
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#portfolio',ready:'.astryx-card',base:'base',steps:[
    {press:'Collapse sidebar'},{press:'Ask'},{type:'hottest crypto this week',into:'Message input'},{wait:'Brightlane DAO'}
   ],lift:[
    {id:'overview',selector:'.astryx-card',heading:'Overview'},
    {id:'risk',selector:'.astryx-card',heading:'Risk'},
    {id:'value',selector:'.astryx-card',heading:'Where today’s value came from'},
    {id:'allocation',selector:'.astryx-card',heading:'Allocation'},
    {id:'ask',selector:'[data-pane="transcript"]'}
   ]},
   {route:'#entity-detail/zenith-protocol',ready:'.astryx-card',lift:[
    {id:'price',selector:'.astryx-card:has(.tv-lightweight-charts)'}
   ]}
  ],
  // The Ask pane as a loop: the question sent, the reasoning, then the answer and its charts. `from` is the index of the step
  // where the clip starts (2 = typing the question); the layout is the same as the still's because the same steps ran first.
  clips:[{route:'#portfolio',ready:'.astryx-card',steps:[
   {press:'Collapse sidebar'},{press:'Ask'},{type:'hottest crypto this week',into:'Message input'},{wait:'Brightlane DAO'}
  ],from:2,seconds:8,speed:2,hold:1.2,layers:['ask']}]
 },
 // Merlin's second carousel scene: Zenith's asset page at the same size and sidebar state as the portfolio, so the two
 // share one footprint. Stories & Analysis sits below the fold, so it has no hole on the base and floats in (`appears` in the scene).
 'merlin-asset':{
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#entity-detail/zenith-protocol',ready:'.astryx-card',base:'base',steps:[{press:'Collapse sidebar'}],lift:[
    {id:'chart',selector:'.astryx-card:has(.tv-lightweight-charts)'},
    {id:'stats',selector:'.astryx-card',heading:'Key statistics'},
    {id:'consensus',selector:'.astryx-card',heading:'Analyst consensus'},
    {id:'moving',selector:'.astryx-card',heading:'Why is this moving?'},
    {id:'stories',selector:'.astryx-card',heading:'Stories & Analysis'}
   ]}
  ]
 },
 'vodafone-iot':{
  origin:'http://localhost:5176/',identity:{title:'Vodafone IoT Platform'},hide:['#root details.fixed'],headingSelector:'h2,[data-slot="card-title"]',viewport:{width:1440,height:900},scale:2,settleMs:2500,
  screens:[
   {route:'/analytics',ready:'[data-slot="card"]',base:'base',lift:[
    {id:'active',selector:'[data-slot="card"]',heading:'Active SIMs'},
    {id:'usage',selector:'[data-slot="card"]',heading:'Data usage'},
    {id:'sessions',selector:'[data-slot="card"]',heading:'Session success rate'},
    {id:'anomalies',selector:'[data-slot="card"]',heading:'SIMs with anomalies'},
    {id:'footprint',selector:'[data-slot="card"]',heading:'Global footprint'}
   ]},
   {route:'/',ready:'[data-slot="card"]',lift:[
    {id:'total-sims',selector:'[data-slot="card"]',heading:'Total SIMs'}
   ]}
  ]
 },
 bastion:{
  origin:'http://localhost:5174/',identity:{title:'Bastion'},hide:[],viewport:{width:393,height:852},scale:3,settleMs:2500,device:{isMobile:true,hasTouch:true},
  screens:[
   {route:'/',ready:'.astryx-card',base:'base',lift:[
    {id:'money',selector:'.astryx-card[data-roomy]',heading:'Money'},
    {id:'investments',selector:'.astryx-card[data-roomy]',heading:'Investments'},
    {id:'mortgage',selector:'[data-attention-item="mortgage"]'}
   ]},
   {route:'/',ready:'.astryx-card',steps:[
    {press:'Open assistant'},{type:'Send $50 to Daniel for coffee'},
    {choose:'Daniel Smith'},{press:'Continue'},{choose:'Consolidate your stable USD balances'},{press:'Continue'},
    {press:'Confirm'},{wait:'Transfer complete'}
   ],lift:[
    {id:'transfer',selector:'[data-payment-card="sent"] .astryx-card',heading:'Transfer complete'}
   ]}
  ]
 },
 // Tracr is one dense table with no cards, so its layers are the page's own structure plus four rows that tell its story
 // (all clear, Locked, Missing check, Transferring), matched by their carat value. Dark only. Vite moves it off 5173 when
 // that port is taken; the title identity then refuses the other app, and `--origin` points at the port Vite printed.
 tracr:{
  origin:'http://localhost:5173/',identity:{title:'Tracr'},hide:[':has(+ [role="dialog"])'],viewport:{width:1440,height:900},scale:2,settleMs:2000,
  screens:[
   // The inventory stays whole; the Transfer drawer (rows preselected by scenario 1, then Transfer) lifts out of it as one
   // object, like Merlin's Ask pane. Its blurred backdrop is hidden so the page behind reads sharp.
   {route:'/inventory/polished?scenario=1',ready:'tbody tr',steps:[{press:'Transfer'},{wait:'Eligible for transfer now'}],base:'base',lift:[
    {id:'drawer',selector:'[role="dialog"]'}
   ]}
  ]
 }
};
export {CAPTURES};
