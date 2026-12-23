import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {EASE,NAME_INTRO} from '../dist/motion-tokens.js';
import {DEFAULT_STORAGE_VALUES} from '../dist/default-settings.js';
import {revealDuration} from '../dist/text-stream-engine.js';

const read=name=>readFile(new URL(name.startsWith('scripts/')?'../'+name:'../dist/'+name,import.meta.url),'utf8');
const [css,html,app,transfer,styles,tokens,module]=await Promise.all(['name-intro.css','index.html','app.js','settings-transfer.js','scripts/client-styles.mjs','tokens.css','name-intro.js'].map(read));

// New behaviour starts off (ADR-005), and is saved and exported with the other settings.
assert.equal(DEFAULT_STORAGE_VALUES['prem-name-intro'],'false','The intro ships off');
assert(html.includes('<input id="nameIntro" type="checkbox">'),'Motion settings hold the switch');
assert(transfer.includes("nameIntro:'prem-name-intro'"),'The switch is exported and imported');
assert(styles.indexOf("'name-intro.css'")>styles.indexOf("'tokens.css'"),'The stylesheet ships in the bundle after the tokens');

// The page is hidden by the intro class without CSS transitions so the avatar never flashes before the intro; the overlay sits under the boot cover.
assert(css.includes(`:root.${NAME_INTRO.rootClass} :is(header .brand,header .brand-name,header .brand-role,#main,#dock,.site-footer){opacity:0;transition:none}`),'The page waits unpainted under the intro with no transition bleed');
assert(css.includes(`:root.${NAME_INTRO.flightClass} header .brand-name{opacity:0;transition:none}`),'The real header name stays hidden until touchdown while the page starts revealing');
assert(tokens.includes('--z-name-intro: 900;'),'The intro layer is a token');
assert(/--z-page-boot:1000/.test(await read('page-boot.css')),'The boot cover stays above the intro layer');

// It only plays on home, without reduced motion, loads on demand, and never stops the page from showing.
assert(app.includes("nameIntro&&!reduce.matches&&current==='work'"),'Home only, and not under reduced motion or Animation off');
assert(app.includes("import('./name-intro.js')")&&!/^import .*name-intro\.js/m.test(app),'The module loads on demand, off the first-load graph');
assert(app.includes('if(intro?.play())return;'),'A playing intro replaces the usual page fade');
assert(module.includes("console.error('Name intro failed; showing the page'")&&module.includes('settle();'),'A failure settles to the full page');
assert(module.includes("const SKIP_EVENTS=['pointerdown','keydown','wheel','hashchange'];"),'Any input settles the intro (interruptible)');

// The flight arcs: its two legs use different named curves, and both the name and h1 stream per grapheme on the compositor.
assert.notEqual(EASE.swoop,EASE.glide,'Different curves per axis bend the path');
assert(module.includes('easing:EASE.glide')&&module.includes('easing:EASE.swoop'),'Each leg names its curve');
assert(module.includes('wrapGraphemes(root,word)')&&module.includes('streamHeroHeading(root,heading'),'Name and h1 stream per grapheme without mid-stream DOM mutation');
assert(module.includes('staggerHeroLogos(logos,{delay:cursor,duration:NAME_INTRO.landDuration,step:NAME_INTRO.logoStep,lift:DISTANCE.exitDrop,scale:NAME_INTRO.logoScale,track})'),'Visible logos stagger in left to right with lift and scale');
assert(html.includes('class="brand-avatar" src="assets/prem.jpg"')&&html.includes('fetchpriority="high" decoding="sync"'),'Avatar fetches high-priority and decodes synchronously so its border never paints empty');
assert(module.includes('warmAvatar(root)')&&module.includes('revealAvatar(avatar,avatarReady,track)'),'Avatar pre-decodes during the intro and waits for decoded pixels before revealing');

// The whole sequence for the shipped name stays crisp and under 2.5s, with page reveal overlapping the second half of flight.
assert(NAME_INTRO.revealAt>0&&NAME_INTRO.revealAt<.75,'Avatar and page reveal begin during the flight');
const total=NAME_INTRO.startMs+revealDuration('Prem Luczak'.length,NAME_INTRO.stream)+NAME_INTRO.holdMs+Math.round(NAME_INTRO.travelMs*NAME_INTRO.revealAt)+NAME_INTRO.landMaxDelay+NAME_INTRO.landDuration;
assert(total<=2000,`The intro and landing take ${total}ms; keep it under 2s`);
assert(NAME_INTRO.anticipation>0&&NAME_INTRO.anticipation<.25,'The wind-up is a small share of the flight');
console.log(`Name intro passed: off by default, exported, home only, on-demand module, interruptible, arcing flight, ${total}ms total.`);
