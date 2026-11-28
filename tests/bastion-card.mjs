import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CARD,pointerShare,cardPose,idlePose,glossPoint,approach,bastionCardMarkup} from '../dist/bastion-card.js';
import {explodedScenes,heroProjectScenes} from '../dist/exploded-scenes.js';
import {clientStyles} from '../scripts/client-styles.mjs';

const rect={left:100,top:50,width:400,height:200};
assert.deepEqual(pointerShare({x:300,y:150},rect),{x:0,y:0},'The stage centre is neutral');
assert.deepEqual(pointerShare({x:500,y:50},rect),{x:1,y:-1});
assert.deepEqual(pointerShare({x:9999,y:-9999},rect),{x:1,y:-1},'Outside the stage it holds the edge value');

// At rest the card leans; a pointer turns it toward itself, within tiltMax of rest.
assert.deepEqual(cardPose({x:0,y:0}),CARD.rest);
const right=cardPose({x:1,y:0}),up=cardPose({x:0,y:-1});
assert.equal(right.ry,CARD.rest.ry+CARD.tiltMax);assert.equal(up.rx,CARD.rest.rx+CARD.tiltMax);
for(const now of [0,1234,CARD.idlePeriodMs*.25,99999]){const idle=idlePose(now);assert(Math.abs(idle.rx-CARD.rest.rx)<=CARD.idleTilt&&Math.abs(idle.ry-CARD.rest.ry)<=CARD.idleTilt,'Idle drift stays small');}

// The highlight moves opposite the tilt and never leaves the face.
assert.deepEqual(glossPoint(CARD.rest),{x:50,y:50});
assert(glossPoint(right).x<50,'Turned right, the light catches the left');
for(const share of [{x:1,y:1},{x:-1,y:-1}]){const g=glossPoint(cardPose(share));assert(g.x>=0&&g.x<=100&&g.y>=0&&g.y<=100);}

// Following is frame-rate independent: two half frames land where one whole frame does.
const from={rx:0,ry:0},to={rx:10,ry:-10},one=approach(from,to,2),two=approach(approach(from,to,1),to,1);
assert(Math.abs(one.rx-two.rx)<1e-9&&Math.abs(one.ry-two.ry)<1e-9);
assert(approach(from,to,1).rx<to.rx,'It eases toward the target, never past it');

const markup=bastionCardMarkup();
assert.match(markup,/^<div class="bastion-card" aria-hidden="true">/,'Decoration only');
assert.equal((markup.match(/bastion-card-edge/g)||[]).length,3,'Three edge layers give it thickness');
assert(!/style=/.test(markup),'No inline styles in markup');

// Bespoke to Bastion: only its scene names the decor, and the loader knows it.
assert.deepEqual(heroProjectScenes.filter(id=>explodedScenes[id].decor),['bastion']);
assert.equal(explodedScenes.bastion.decor,'bastion-card');
assert.match(await readFile(new URL('../dist/hero-projects.js',import.meta.url),'utf8'),/'bastion-card':\(\)=>import\('\.\/bastion-card\.js'\)/);
assert(clientStyles.includes('bastion-card.css'));
console.log('bastion-card: ok');
