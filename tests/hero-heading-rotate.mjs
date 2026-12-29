import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {EASE,HERO_ROTATE} from '../dist/motion-tokens.js';
import {DEFAULT_STORAGE_VALUES} from '../dist/default-settings.js';
import {HERO_ROTATE_LEAD,HERO_ROTATE_PHRASES} from '../dist/hero-heading-rotate.js';

const read=name=>readFile(new URL(name.startsWith('scripts/')?'../'+name:'../dist/'+name,import.meta.url),'utf8');
const [css,html,app,transfer,styles,tokens,module]=await Promise.all(['hero-heading-rotate.css','index.html','app.js','settings-transfer.js','scripts/client-styles.mjs','tokens.css','hero-heading-rotate.js'].map(read));

// Starts off behind a developer setting (ADR-005), persists and exports/imports.
assert.equal(DEFAULT_STORAGE_VALUES['prem-animated-hero-heading'],'false','Animated hero h1 ships off');
assert.equal(DEFAULT_STORAGE_VALUES['prem-animated-hero-heading-dwell'],String(HERO_ROTATE.dwellMs/1000),'Default stay matches HERO_ROTATE.dwellMs in seconds');
assert.equal(DEFAULT_STORAGE_VALUES['prem-animated-hero-heading-first-dwell'],String(HERO_ROTATE.firstDwellMs/1000),'Default first pause matches HERO_ROTATE.firstDwellMs in seconds');
assert(html.includes('<input id="animatedHeroHeading" type="checkbox">'),'Motion settings hold the toggle');
assert(html.includes('<input id="animatedHeroHeadingDwell" type="range" min="0.5" max="5" step="0.1" value="1.4">'),'Motion settings hold the stay slider in seconds');
assert(html.includes('<input id="animatedHeroHeadingFirstDwell" type="range" min="0.5" max="10" step="0.1" value="2.8">'),'Motion settings hold the first-pause slider in seconds');
assert(transfer.includes("animatedHeroHeading:'prem-animated-hero-heading'")&&transfer.includes("animatedHeroHeadingDwell:'prem-animated-hero-heading-dwell'")&&transfer.includes("animatedHeroHeadingFirstDwell:'prem-animated-hero-heading-first-dwell'"),'Toggle, stay and first-pause sliders export and import');
assert(HERO_ROTATE.dwellMs<=1500,'Default rotation stay is brisk');
assert(HERO_ROTATE.firstDwellMs>HERO_ROTATE.dwellMs,'First phrase stays longer on landing so eyes can settle');
assert(module.includes('firstDwell')&&module.includes('waitingForIntro')&&module.includes('setFirstDwell(nextMs)'),'First hold applies on load, after the name intro finishes, and updates live');
assert(module.includes('setDwell(nextMs)'),'Stay slider updates active rotator without tearing down DOM');
assert(styles.indexOf("'hero-heading-rotate.css'")>styles.indexOf("'tokens.css'"),'Stylesheet ships in client bundle after tokens');
assert(tokens.includes('--hero-rotate-pad: .16em;'),'Clip descender padding is a token');

// Loads on demand, keeping the first-load module graph clean.
assert(app.includes("import('./hero-heading-rotate.js')")&&!/^import .*hero-heading-rotate\.js/m.test(app),'Module loads on demand');
assert(app.includes('syncAnimatedHeroHeading()'),'Mounted on home and synced on toggle and animation preference change');

// Authored copy and animation discipline (Emil Kowalski / MOTION.md): compositor properties, faster exit than entrance, small blur cap.
assert.equal(HERO_ROTATE_LEAD,'Product designer for');
assert.deepEqual([...HERO_ROTATE_PHRASES],['data-rich systems','enterprise transformation','design systems','prototypes in code','AI experiences']);
assert(HERO_ROTATE.exitMs<HERO_ROTATE.enterMs,'Exits are faster than entrances');
assert(HERO_ROTATE.blurPx>0&&HERO_ROTATE.blurPx<=4,'Crossfade blur stays subtle (well under 20px)');
assert(module.includes('easing:EASE.leave')&&module.includes('easing:EASE.settle'),'Exit uses leave curve and entrance uses settle curve');
assert(css.includes('display:grid')&&css.includes('grid-area:1 / 1')&&css.includes('overflow:hidden'),'Clipped grid slot prevents layout shift');
assert(module.includes('visibilitychange')&&module.includes('IntersectionObserver'),'Pauses in background tabs and off-screen');
assert(module.includes('if(!reduced())schedule('),'Reduced motion / Animation off shows static phrase without looping');
assert(EASE.leave!==EASE.settle,'Exit and entrance curves remain distinct');

console.log('Hero heading rotate passed: off by default, exported, on-demand module, compositor-only swap, pauses off-screen/hidden/reduced.');
