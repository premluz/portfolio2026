// Bastion's payment card on its hero stage (decor 'bastion-card', see hero-projects.js): a matte black card with
// Bastion's copper hairline, real thickness and a gloss highlight. It rises in with the explosion, tilts toward a
// fine pointer anywhere over the stage, and otherwise drifts slowly. Bespoke to Bastion; other projects never load it.
// The script only writes custom properties on the card; bastion-card.css turns them into transforms and light.
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export const CARD=Object.freeze({
 // Degrees of tilt at the stage's edge, and the resting lean so the card reads as an object, not a sticker.
 tiltMax:18,rest:{rx:8,ry:-14},
 // Share of the remaining distance covered each frame (at 60 fps): soft follow, no overshoot.
 follow:.1,
 // Idle drift: degrees and the length of one slow loop.
 idleTilt:3,idlePeriodMs:9000,
 // Below this change per frame the card counts as settled and the loop sleeps.
 settled:.01
});

// Pointer position over the stage, -1..1 from its centre on each axis.
export function pointerShare({x,y},rect){
 return {x:clamp((x-rect.left)/rect.width*2-1,-1,1),y:clamp((y-rect.top)/rect.height*2-1,-1,1)};
}
// A pointer to the right turns the card's right side away (rotateY), one above tips its top back (rotateX).
export function cardPose(share,card=CARD){
 return {rx:card.rest.rx-share.y*card.tiltMax,ry:card.rest.ry+share.x*card.tiltMax};
}
export function idlePose(now,card=CARD){
 const t=now/card.idlePeriodMs*Math.PI*2;
 return {rx:card.rest.rx+Math.sin(t)*card.idleTilt,ry:card.rest.ry+Math.cos(t*.7)*card.idleTilt};
}
// The highlight sits where the light would catch the card: opposite its tilt, in percent of the face.
export function glossPoint(pose,card=CARD){
 return {x:clamp(50-(pose.ry-card.rest.ry)/card.tiltMax*45,0,100),y:clamp(50+(pose.rx-card.rest.rx)/card.tiltMax*45,0,100)};
}
export function approach(current,target,dt,card=CARD){
 const k=1-Math.pow(1-card.follow,dt);
 return {rx:current.rx+(target.rx-current.rx)*k,ry:current.ry+(target.ry-current.ry)*k};
}

export const bastionCardMarkup=()=>'<div class="bastion-card" aria-hidden="true"><div class="bastion-card-shadow"></div><div class="bastion-card-body"><i class="bastion-card-edge"></i><i class="bastion-card-edge"></i><i class="bastion-card-edge"></i><div class="bastion-card-face"><span class="bastion-card-mark">Bastion</span><span class="bastion-card-chip"></span><span class="bastion-card-line"></span><span class="bastion-card-number">•••• 4821</span><span class="bastion-card-gloss"></span></div></div></div>';

function paintPose(node,pose){
 const gloss=glossPoint(pose);
 node.style.setProperty('--bastion-card-rx',pose.rx.toFixed(2)+'deg');node.style.setProperty('--bastion-card-ry',pose.ry.toFixed(2)+'deg');
 node.style.setProperty('--bastion-card-gx',gloss.x.toFixed(1)+'%');node.style.setProperty('--bastion-card-gy',gloss.y.toFixed(1)+'%');
}

export function mountDecor(stage,{reduced=()=>false,environment=globalThis}={}){
 stage.insertAdjacentHTML('beforeend',bastionCardMarkup());
 const node=stage.lastElementChild,fine=environment.matchMedia?.('(hover:hover) and (pointer:fine)').matches;
 let pose={...CARD.rest},pointer=null,frame=0,last=0,visible=false,dead=false;
 const tick=now=>{
  frame=0;const dt=last?clamp((now-last)/16.667,.3,2):1;last=now;
  const target=pointer?cardPose(pointer):idlePose(now),next=approach(pose,target,dt);
  const moved=Math.abs(next.rx-pose.rx)+Math.abs(next.ry-pose.ry);pose=next;paintPose(node,pose);
  // The idle drift keeps the loop alive while on screen; a held pointer lets it sleep once it has arrived.
  if(visible&&(!pointer||moved>CARD.settled))frame=environment.requestAnimationFrame(tick);
 };
 const wake=()=>{if(!dead&&visible&&!frame&&!reduced()){last=0;frame=environment.requestAnimationFrame(tick);}};
 const onMove=event=>{pointer=pointerShare({x:event.clientX,y:event.clientY},stage.getBoundingClientRect());wake();};
 const onLeave=()=>{pointer=null;wake();};
 if(fine){stage.addEventListener('pointermove',onMove);stage.addEventListener('pointerleave',onLeave);}
 const observer=new environment.IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible){environment.cancelAnimationFrame(frame);frame=0;}else wake();});
 observer.observe(stage);paintPose(node,pose);
 return {
  // Rises with the explosion: e is the explode progress, 0 at rest and 1 when the layers have lifted.
  paint(e){node.style.setProperty('--bastion-card-enter',reduced()?'1':e.toFixed(3));},
  destroy(){dead=true;observer.disconnect();environment.cancelAnimationFrame(frame);stage.removeEventListener('pointermove',onMove);stage.removeEventListener('pointerleave',onLeave);node.remove();}
 };
}
