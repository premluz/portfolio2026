// Reordering the dev panel's project list (Content › Portfolio). Drag a row by its handle, or focus the handle and
// press ArrowUp / ArrowDown. The row moves live in the list; onReorder hears the new id order once the move ends.
const rowsOf=list=>[...list.querySelectorAll('[data-portfolio-project]')];
const idsOf=list=>rowsOf(list).map(row=>row.dataset.portfolioProject);

// The row the pointer is over decides the drop: above its middle the dragged row goes before it, below it after.
function moveToPointer(list,dragged,y){
 for(const row of rowsOf(list)){
  if(row===dragged)continue;
  const box=row.getBoundingClientRect();
  if(y<box.top||y>box.bottom)continue;
  const before=y<box.top+box.height/2;
  if(before&&row.previousElementSibling!==dragged)row.before(dragged);
  if(!before&&row.nextElementSibling!==dragged)row.after(dragged);
  return;
 }
}

export function mountPortfolioOrder(list,{canChange=()=>true,onReorder}){
 let drag=null;
 const finish=()=>{
  if(!drag)return;
  const {row,start}=drag;drag=null;delete row.dataset.dragging;
  const ids=idsOf(list);if(ids.join()!==start)onReorder(ids);
 };
 list.addEventListener('pointerdown',event=>{
  const handle=event.target.closest('[data-portfolio-handle]');if(!handle||event.button!==0||!canChange())return;
  event.preventDefault();handle.setPointerCapture(event.pointerId);
  const row=handle.closest('[data-portfolio-project]');row.dataset.dragging='true';drag={row,start:idsOf(list).join()};
 });
 list.addEventListener('pointermove',event=>{if(drag)moveToPointer(list,drag.row,event.clientY);});
 list.addEventListener('pointerup',finish);
 list.addEventListener('pointercancel',finish);
 list.addEventListener('keydown',event=>{
  const handle=event.target.closest('[data-portfolio-handle]');if(!handle||!['ArrowUp','ArrowDown'].includes(event.key))return;
  event.preventDefault();if(!canChange())return;
  const row=handle.closest('[data-portfolio-project]'),up=event.key==='ArrowUp',neighbour=up?row.previousElementSibling:row.nextElementSibling;
  if(!neighbour)return;
  up?neighbour.before(row):neighbour.after(row);handle.focus();onReorder(idsOf(list));
 });
}
