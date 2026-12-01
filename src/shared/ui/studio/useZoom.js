/**
 * Camera (pan + zoom) state for a StudioCanvas.
 *
 *   const zoom = useZoom({ sheetWidth: 640 });
 *   <StudioCanvas zoom={zoom} ...>
 *
 * The canvas is an infinite, dotted plane. The sheet sits at world (0, 0) and is `sheetWidth`
 * wide; the camera is three framer-motion values (`x`, `y`, `scale`) that StudioCanvas applies
 * as one transform: screen = world * scale + (x, y).
 *
 * - Direct manipulation (drag, wheel, pinch) sets the motion values straight away: no easing lag.
 * - Programmatic moves (zoom buttons, fit, reveal, minimap click) spring with SPRING_SNAPPY;
 *   with prefers-reduced-motion they jump.
 * - `value` / `percent` are the settled zoom for menus and disabled states. They update when a
 *   gesture ends, so a wheel zoom does not re-render the whole builder every frame. Live readouts
 *   subscribe to `scale` instead (see useZoomPercent.js).
 * - `mode` is 'fit' (scale follows the canvas width, never above `fitMax`) or 'manual'.
 * - The first view is `home`: 100% (or fit in 'fit' mode), sheet centred, its top `inset` px down.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, useMotionValue, useReducedMotion } from 'framer-motion';
import { SPRING_SNAPPY } from '../../theme/motion';

export const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 2];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round2 = (v) => Math.round(v * 100) / 100;
/** Pixels of the sheet that always stay on screen, so it can't be panned out of sight. */
const KEEP = 96;
const SETTLE_MS = 140;

