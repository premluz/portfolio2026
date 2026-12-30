// Capture recipes for scripts/capture-exploded-layers.mjs, one per project. Authored data; the runner is the script.
// A panel is found by selector and, where the app gives it no stable id, by the heading its text starts with
// (prose in other panels may mention the same words). Only visible elements count (apps keep zero-size measuring
// copies). Exactly one element must match, so a renamed heading stops the capture instead of photographing the wrong panel.
// Where the app marks its card titles, `headingSelector` names them and the heading must match a title exactly.
// `route` is resolved against the origin, so it is a hash for hash-routed apps and a path for the others.
// `identity` proves the origin serves this app (a selector, or the document title); `hide` lists overlays such as
// developer widgets that must not appear in any layer, and each must match, so a stale entry is noticed.
// `device` adds browser-context options for phone captures (isMobile, hasTouch); `gpu` launches the browser on the GPU (see the runner). A screen's `steps` drive a flow before
// it is captured: `press` a button by its accessible name, `type` into the first text box (or the one named `into`) and send, `choose` a visible
// option by its exact text, `click` the visible element a selector matches, `wait` until a text is visible, `gone` until nothing visible matches a selector. Each waits for its
// target, so a scripted flow needs no delays.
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
const VODAFONE_SLOW_SIMS='/sims?scenario=slow-network',VODAFONE_SELECT_PAGE='[aria-label="Select all SIMs on this page"]';
// The role selector `press` itself uses; `:text-is()` misses Vodafone's buttons.
const vodafoneButtonHover=(name,dwell=350)=>({hover:`internal:role=button[name="${name}"s]`,glide:550,dwell});
const FOOTPRINT_MAP='[data-slot="card"]:has(h2:text-is("Global footprint")) [_echarts_instance_]';
// Bastion is a phone app with no routes: every screen is in-app state at '/'. Its live app keeps hidden copies of pages, which
// the visible-only matching skips.
const BASTION={origin:'http://localhost:5174/',identity:{title:'Bastion'},hide:[],viewport:{width:393,height:852},scale:3,clipScale:2,clipCrf:21,settleMs:2500,gpu:true,device:{isMobile:true,hasTouch:true}};
const BASTION_PERPS=['btc','eth','hype'];
// Tracr's Transfer drawer groups, by the chip text each preview row carries.
const TRACR_GROUPS=['eligible for transfer','locked','transferring','missing data'];
const tracrButtonHover=(name,dwell=350)=>({hover:`internal:role=button[name="${name}"s]`,glide:550,dwell});
// Typing is quick so the clip dwells on the flow, not the sentence.
const BASTION_TYPE_MS=14;
const BASTION_CONTINUE=[{hover:'internal:role=button[name="Continue"s]',glide:340,dwell:120},{press:'Continue'}];
const BASTION_MORTGAGE_BANNER='Mortgage Friday: $216 short',BASTION_MORTGAGE_SOURCE='Move $216 from Saving',BASTION_MORTGAGE_COVERED='Friday’s mortgage covered';
const BASTION_SEND_FUNDS='Where should the $50 come from?',BASTION_SEND_STABLE='Consolidate your stable USD balances';
// The full-screen review confirms via a slide-to-confirm handle, then reveals Done once the transfer settles.
const BASTION_REVIEW='[role="dialog"][aria-label="Review payment"]';
const BASTION_SLIDE=`${BASTION_REVIEW} >> [role="slider"][aria-label="Slide to confirm"]`;
const BASTION_SLIDE_TRACK=`${BASTION_REVIEW} >> [data-slide-submit]`;
const bastionConfirmAndDone=[
 {slide:BASTION_SLIDE,across:BASTION_SLIDE_TRACK,glide:380,dwell:120,drag:520},{wait:'Transfer complete'},
 {hover:`${BASTION_REVIEW} >> internal:role=button[name="Done"s]`,glide:340,dwell:200},{press:'Done'}
];
// A press leaves the pointer on the button, and Ask's button then shows a white "Close chat" tooltip over the pane, so the
// pointer rests on the breadcrumb (no hover state) before anything is photographed or recorded. The tooltip fades out after the
// pointer leaves, so the pointer dwells long enough that a clip starting at the next step no longer shows it.
const MERLIN_POINTER_AWAY={hover:'.astryx-breadcrumbs',dwell:1000};
const CAPTURES={
 merlin:{
  // 1760×990 is wide enough for the portfolio's full card layout beside the open Ask pane.
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],forceScheme:true,viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#portfolio',ready:'.astryx-card',base:'base',steps:[
    {press:'Collapse sidebar'},{press:'Ask'},MERLIN_POINTER_AWAY,{type:'Identify best performing assets this quarter',into:'Message input'},{wait:'Brightlane DAO'}
   ],lift:[
    {id:'overview',selector:'.astryx-card',heading:'What changed'},
    {id:'risk',selector:'.astryx-card',heading:'Risk'},
    {id:'value',selector:'.astryx-card',heading:'Where this value came from'},
    {id:'allocation',selector:'.astryx-card',heading:'Allocation'},
    {id:'ask',selector:'[data-pane="transcript"]'}
   ]},
   {route:'#entity-detail/zenith-protocol',ready:'.astryx-card',lift:[
    {id:'price',selector:'.astryx-card:has(.tv-lightweight-charts)'}
   ]}
  ],
  // The Ask pane as a loop: the question sent, the reasoning, then the answer and its charts. `from` is the index of the step
  // where the clip starts (3 = typing the question); the layout is the same as the still's because the same steps ran first.
  clips:[{route:'#portfolio',ready:'.astryx-card',steps:[
   {press:'Collapse sidebar'},{press:'Ask'},MERLIN_POINTER_AWAY,{type:'Identify best performing assets this quarter',into:'Message input'},{wait:'Brightlane DAO'}
  ],from:3,seconds:8,speed:2,hold:1.2,layers:['ask']}]
 },
 // Merlin's Risk tab, same size and sidebar state as the portfolio so the carousel keeps one footprint. The two tables run past
 // the fold, so their photos are whole and stick out below the base, as Vodafone's do.
 'merlin-risk':{
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],forceScheme:true,viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#portfolio',ready:'.astryx-card',base:'base',steps:[{press:'Collapse sidebar'},{press:'Risk'},MERLIN_POINTER_AWAY],lift:[
    {id:'exposure',selector:'.astryx-card:has-text("Concentration (HHI)")'},
    {id:'limits',selector:'.astryx-card:has-text("Largest stock sector")'},
    {id:'drivers',selector:'.astryx-card',heading:'What drives it'},
    {id:'sectors',selector:'.astryx-card',heading:'Sector exposure'}
   ]}
  ]
 },
 // Merlin's Discover page (`#entities`), same size and sidebar state as the portfolio. Five tokenized bond cards lift from the
 // grid; the movers row sits far below the fold.
 'merlin-discover':{
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],forceScheme:true,viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#entities',ready:'.astryx-card',base:'base',steps:[{press:'Collapse sidebar'},MERLIN_POINTER_AWAY],lift:[
    {id:'alderney',selector:'.astryx-card',heading:'NordBond 2029'},
    {id:'rosmoor',selector:'.astryx-card',heading:'Aldergate Estates'},
    {id:'cresthaven',selector:'.astryx-card',heading:'Helios Yield Fund'},
    {id:'ostrand',selector:'.astryx-card',heading:'Ondo US Dollar Yield'},
    {id:'kesteren',selector:'.astryx-card',heading:'Circle USYC'}
   ]}
  ]
 },
 // Merlin's Screener page (`#screener`), same size and sidebar state as the portfolio. Popular screens and five asset cards lift.
 'merlin-screener':{
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],forceScheme:true,viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#screener',ready:'.astryx-card',base:'base',steps:[{press:'Collapse sidebar'},MERLIN_POINTER_AWAY],lift:[
    {id:'popular',selector:'.astryx-card',heading:'Popular screens'},
    {id:'nordbond',selector:'.astryx-card',heading:'NordBond 2029'},
    {id:'aldergate',selector:'.astryx-card',heading:'Aldergate Estates'},
    {id:'helios',selector:'.astryx-card',heading:'Helios Yield Fund'},
    {id:'ondo',selector:'.astryx-card',heading:'Ondo US Dollar Yield'},
    {id:'circle',selector:'.astryx-card',heading:'Circle USYC'}
   ]}
  ]
 },
 // Merlin's Market Pulse page (`#market-pulse`), same size and sidebar state as the portfolio. Signal cards, summary and market map lift.
 'merlin-market-pulse':{
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],forceScheme:true,viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#market-pulse',ready:'.astryx-card',base:'base',steps:[{press:'Collapse sidebar'},MERLIN_POINTER_AWAY],lift:[
    {id:'outlier',selector:'.astryx-card',heading:'Outlier move'},
    {id:'sector-split',selector:'.astryx-card',heading:'Sector split'},
    {id:'breadth',selector:'.astryx-card',heading:'Breadth skew'},
    {id:'summary',selector:'.astryx-card',heading:'Market summary'},
    {id:'map',selector:'.astryx-card',heading:'Market map'}
   ]}
  ]
 },
 // Merlin's second carousel scene: Zenith's asset page at the same size and sidebar state as the portfolio, so the two
 // share one footprint. Stories & Analysis sits below the fold, so it has no hole on the base and floats in (`appears` in the scene).
 'merlin-asset':{
  origin:'http://localhost:5175/',identity:{selector:'html[data-astryx-theme]'},hide:[],schemes:['light','dark'],forceScheme:true,viewport:{width:1760,height:990},scale:2,settleMs:2500,
  screens:[
   {route:'#entity-detail/zenith-protocol',ready:'.astryx-card',base:'base',steps:[{press:'Collapse sidebar'},MERLIN_POINTER_AWAY],lift:[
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
 // Vodafone's third carousel scene is not exploded: the whole screen plays a bulk Change State on the app's Slow network mock
 // scenario (`?scenario=slow-network`, every endpoint about 4 s), so the validation spinner and the submit wait are real. Tick the
 // page, Select all 14,400, Actions, Change state, Active.Live, validation, Continue, Yes, proceed, ending on the submitted toast.
 'vodafone-iot-change-state':{
  ...VODAFONE,
  screens:[{route:VODAFONE_SLOW_SIMS,ready:VODAFONE_SELECT_PAGE,base:'base',lift:[]}],
  clips:[{route:VODAFONE_SLOW_SIMS,ready:VODAFONE_SELECT_PAGE,cursor:true,steps:[
   {hover:VODAFONE_SELECT_PAGE,glide:700,dwell:500},{check:'Select all SIMs on this page'},
   ...['Select all','Actions'].flatMap(name=>[vodafoneButtonHover(name),{press:name}]),{wait:'Change state'},
   vodafoneButtonHover('Change state'),{press:'Change state'},
   vodafoneButtonHover('New state'),{press:'New state'},{wait:'Select state'},
   // The pick leaves the pointer over the New state row, so it rests on the dimmed page heading while validation runs. Not the
   // drawer's own title: the drawer is still sliding back from the picker, so its box is measured mid-move. A CSS match, because
   // the modal drawer hides the page from role queries.
   vodafoneButtonHover('Active.Live'),{press:'Active.Live'},{hover:':is(h1,h2):has-text("Search results")',glide:650},
   {wait:'SIMs valid for action (14,364)'},
   vodafoneButtonHover('Continue',500),{press:'Continue'},{wait:'Are you sure you wish to proceed with action?'},
   vodafoneButtonHover('Yes, proceed',500),{press:'Yes, proceed'}
  ],from:0,seconds:25,speed:1.5,hold:1.5,layers:['base']}]
 },
 // Bastion, dark only: a phone whose whole screen plays the assistant journey (open the assistant, "Send $50 to Daniel for
 // coffee" typed fast, which Daniel, which funds, the full-screen review, Confirm, Transfer complete, Done, the review folding
 // back into the chat, held 1 s), so no home panel lifts out of it; Explore's three big perps cards float beside it instead.
 // The send flow offers no USDC source; its stablecoin choice is "Consolidate your stable USD balances".
 bastion:{
  ...BASTION,
  screens:[
   {route:'/',ready:'.astryx-card',base:'base',lift:[]},
   {route:'/',ready:'.astryx-card',steps:[{press:'Explore'},{wait:'Perps'}],lift:BASTION_PERPS.map(id=>({id,selector:`[data-explore-link="#explore/asset/${id}"] > .astryx-card`}))}
  ],
  clips:[{route:'/',ready:'.astryx-card',cursor:true,steps:[
   {pause:300},
   {hover:'internal:role=button[name="Open assistant"s]',glide:380,dwell:350},{press:'Open assistant'},
   {pause:300},
   {hover:':text-is("Review Priya’s $240 payment request.")',glide:300,dwell:180},
   {hover:':text-is("View market opportunities")',glide:260,dwell:180},
   {hover:':text-is("View portfolio details")',glide:260,dwell:200},
   {hover:'[aria-label="Message input"]',glide:340,dwell:140},
   {type:'Send $50 to Daniel for coffee',into:'Message input',delay:BASTION_TYPE_MS},{wait:'Which Daniel did you mean?'},
   // In the chat a pick only selects; Continue moves on.
   {hover:':text-is("Daniel Jones")',glide:380,dwell:140},{choose:'Daniel Jones'},...BASTION_CONTINUE,{wait:BASTION_SEND_FUNDS},
   {hover:`:text-is("${BASTION_SEND_STABLE}")`,glide:380,dwell:140},{choose:BASTION_SEND_STABLE},...BASTION_CONTINUE,{wait:'Review payment'},
   ...bastionConfirmAndDone,{gone:BASTION_REVIEW}
  ],from:0,after:.6,layers:['base']}]
 },
 // Bastion's mortgage banner resolving in place, same phone and scale: tap Home's "Mortgage Friday" banner, it grows into its
 // question, pick Move $216 from Saving, Confirm, the full-screen review, Slide to confirm, Transfer complete, Done, then the banner
 // reads "Friday’s mortgage covered" and turns to dust, held .5 s. The banner's labelled button sits under its icon, so its
 // visible text is tapped. The still is Home.
 'bastion-mortgage':{
  ...BASTION,
  screens:[{route:'/',ready:'.astryx-card',base:'base',lift:[]}],
  clips:[{route:'/',ready:'.astryx-card',cursor:true,steps:[
   {pause:300},
   {hover:`:text-is("${BASTION_MORTGAGE_BANNER}")`,glide:380,dwell:400},{choose:BASTION_MORTGAGE_BANNER},{wait:'How should I cover it?'},
   {hover:`:text-is("${BASTION_MORTGAGE_SOURCE}")`,glide:380,dwell:150},{choose:BASTION_MORTGAGE_SOURCE},
   {hover:'[role="dialog"][aria-label="Spending will be $215.89 short on Friday"] >> internal:role=button[name="Confirm"s]',glide:340,dwell:140},
   {press:'Confirm'},{wait:'Review payment'},
   ...bastionConfirmAndDone,{wait:BASTION_MORTGAGE_COVERED},{gone:`:text-is("${BASTION_MORTGAGE_COVERED}")`}
  ],from:0,after:.5,layers:['base']}]
 },
 // Bastion's Explore tab (its Discover), same phone and scale as Home so the carousel keeps one footprint. The top Trending row
 // and the BTC and ETH perps cards lift from their slots; Home floats those same cards beside the phone.
 'bastion-explore':{
  ...BASTION,
  screens:[
   {route:'/',ready:'.astryx-card',base:'base',steps:[{press:'Explore'},{wait:'Perps'}],lift:[
    // The row, not its link: the link covers only the name block, without the logo and price.
    {id:'lisk',selector:'.astryx-item:has(> a[href="#explore/asset/lisk"])'},
    ...['btc','eth'].map(id=>({id,selector:`[data-explore-link="#explore/asset/${id}"] > .astryx-card`}))
   ]}
  ]
 },
 // Bastion's Bitcoin page; only the Market card lifts (owner's choice, 2026-12-02). Loading `#explore/asset/btc` directly falls back to Home, so the steps tap the BTC card on Explore.
 'bastion-btc':{
  ...BASTION,
  screens:[
   {route:'/',ready:'.astryx-card',base:'base',steps:[{press:'Explore'},{wait:'Perps'},{choose:'BTC'},{wait:'Market cap'}],lift:[
    {id:'market',selector:'section[aria-label="Market"] dl'}
   ]}
  ]
 },
 // Tracr is one dense table with no cards, so its layers are the page's own structure plus four rows that tell its story
 // (all clear, Locked, Missing check, Transferring), matched by their carat value. Dark only. Vite moves it off 5173 when
 // that port is taken; the title identity then refuses the other app, and `--origin` points at the port Vite printed.
 tracr:{
  origin:'http://localhost:5173/',identity:{title:'Tracr'},hide:[],viewport:{width:1440,height:900},scale:2,clipScale:2,settleMs:2000,
  screens:[
   {route:'/inventory/polished',ready:'tbody tr',base:'base',lift:[]},
   // The lab-eligibility hover popover for a failed row. It opens where the drawer sits, so the scene floats it in front
   // rather than over a hole.
   {route:'/inventory/polished',ready:'tbody tr',steps:[
    {hover:':nth-match(button[aria-label="Lab eligibility failed: scan report not processable"], 1)',expect:'Scan report not processable'}
   ],lift:[
    {id:'lab',selector:'[data-slot="hover-popover-content"]'}
   ]}
  ],
  // The whole screen plays the full transfer (owner's choice, 2026-12-08, replacing the drawer-only clip): Select all, Transfer,
  // each group previewed and closed, Unlock all, Continue, Details typed, Confirm, processing, the result held. Retina via clipScale.
  clips:[{route:'/inventory/polished',ready:'tbody tr',cursor:true,steps:[
   {hover:'internal:role=checkbox[name="Select all"s]',glide:700,dwell:400},{check:'Select all'},
   tracrButtonHover('Transfer'),{press:'Transfer'},{wait:'Eligible for transfer now'},
   ...TRACR_GROUPS.flatMap(group=>[{hover:`[role="dialog"] button:has(:text-matches("^[0-9]+ ${group}$"))`,glide:500,dwell:300},{click:`[role="dialog"] button:has(:text-matches("^[0-9]+ ${group}$"))`},{wait:'Done'},
    tracrButtonHover('Done',600),{press:'Done'},{gone:`[role="dialog"]:has-text("Not eligible – ")`}]),
   tracrButtonHover('Unlock all',300),{press:'Unlock all'},
   tracrButtonHover('Continue',400),{press:'Continue'},{wait:'Shipment name'},
   {type:'Test',into:'Shipment name',delay:110},{type:'Test',into:'Recipient URL',delay:110},
   tracrButtonHover('Confirm transfer',300),{press:'Confirm transfer'},{wait:'Transfer successful'}
  ],from:0,after:2.5,speed:1.5,hold:1,layers:['base']}]
 }
};
export {CAPTURES};
