// Opening a project makes the home layer inert, which drops keyboard focus to <body>. When a card was
// opened from the keyboard, hand focus back to that card once the visitor is back on its page.
// Pointer opens are left alone so a mouse user pressing Escape does not get a focus ring.
const CARD_SELECTOR='[data-card],[data-content-card]';
const OPEN_KEYS=new Set(['Enter',' ']);
const cardId=card=>card.dataset.card||card.dataset.contentCard;

export function mountFocusReturn({doc=document,win=window}={}){
 let pending='';
 const keydown=event=>{
  if(!OPEN_KEYS.has(event.key))return;
  const card=event.target?.closest?.(CARD_SELECTOR);
  if(card)pending=cardId(card);
 };
 const settled=()=>{
  if(!pending||win.location.hash.slice(1)===pending)return;
  const id=pending;pending='';
  const active=doc.activeElement;
  if(active&&active!==doc.body)return;
  // The same project can also sit in a hidden carousel copy, so only a rendered card qualifies.
  const card=[...doc.querySelectorAll(CARD_SELECTOR)].find(node=>cardId(node)===id&&!node.closest('[inert]')&&node.checkVisibility());
  card?.focus({preventScroll:true});
 };
 doc.addEventListener('keydown',keydown,true);
 win.addEventListener('portfolio-route-settled',settled);
 return {destroy(){doc.removeEventListener('keydown',keydown,true);win.removeEventListener('portfolio-route-settled',settled);}};
}
