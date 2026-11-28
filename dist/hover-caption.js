// The "caption" hover recipe shows the card's title and description over a blurred band at the
// bottom of its image. The caption lives inside .visual so it follows that frame's size and radius in
// every card layout; its text is read from the card's own copy, so content stays single-sourced.
// The blur is a pre-blurred copy of the image, not backdrop-filter: a live backdrop blur re-rendered
// on every frame of the fade and dropped most of them, while a static copy only fades its opacity.

const CAPTION_CLASS='hover-caption';

function captionText(card,selector,key){
 const node=card.querySelector(selector);
 return node?.dataset[key]?.trim()||node?.textContent.trim()||'';
}

function buildCaption(card){
 const title=captionText(card,'.card-copy .card-title-text','title');
 const summary=captionText(card,'.card-copy .project-summary','summary');
 if(!title&&!summary)throw new Error(`Hover caption needs a title or summary on card "${card.dataset.contentCard??card.getAttribute('href')}"`);
 const caption=document.createElement('div');
 caption.className=CAPTION_CLASS;
 // The card link's own label and copy already announce this text.
 caption.setAttribute('aria-hidden','true');
 const blur=document.createElement('img');blur.className='hover-caption-image';blur.alt='';blur.decoding='async';
 const shade=document.createElement('div');shade.className='hover-caption-shade';
 const text=document.createElement('div');text.className='hover-caption-text';
 if(title){const heading=document.createElement('p');heading.className='hover-caption-title';heading.textContent=title;text.append(heading);}
 if(summary){const body=document.createElement('p');body.className='hover-caption-summary';body.textContent=summary;text.append(body);}
 caption.append(blur,shade,text);
 return caption;
}

// Card images load lazily, so the copy follows the source image: same file, same fit inside the frame.
function followImage(visual,caption,signal){
 const source=visual.querySelector(':scope > img'),copy=caption.querySelector('.hover-caption-image');
 if(!source)return;
 const follow=()=>{
  if(!source.currentSrc)return;
  const style=getComputedStyle(source);
  copy.style.setProperty('--hover-caption-fit',style.objectFit);
  copy.style.setProperty('--hover-caption-position',style.objectPosition);
  if(copy.src!==source.currentSrc)copy.src=source.currentSrc;
 };
 follow();source.addEventListener('load',follow,{signal});
}

const followers=new WeakMap();

export function syncHoverCaptions(cards,enabled){
 for(const card of cards){
  const visual=card.querySelector(':scope > .visual');
  if(!visual)continue;
  followers.get(visual)?.abort();followers.delete(visual);
  visual.querySelector(`:scope > .${CAPTION_CLASS}`)?.remove();
  if(!enabled)continue;
  const caption=buildCaption(card),follower=new AbortController();
  visual.append(caption);followers.set(visual,follower);followImage(visual,caption,follower.signal);
 }
}
