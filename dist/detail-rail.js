// Syncs --detail-rail-height on a sticky left rail (project detail facts or home two-column overview)
// so tall rails scroll with the page first, pins the rail at the grid bottom, and docks the footer to the bottom-left.
function setProp(el, name, value) {
 if (el?.style?.getPropertyValue?.(name) !== value) el?.style?.setProperty?.(name, value);
}

function clearPin(rail) {
 if (rail.dataset?.railPinned) delete rail.dataset.railPinned;
 rail.style?.removeProperty?.('--detail-rail-left');
 rail.style?.removeProperty?.('--detail-rail-width');
}

function clearRailFooter(rail) {
 const docEl = typeof document !== 'undefined' ? document.documentElement : null;
 if (docEl?.dataset?.railFooter) delete docEl.dataset.railFooter;
 docEl?.style?.removeProperty?.('--rail-footer-left');
 docEl?.style?.removeProperty?.('--rail-footer-width');
 rail?.style?.removeProperty?.('--detail-rail-footer-offset');
}

function syncRailFooter(rail, footer, left, width) {
 const docEl = typeof document !== 'undefined' ? document.documentElement : null;
 if (!docEl) return;
 docEl.dataset.railFooter = 'on';
 setProp(docEl, '--rail-footer-left', `${left}px`);
 setProp(docEl, '--rail-footer-width', `${width}px`);
 const rect = footer && !footer.hidden ? footer.getBoundingClientRect?.() : null;
 const offset = rect && rect.height > 0 && typeof innerHeight === 'number' ? Math.max(0, Math.ceil(innerHeight - rect.top)) : 0;
 setProp(rail, '--detail-rail-footer-offset', `${offset}px`);
}

function measureRail(rail, container, footer) {
 const wasPinned = rail.dataset?.railPinned === 'true';
 if (wasPinned) delete rail.dataset.railPinned;
 const height = Math.ceil(rail.getBoundingClientRect?.().height || 0);
 if (height > 0) {
  const value = `${height}px`;
  setProp(rail, '--detail-rail-height', value);
  setProp(container, '--detail-rail-height', value);
 }
 if (typeof getComputedStyle !== 'function' || !container) return null;
 const style = getComputedStyle(rail);
 if (style.position !== 'sticky') {
  clearRailFooter(rail);
  return null;
 }
 const railRect = rail.getBoundingClientRect();
 const containerRect = container.getBoundingClientRect();
 syncRailFooter(rail, footer, railRect.left, railRect.width);
 const pinTop = parseFloat(getComputedStyle(rail).top);
 if (!Number.isFinite(pinTop) || height <= 0) return null;
 return {
  height,
  pinTop,
  marginTop: parseFloat(style.marginTop) || 0,
  paddingBottom: parseFloat(getComputedStyle(container).paddingBottom) || 0,
  leftOffset: railRect.left - containerRect.left,
  width: railRect.width,
 };
}

function applyPin(rail, container, metrics) {
 if (!metrics || !container || !rail.dataset) {
  clearPin(rail);
  return;
 }
 const rect = container.getBoundingClientRect();
 const naturalTop = rect.top + metrics.marginTop;
 const stickyLimitBottom = rect.bottom - metrics.paddingBottom;
 if (naturalTop > metrics.pinTop || stickyLimitBottom > metrics.pinTop + metrics.height) {
  clearPin(rail);
  return;
 }
 setProp(rail, '--detail-rail-left', `${rect.left + metrics.leftOffset}px`);
 setProp(rail, '--detail-rail-width', `${metrics.width}px`);
 rail.dataset.railPinned = 'true';
}

export function mountDetailRail(root, selector = '.surface.detail > .detail-layout > .description') {
 const rail = root?.querySelector?.(selector);
 if (!rail) return null;
 const container = rail.closest?.('.homepage-layout, .surface.detail') || null;
 const footer = typeof document !== 'undefined' ? document.querySelector?.('.site-footer') : null;
 let metrics = null;
 const updatePin = () => applyPin(rail, container, metrics);
 const sync = () => {
  metrics = measureRail(rail, container, footer);
  updatePin();
 };
 const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null;
 observer?.observe(rail);
 if (footer) observer?.observe(footer);
 const hasWindow = typeof addEventListener === 'function' && typeof removeEventListener === 'function';
 if (hasWindow) {
  addEventListener('scroll', updatePin, { passive: true });
  addEventListener('resize', sync, { passive: true });
 }
 sync();
 return {
  sync,
  destroy() {
   observer?.disconnect();
   if (hasWindow) {
    removeEventListener('scroll', updatePin);
    removeEventListener('resize', sync);
   }
   clearPin(rail);
   clearRailFooter(rail);
  },
 };
}
