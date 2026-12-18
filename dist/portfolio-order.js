// Reordering a dev panel list (Content › Portfolio, Content › Testimonials). Drag a row by its handle, or focus the
// handle and press ArrowUp / ArrowDown. The row moves live in the list; onReorder hears the new id order once done.
function moveToPointer(list,dragged,y,rowSelector){
 for(const row of list.querySelectorAll(rowSelector)){
  if(row===dragged)continue;
  const box=row.getBoundingClientRect();
  if(y<box.top||y>box.bottom)continue;
  const before=y<box.top+box.height/2;
  if(before&&row.previousElementSibling!==dragged)row.before(dragged);
  if(!before&&row.nextElementSibling!==dragged)row.after(dragged);
  return;
 }
}

export function mountPortfolioOrder(list,{canChange=()=>true,onReorder,rowAttr='data-portfolio-project',handleAttr='data-portfolio-handle'}){
 const rowSelector=`[${rowAttr}]`,handleSelector=`[${handleAttr}]`;
 const idsOf=()=>[...list.querySelectorAll(rowSelector)].map(row=>row.getAttribute(rowAttr));
 let drag=null;
 const finish=()=>{
  if(!drag)return;
  const {row,start}=drag;drag=null;delete row.dataset.dragging;
  const ids=idsOf();if(ids.join()!==start)onReorder(ids);
 };
 list.addEventListener('pointerdown',event=>{
  const handle=event.target.closest(handleSelector);if(!handle||event.button!==0||!canChange())return;
  event.preventDefault();handle.setPointerCapture(event.pointerId);
  const row=handle.closest(rowSelector);row.dataset.dragging='true';drag={row,start:idsOf().join()};
 });
 list.addEventListener('pointermove',event=>{if(drag)moveToPointer(list,drag.row,event.clientY,rowSelector);});
 list.addEventListener('pointerup',finish);
 list.addEventListener('pointercancel',finish);
 list.addEventListener('keydown',event=>{
  const handle=event.target.closest(handleSelector);if(!handle||!['ArrowUp','ArrowDown'].includes(event.key))return;
  event.preventDefault();if(!canChange())return;
  const row=handle.closest(rowSelector),up=event.key==='ArrowUp',neighbour=up?row.previousElementSibling:row.nextElementSibling;
  if(!neighbour)return;
  up?neighbour.before(row):neighbour.after(row);handle.focus();onReorder(idsOf());
 });
}
