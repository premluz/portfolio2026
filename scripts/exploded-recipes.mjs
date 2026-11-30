// Capture recipes for scripts/capture-exploded-layers.mjs, one per project. Authored data; the runner is the script.
// A panel is found by selector and, where the app gives it no stable id, by the heading its text starts with
// (prose in other panels may mention the same words). Only visible elements count (apps keep zero-size measuring
// copies). Exactly one element must match, so a renamed heading stops the capture instead of photographing the wrong panel.
// Where the app marks its card titles, `headingSelector` names them and the heading must match a title exactly.
// `route` is resolved against the origin, so it is a hash for hash-routed apps and a path for the others.
// `identity` proves the origin serves this app (a selector, or the document title); `hide` lists overlays such as
// developer widgets that must not appear in any layer, and each must match, so a stale entry is noticed.
// A screen without a base may set its own taller `viewport` (same width) for a panel that does not fit the still's screen.
// `device` adds browser-context options for phone captures (isMobile, hasTouch); `gpu` launches the browser on the GPU (see the runner). A screen's `steps` drive a flow before
// it is captured: `press` a button by its accessible name, `type` into the first text box (or the one named `into`) and send, `choose` a visible
// option by its exact text, `wait` until a text is visible, `key` presses a key (Escape closes a menu whose close target is unreliable to click). Each waits for its target, so a scripted flow needs no delays.
// `hover` glides the pointer to the one visible element a selector matches (at `at`, shares of its box) over `glide` ms,
// waits for `expect` text (a tooltip proving the target) and rests `dwell` ms: timed, because it is for clips. A clip with
// `cursor` draws a pointer, since recorded video has none. `themeStorage` names the storage key an app reads its theme from
// when it does not follow the system scheme; each scheme's capture writes it before load.
// `schemes` (default light only) lists the colour schemes to capture. Each runs in a browser set to that scheme, so an app
// that follows the system scheme themes itself. A dark capture is written beside the light one as `<id>.dark.webp` and
// recorded as that layer's `darkSrc`. Both runs must find every panel at the same position and size (within a pixel), or the
// capture stops: the scene's depths and shifts are shared between themes, so a layout that differs would jump on a theme switch.
const VODAFONE={
 origin:'http://localhost:5176/',identity:{title:'Vodafone IoT Platform'},hide:['#root details.fixed'],headingSelector:'h2,[data-slot="card-title"]',
 schemes:['light','dark'],themeStorage:'vf-iot-theme',viewport:{width:1760,height:990},scale:2,settleMs:2500
};
// Clips record a taller screen so Operations and the map, which run below the 990 fold, are whole in the recording.
const VODAFONE_CLIP_VIEWPORT={width:1760,height:1240};
const OPERATION_ROWS='[data-slot="card"]:has(h2:text-is("Operations")) tbody tr';
const FOOTPRINT_MAP='[data-slot="card"]:has(h2:text-is("Global footprint")) [_echarts_instance_]';
// Bastion is a phone app with no routes: every screen is in-app state at '/'. Its live app keeps hidden copies of pages, which
// the visible-only matching skips.
const BASTION={origin:'http://localhost:5174/',identity:{title:'Bastion'},hide:[],viewport:{width:393,height:852},scale:3,settleMs:2500,gpu:true,device:{isMobile:true,hasTouch:true}};
const BASTION_PERPS=['btc','eth','hype'];
const BASTION_MENU=['Profile','Chats','Watchlist','History','Settings','Help & support'];
const BASTION_MORTGAGE='Top up the mortgage account, it’s short for today’s repayment.';
// The transcript stays pinned to its bottom, so on the 852 screen the review card's top sits under the header. The card's
// still and clip are taken on a taller screen of the same width, where it fits whole and holds still through every stage.
const BASTION_TALL={width:393,height:1000};
const BASTION_REVIEW='[data-payment-card="review"]';
const BASTION_TOP_UP=[{press:'Open assistant'},{choose:BASTION_MORTGAGE},{choose:'Money balance'}];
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
 // Vodafone's two carousel scenes share Merlin's landscape 1760×990. The lower panels run past the fold, so they are photographed
 // whole and stick out below the base.
 // The app keeps its theme in storage (`vf-iot-theme`), not the system scheme, so `themeStorage` sets it for each scheme.
 'vodafone-iot':{
  ...VODAFONE,
  screens:[
   {route:'/',ready:'[data-slot="card"]',base:'base',lift:[
    {id:'total-sims',selector:'[data-slot="card"]',heading:'Total SIMs'},
    {id:'health',selector:'[data-slot="card"]',heading:'Network health'},
    {id:'attention',selector:'[data-slot="card"]',heading:'Needs attention'},
    {id:'usage',selector:'[data-slot="card"]',heading:'Service usage'},
    {id:'operations',selector:'[data-slot="card"]',heading:'Operations'}
   ]}
  ],
  // Operations as a loop: the pointer climbs the rows from the bottom, each lighting up, then rests on the failed Change State
  // flag until its breakdown opens.
  clips:[{route:'/',ready:'[data-slot="card"]',cursor:true,viewport:VODAFONE_CLIP_VIEWPORT,steps:[
   ...[6,5,4,3,2,1].map(row=>({hover:`${OPERATION_ROWS}:nth-child(${row})`,at:[.62,.5],glide:320,dwell:380})),
   {hover:`${OPERATION_ROWS}:has-text("Change State") [data-slot="popover-trigger"]`,glide:520,expect:'Operation failed',dwell:1600}
  ],from:0,seconds:7.4,hold:1,layers:['operations']}]
 },
 'vodafone-iot-analytics':{
  ...VODAFONE,
  screens:[
   {route:'/analytics',ready:'[data-slot="card"]',base:'base',lift:[
    {id:'active',selector:'[data-slot="card"]',heading:'Active SIMs'},
    {id:'usage',selector:'[data-slot="card"]',heading:'Data usage'},
    {id:'sessions',selector:'[data-slot="card"]',heading:'Session success rate'},
    {id:'anomalies',selector:'[data-slot="card"]',heading:'SIMs with anomalies'},
    {id:'footprint',selector:'[data-slot="card"]',heading:'Global footprint'},
    {id:'health',selector:'[data-slot="card"]',heading:'Network health'}
   ]}
  ],
  // The map as a loop: the pointer tours the markets, each tooltip proving the bubble it rests on. Points are shares of the
  // chart's box (bubbles are canvas, not elements); Spain is left out because its bubble sits under Portugal's.
  clips:[{route:'/analytics',ready:'[data-slot="card"]',cursor:true,viewport:VODAFONE_CLIP_VIEWPORT,steps:[
   ...[['US',.226,.408],['UK',.495,.31],['Germany',.529,.328],['Romania',.569,.366],['Italy',.535,.387]]
    .map(([country,x,y])=>({hover:FOOTPRINT_MAP,at:[x,y],glide:650,expect:country,dwell:900}))
  ],from:0,seconds:8,hold:.6,layers:['footprint']}]
 },
 // Bastion's phone scenes, dark only. Home: the whole screen plays the account menu (it opens, the pointer runs down the items
 // and back up, Escape closes it), so no home panel lifts out of it; Explore's three big perps cards float beside it instead.
 bastion:{
  ...BASTION,
  screens:[
   {route:'/',ready:'.astryx-card',base:'base',lift:[]},
   {route:'/',ready:'.astryx-card',steps:[{press:'Explore'},{wait:'Perps'}],lift:BASTION_PERPS.map(id=>({id,selector:`[data-explore-link="#explore/asset/${id}"] > .astryx-card`}))}
  ],
  clips:[{route:'/',ready:'.astryx-card',cursor:true,steps:[
   {hover:'[aria-label="Open account menu"]',glide:500,dwell:300},{press:'Open account menu'},
   ...BASTION_MENU.concat(BASTION_MENU.slice(0,-1).reverse()).map(name=>({hover:`role=button[name="${name}"s]`,at:[.3,.5],glide:260,dwell:140})),
   {key:'Escape'}
  ],from:0,seconds:10.2,hold:.6,layers:['base']}]
 },
 // AI assistant: the screen plays the mortgage scenario chosen from the suggestions, the reasoning and the source choice card,
 // which holds a second before the loop restarts. The review card floats beside it and plays Confirm, Sending… and the check.
 'bastion-assistant':{
  ...BASTION,
  screens:[
   {route:'/',ready:'.astryx-card',base:'base',steps:[{press:'Open assistant'},{choose:BASTION_MORTGAGE},{wait:'Where should the $190 come from?'}],lift:[]},
   {route:'/',ready:'.astryx-card',viewport:BASTION_TALL,steps:[...BASTION_TOP_UP,{wait:'Confirm'}],lift:[{id:'review',selector:`${BASTION_REVIEW} .astryx-card`}]}
  ],
  clips:[
   {route:'/',ready:'.astryx-card',cursor:true,steps:[
    {press:'Open assistant'},{hover:`text="${BASTION_MORTGAGE}"`,glide:600,dwell:300},{choose:BASTION_MORTGAGE},{wait:'Where should the $190 come from?'}
   ],from:1,seconds:6.6,hold:1,layers:['base']},
   {route:'/',ready:'.astryx-card',cursor:true,viewport:BASTION_TALL,steps:[
    ...BASTION_TOP_UP,{wait:'Confirm'},{hover:`${BASTION_REVIEW} [data-payment-action="accept"]`,glide:600,dwell:300},{press:'Confirm'},{wait:'Transfer complete'}
   ],from:4,seconds:5.8,hold:1.4,layers:['review']}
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
   ]},
   // The lab-eligibility hover popover for a failed row, on the same table without the drawer (so no backdrop to hide).
   // It opens under the drawer's area, so the scene floats it in front rather than over a hole.
   {route:'/inventory/polished?scenario=1',ready:'tbody tr',hide:[],steps:[
    {hover:':nth-match(button[aria-label="Lab eligibility failed: scan report not processable"], 1)',expect:'Scan report not processable'}
   ],lift:[
    {id:'lab',selector:'[data-slot="hover-popover-content"]'}
   ]}
  ],
  // The drawer as a loop: Continue to Details, a shipment name and recipient typed, Confirm, processing, then the result held.
  // `seconds` runs past the success animation (2.2 s, the check draws last), so the held frame shows the check.
  // The backdrop only exists once the steps open the drawer, and the cut is the drawer alone, so nothing needs hiding.
  clips:[{route:'/inventory/polished?scenario=1',ready:'tbody tr',hide:[],steps:[
   {press:'Transfer'},{wait:'Eligible for transfer now'},{press:'Continue'},
   {type:'Test',into:'Shipment name',delay:110},{type:'Test',into:'Recipient URL',delay:110},
   {press:'Confirm transfer'},{wait:'Transfer successful'}
  ],from:2,seconds:8,hold:1,layers:['drawer']}]
 }
};
export {CAPTURES};
