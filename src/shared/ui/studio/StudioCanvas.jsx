/**
 * Studio canvas: an infinite dotted plane holding one white "sheet", with pan, zoom, floating
 * zoom controls and a minimap. Shared by every studio builder (see README "Canvas").
 *
 *   const zoom = useZoom({ sheetWidth: 640 });
 *   <StudioCanvas zoom={zoom} onBackgroundClick={deselect} sheetProps={{ onClick }} footer={<small>Last saved…</small>}>
 *     ...sheet content...
 *   </StudioCanvas>
 *
 * Gestures (all direct: the view follows the pointer, no easing):
 * - Drag empty canvas, hold Space and drag anywhere, or middle-button drag: pan.
 * - Wheel / trackpad scroll: pan like a page, stopping at the sheet's edges (Shift+wheel: sideways).
 * - Ctrl/⌘ + wheel and trackpad pinch: zoom around the pointer. Two-finger touch: pinch + pan.
 * - Dragging a field (HTML5 drag and drop) near the top/bottom edge pans the view.
 * Dragging inside the sheet is left to the page (field drag and drop, text selection);
 * only empty canvas starts a pan.
 *
 * Props: `minimap` / `controls` (default true), `minimapSelector` (blocks drawn on the map),
 * `scrollRef` receives the viewport element (for querySelector; it does not scroll, use
 * `zoom.reveal(el)` / `zoom.subscribe(cb)` instead of scrollIntoView / scroll events).
 * Keyboard focus that lands off-screen is revealed automatically.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE_ENTER } from '../../theme/motion';
import StudioCanvasControls from './StudioCanvasControls';
import StudioMinimap from './StudioMinimap';

const GRID = 18; // dot spacing at 100%, same as the automation canvas
const EDGE = 56; // drag-and-drop auto-pan zone
const isTyping = (el) => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
const INTERACTIVE = 'button, a, input, textarea, select, [role="button"], [contenteditable="true"], .ant-select, [draggable="true"]';

/** Can `el` (or an ancestor up to `stop`) scroll natively in the wheel's direction? */
function canScroll(el, stop, dx, dy) {
  for (let n = el; n && n !== stop; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (dy && /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight) {
      if ((dy < 0 && n.scrollTop > 0) || (dy > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1)) return true;
    }
    if (dx && /(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth) {
      if ((dx < 0 && n.scrollLeft > 0) || (dx > 0 && n.scrollLeft + n.clientWidth < n.scrollWidth - 1)) return true;
    }
  }
  return false;
}

export default function StudioCanvas({
  zoom, onBackgroundClick, sheetProps = {}, footer, scrollRef, children, label = 'Canvas',
  minimap = true, controls = true, minimapSelector,
}) {
  const reduced = useReducedMotion();
  const viewport = useRef(null);
  const group = useRef(null);
  const [contentHeight, setContentHeight] = useState(0);
  const [version, setVersion] = useState(0);
  const [space, setSpace] = useState(false);
  const [panning, setPanning] = useState(false);
  const pan = useRef(null);
  const touches = useRef(new Map());
  const pinch = useRef(null);
  const suppressClick = useRef(false);
  const { viewportRef, setContentHeight: reportHeight, subscribe, camera, panBy, scrollBy, zoomAt, reveal } = zoom;

  const setViewport = useCallback((node) => {
    viewport.current = node;
    viewportRef(node);
    if (typeof scrollRef === 'function') scrollRef(node);
    else if (scrollRef) scrollRef.current = node;
  }, [viewportRef, scrollRef]);

  // Natural (unscaled) height of sheet + footer; offsetHeight ignores transforms.
  useLayoutEffect(() => {
    const node = group.current;
    if (!node) return undefined;
    const update = () => {
      setContentHeight(node.offsetHeight);
      reportHeight(node.offsetHeight);
      setVersion((v) => v + 1);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, [reportHeight]);

  // Dotted grid follows the camera (paint-only background properties, written directly).
  useEffect(() => {
    const node = viewport.current;
    if (!node) return undefined;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const c = camera();
      let gap = GRID * c.scale;
      while (gap < 9) gap *= 2; // keep dots readable when zoomed far out
      node.style.backgroundSize = `${gap}px ${gap}px`;
      node.style.backgroundPosition = `${c.x}px ${c.y}px`;
    };
    paint();
    const off = subscribe(() => { if (!raf) raf = requestAnimationFrame(paint); });
    return () => { off(); cancelAnimationFrame(raf); };
  }, [subscribe, camera]);

  // Wheel: pan, or zoom around the pointer with Ctrl/⌘ (trackpad pinch arrives as ctrl+wheel).
  useEffect(() => {
    const node = viewport.current;
    if (!node) return undefined;
    const onWheel = (e) => {
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? node.clientHeight : 1;
      let dx = e.deltaX * unit;
      let dy = e.deltaY * unit;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const r = node.getBoundingClientRect();
        const factor = Math.exp(-dy * 0.0025);
        zoomAt(camera().scale * factor, e.clientX - r.left, e.clientY - r.top);
        return;
      }
      if (e.shiftKey && !dx) { dx = dy; dy = 0; }
      if (canScroll(e.target, node, dx, dy)) return;
      e.preventDefault();
      scrollBy(-dx, -dy);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [camera, scrollBy, zoomAt]);

  // Field drag and drop: pan when the pointer hovers near the top/bottom edge.
  useEffect(() => {
    const node = viewport.current;
    if (!node) return undefined;
    let raf = 0;
    let last = 0;
    let pointY = null;
    const step = () => {
      raf = 0;
      if (pointY === null || performance.now() - last > 200) { pointY = null; return; }
      const r = node.getBoundingClientRect();
      const top = pointY - r.top;
      const bottom = r.bottom - pointY;
      let v = 0;
      if (top < EDGE) v = ((EDGE - top) / EDGE) * 14;
      else if (bottom < EDGE) v = -((EDGE - bottom) / EDGE) * 14;
      if (v) panBy(0, v);
      raf = requestAnimationFrame(step);
    };
    const onOver = (e) => {
      pointY = e.clientY;
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(step);
    };
    const onEnd = () => { pointY = null; };
    node.addEventListener('dragover', onOver);
    window.addEventListener('drop', onEnd, true);
    window.addEventListener('dragend', onEnd, true);
    return () => {
      node.removeEventListener('dragover', onOver);
      window.removeEventListener('drop', onEnd, true);
      window.removeEventListener('dragend', onEnd, true);
      cancelAnimationFrame(raf);
    };
  }, [panBy]);

  // Space held = pan mode.
  useEffect(() => {
    const down = (e) => { if (e.code === 'Space' && !e.repeat && !isTyping(e.target) && !e.target.closest?.('button, [role="button"], .ant-select, .ant-modal, .ant-drawer')) { e.preventDefault(); setSpace(true); } };
    const up = (e) => { if (e.code === 'Space') setSpace(false); };
    const blur = () => setSpace(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []);

  const startPinch = () => {
    const [a, b] = [...touches.current.values()];
    pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };

  const onPointerDown = (e) => {
    const v = viewport.current;
    if (!v) return;
    if (e.pointerType === 'touch') {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.current.size === 2) { pan.current = null; startPinch(); return; }
      if (touches.current.size === 1 && !e.target.closest(INTERACTIVE)) {
        pan.current = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, moved: false };
      }
      return;
    }
    const onSheet = !!e.target.closest('.ws-studio-sheet-group');
    const forced = space || e.button === 1;
    if (!(forced || (e.button === 0 && !onSheet))) return;
    if (forced) e.preventDefault();
    pan.current = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, moved: forced };
    if (forced) { v.setPointerCapture?.(e.pointerId); setPanning(true); }
  };

  const onPointerMove = (e) => {
    const v = viewport.current;
    if (!v) return;
    if (e.pointerType === 'touch' && touches.current.has(e.pointerId)) {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.current.size === 2 && pinch.current) {
        const [a, b] = [...touches.current.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const r = v.getBoundingClientRect();
        panBy(mx - pinch.current.mx, my - pinch.current.my);
        zoomAt(camera().scale * (d / pinch.current.d), mx - r.left, my - r.top);
        pinch.current = { d, mx, my };
        return;
      }
    }
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4) return;
      p.moved = true;
      v.setPointerCapture?.(e.pointerId);
      setPanning(true);
    }
    panBy(e.clientX - p.lx, e.clientY - p.ly);
    p.lx = e.clientX;
    p.ly = e.clientY;
  };

  const endPointer = (e) => {
    touches.current.delete(e.pointerId);
    if (touches.current.size < 2) pinch.current = null;
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    if (p.moved) {
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 0);
    }
    viewport.current?.releasePointerCapture?.(p.id);
    pan.current = null;
    setPanning(false);
  };

  // Focus can still scroll an overflow:hidden box (e.g. tabbing to a field off-screen):
  // turn that scroll into a camera pan so the transform stays the single source of truth.
  const onScroll = (e) => {
    const v = e.currentTarget;
    if (!v.scrollTop && !v.scrollLeft) return;
    const dx = v.scrollLeft;
    const dy = v.scrollTop;
    v.scrollTop = 0;
    v.scrollLeft = 0;
    panBy(-dx, -dy);
  };

  const hud = reduced
    ? { initial: false }
    : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.26, ease: EASE_ENTER, delay: 0.08 } };
  const showMap = minimap && zoom.size.width >= 440 && zoom.size.height >= 300;

  return (
    <div className="ws-studio-canvas">
      <div
        ref={setViewport}
        className={`ws-studio-canvas__viewport${space ? ' is-pan-ready' : ''}${panning ? ' is-panning' : ''}`}
        aria-label={label}
        role="region"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onScroll={onScroll}
        onFocus={(e) => {
          // Keyboard focus moving to something off-screen (Tab): bring it into view.
          if (e.target.closest('.ws-studio-sheet-group') && e.target.matches?.(':focus-visible')) reveal(e.target);
        }}
        onClick={(e) => {
          if (suppressClick.current || space) return;
          if (!e.target.closest('.ws-studio-sheet-group')) onBackgroundClick?.(e);
        }}
      >
        <motion.div
          className="ws-studio-canvas__world"
          style={{ x: zoom.x, y: zoom.y, scale: zoom.scale, originX: 0, originY: 0 }}
        >
          <div ref={group} className="ws-studio-sheet-group" style={{ width: zoom.sheetWidth }}>
            <div {...sheetProps} className={`ws-studio-sheet ${sheetProps.className || ''}`}>
              {children}
            </div>
            {footer && <div className="ws-studio-sheet__footer">{footer}</div>}
          </div>
        </motion.div>
      </div>
      {controls && (
        <motion.div className="ws-studio-canvas__hud is-left" {...hud}>
          <StudioCanvasControls zoom={zoom} />
        </motion.div>
      )}
      {showMap && (
        <motion.div className="ws-studio-canvas__hud is-right" {...hud}>
          <StudioMinimap zoom={zoom} groupRef={group} itemSelector={minimapSelector} version={version} contentHeight={contentHeight} />
        </motion.div>
      )}
    </div>
  );
}
