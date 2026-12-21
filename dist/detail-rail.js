// Syncs --detail-rail-height on the sticky project detail left rail so tall rails scroll with the page first.
export function mountDetailRail(root) {
 const rail = root?.querySelector?.('.surface.detail > .detail-layout > .description');
 if (!rail) return null;
 const sync = () => {
  const height = Math.ceil(rail.getBoundingClientRect?.().height || 0);
  if (height <= 0) return;
  const value = `${height}px`;
  if (rail.style.getPropertyValue('--detail-rail-height') !== value) {
   rail.style.setProperty('--detail-rail-height', value);
  }
 };
 const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null;
 observer?.observe(rail);
 sync();
 return {
  sync,
  destroy() {
   observer?.disconnect();
  },
 };
}