export default function useZoom({
  sheetWidth = 640,
  gutter = 64,
  steps = ZOOM_STEPS,
  fitMax = 1,
  initialMode = 'manual',
  inset = 32,
} = {}) {
  const reduced = useReducedMotion();
  const min = steps[0];
  const max = steps[steps.length - 1];
  const x = useMotionValue(0);
  const y = useMotionValue(inset);
  const scale = useMotionValue(1);
  const [value, setValue] = useState(1);
  const [mode, setModeState] = useState(initialMode);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [node, setNode] = useState(null);

  // Mutable camera bookkeeping, read by the stable callbacks below.
  const st = useRef({ width: 0, height: 0, content: 0, ready: false, anims: [], target: { x: 0, y: inset, scale: 1 }, mode: initialMode, reduced: false });
  useEffect(() => { st.current.reduced = !!reduced; }, [reduced]);

  const setMode = useCallback((m) => { st.current.mode = m; setModeState(m); }, []);

  /** Keep KEEP px of the sheet inside the viewport. */
  const bound = useCallback((v) => {
    const { width: W, height: H, content } = st.current;
    if (!W || !H) return v;
    const w = sheetWidth * v.scale;
    const h = Math.max(content, 1) * v.scale;
    const kx = Math.min(KEEP, w / 2);
    const ky = Math.min(KEEP, h / 2);
    return { scale: v.scale, x: clamp(v.x, kx - w, W - kx), y: clamp(v.y, ky - h, H - ky) };
  }, [sheetWidth]);

  const stop = useCallback(() => {
    st.current.anims.forEach((a) => a.stop());
    st.current.anims = [];
  }, []);

  /** Move the camera; `animated` springs (snappy), otherwise it follows instantly. */
  const apply = useCallback((next, animated = false) => {
    const s = st.current;
    const base = animated ? s.target : { x: x.get(), y: y.get(), scale: scale.get() };
    const v = bound({ x: next.x ?? base.x, y: next.y ?? base.y, scale: next.scale ?? base.scale });
    stop();
    s.target = v;
    if (animated && !s.reduced) {
      s.anims = [animate(x, v.x, SPRING_SNAPPY), animate(y, v.y, SPRING_SNAPPY), animate(scale, v.scale, SPRING_SNAPPY)];
      setValue(round2(v.scale));
    } else {
      x.set(v.x); y.set(v.y); scale.set(v.scale);
    }
    return v;
  }, [x, y, scale, bound, stop]);

  /** Current camera, or the target of a running animation when `target` is true. */
  const camera = useCallback((target = false) => (target ? st.current.target : { x: x.get(), y: y.get(), scale: scale.get() }), [x, y, scale]);

  // Settled zoom value: follows `scale` once it stops changing.
  useEffect(() => {
    let t = 0;
    const off = scale.on('change', () => {
      clearTimeout(t);
      t = setTimeout(() => setValue(round2(scale.get())), SETTLE_MS);
    });
    return () => { off(); clearTimeout(t); };
  }, [scale]);

  /** Zoom to `next` keeping the screen point (px, py) (viewport-relative) still. */
  const zoomAt = useCallback((next, px, py, animated = false) => {
    const c = camera(animated);
    const s = animated ? round2(clamp(next, min, max)) : clamp(next, min, max);
    const wx = (px - c.x) / c.scale;
    const wy = (py - c.y) / c.scale;
    setMode('manual');
    return apply({ scale: s, x: px - wx * s, y: py - wy * s }, animated);
  }, [camera, min, max, apply, setMode]);

  const setZoom = useCallback((v) => { zoomAt(v, st.current.width / 2, st.current.height / 2, true); }, [zoomAt]);
  const zoomIn = useCallback(() => {
    const cur = st.current.target.scale;
    const next = steps.find((s) => s > cur + 0.001);
    if (next) setZoom(next);
  }, [steps, setZoom]);
  const zoomOut = useCallback(() => {
    const cur = st.current.target.scale;
    const next = [...steps].reverse().find((s) => s < cur - 0.001);
    if (next) setZoom(next);
  }, [steps, setZoom]);

  /** Sheet centred when it fits; otherwise its left edge sits `inset` px in (like a page). */
  const homeX = useCallback((f) => {
    const W = st.current.width;
    const w = sheetWidth * f;
    return w + inset * 2 <= W ? (W - w) / 2 : inset;
  }, [sheetWidth, inset]);

  const fitScale = useCallback(() => round2(clamp((st.current.width - gutter) / sheetWidth, min, fitMax)), [gutter, sheetWidth, min, fitMax]);

  /** 100%, sheet centred horizontally, keeping the part of the form you were looking at. */
  const reset = useCallback(() => {
    const c = st.current.target;
    const { height: H } = st.current;
    const wy = (H / 2 - c.y) / c.scale;
    setMode('manual');
    apply({ scale: 1, x: homeX(1), y: H / 2 - wy }, true);
  }, [apply, homeX, setMode]);

  /** Fit the sheet to the canvas width (and keep following it on resize). */
  const fit = useCallback(() => {
    const c = st.current.target;
    const H = st.current.height;
    const f = fitScale();
    const wy = (H / 2 - c.y) / c.scale;
    setMode('fit');
    apply({ scale: f, x: homeX(f), y: H / 2 - wy * f }, true);
  }, [apply, fitScale, homeX, setMode]);

  /** Opening view: sheet centred, top edge `inset` px down, at 100% (or fit in fit mode). */
  const home = useCallback((animated = true) => {
    const f = st.current.mode === 'fit' ? fitScale() : 1;
    apply({ scale: f, x: homeX(f), y: inset }, animated);
  }, [apply, fitScale, homeX, inset]);

  const panBy = useCallback((dx, dy, animated = false) => {
    const c = camera(animated);
    apply({ x: c.x + dx, y: c.y + dy }, animated);
  }, [camera, apply]);

  /**
   * Wheel / trackpad scrolling: pans like a page, stopping when the sheet's edge reaches
   * `inset` px from the viewport edge (drag-panning stays free).
   */
  const scrollBy = useCallback((dx, dy) => {
    const c = camera();
    const { width: W, height: H, content } = st.current;
    const stopAt = (d, start, len, view) => {
      const end = start + len;
      if (d > 0) return Math.max(0, Math.min(d, inset - start));
      if (d < 0) return Math.min(0, Math.max(d, view - inset - end));
      return 0;
    };
    const mx = stopAt(dx, c.x, sheetWidth * c.scale, W);
    const my = stopAt(dy, c.y, Math.max(content, 1) * c.scale, H);
    if (mx || my) apply({ x: c.x + mx, y: c.y + my });
    else stop();
  }, [camera, apply, stop, sheetWidth, inset]);

  /** Centre the viewport on a world point (minimap). */
  const centerOn = useCallback((wx, wy, animated = false) => {
    const c = camera(animated);
    const { width: W, height: H } = st.current;
    apply({ x: W / 2 - wx * c.scale, y: H / 2 - wy * c.scale }, animated);
  }, [camera, apply]);

  /**
   * Bring an element inside the canvas into view, like scrollIntoView.
   * block: 'nearest' (only if it's out of view) or 'start' (align its top `offset` px down).
   */
  const reveal = useCallback((el, { block = 'nearest', offset = 24 } = {}) => {
    if (!el || !node) return;
    const vr = node.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const top = r.top - vr.top;
    const bottom = r.bottom - vr.top;
    const left = r.left - vr.left;
    const right = r.right - vr.left;
    let dy = 0;
    let dx = 0;
    if (block === 'start') dy = top - offset;
    else if (top < offset) dy = top - offset;
    else if (bottom > vr.height - offset) dy = Math.min(bottom - (vr.height - offset), top - offset);
    // Sideways only when the element can fit (a full-width section on a narrow canvas stays put).
    if (r.width <= vr.width - offset * 2) {
      if (left < offset) dx = left - offset;
      else if (right > vr.width - offset) dx = right - (vr.width - offset);
    }
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    stop();
    st.current.target = { x: x.get(), y: y.get(), scale: scale.get() };
    panBy(-dx, -dy, true);
  }, [node, x, y, scale, stop, panBy]);

  /** Subscribe to every camera change (pan or zoom). Returns an unsubscribe function. */
  const subscribe = useCallback((cb) => {
    const offs = [x, y, scale].map((m) => m.on('change', cb));
    return () => offs.forEach((off) => off());
  }, [x, y, scale]);

  /** StudioCanvas reports the sheet group's unscaled height (for bounds and the minimap). */
  const setContentHeight = useCallback((h) => { st.current.content = h; }, []);

  // Track the viewport size: first size → home view; later, fit mode refits and manual mode
  // keeps the sheet where it was relative to the centre (panels opening/closing).
  useEffect(() => {
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const W = Math.round(entry.contentRect.width);
      const H = Math.round(entry.contentRect.height);
      const s = st.current;
      const prevW = s.width;
      s.width = W;
      s.height = H;
      setSize({ width: W, height: H });
      if (!W || !H) return;
      if (!s.ready) { s.ready = true; home(false); return; }
      if (W === prevW) return;
      if (s.mode === 'fit') {
        const f = fitScale();
        const c = s.target;
        apply({ scale: f, x: homeX(f), y: c.y }, false);
      } else {
        apply({ x: x.get() + (W - prevW) / 2 }, false);
      }
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [node, home, fitScale, homeX, apply, x]);

  useEffect(() => stop, [stop]);

  return useMemo(() => ({
    value,
    mode,
    percent: Math.round(value * 100),
    sheetWidth,
    steps,
    min,
    max,
    inset,
    size,
    canZoomIn: value < max - 0.001,
    canZoomOut: value > min + 0.001,
    setZoom,
    zoomIn,
    zoomOut,
    zoomAt,
    reset,
    fit,
    home,
    panBy,
    scrollBy,
    centerOn,
    reveal,
    subscribe,
    camera,
    /** framer-motion values; StudioCanvas binds them to the world transform. */
    x,
    y,
    scale,
    setContentHeight,
    /** Callback ref for the viewport element (StudioCanvas sets it). */
    viewportRef: setNode,
  }), [value, mode, sheetWidth, steps, min, max, inset, size, setZoom, zoomIn, zoomOut, zoomAt, reset, fit, home, panBy, scrollBy, centerOn, reveal, subscribe, camera, x, y, scale, setContentHeight]);
}
