/**
 * Overview map for the bottom-right corner of a StudioCanvas: the sheet (plus optional blocks,
 * e.g. form sections) and the visible area. Click to jump there, drag to move the view.
 *
 *   <StudioMinimap zoom={zoom} groupRef={ref} itemSelector="[data-section-id]" version={n} />
 *
 * `itemSelector` picks elements inside the sheet group drawn as blocks; they are re-measured
 * whenever `version` changes (StudioCanvas bumps it when the sheet resizes).
 */
import { useEffect, useRef, useState } from 'react';

const MW = 168;
const MH = 112;

/** World-space rectangles of the chosen elements, relative to the sheet group. */
function measure(group, selector, sheetWidth) {
  if (!group || !selector) return [];
  const g = group.getBoundingClientRect();
  const s = g.width / sheetWidth || 1;
  return [...group.querySelectorAll(selector)].map((el) => {
    const r = el.getBoundingClientRect();
    return { x: (r.left - g.left) / s, y: (r.top - g.top) / s, w: r.width / s, h: r.height / s };
  });
}

export default function StudioMinimap({ zoom, groupRef, itemSelector, version = 0, contentHeight = 0, label = 'Overview map' }) {
  const [, setTick] = useState(0);
  const [items, setItems] = useState([]);
  const frozen = useRef(null);
  const drag = useRef(null);
  const { subscribe, sheetWidth } = zoom;

  // Re-render (cheap SVG) at most once per frame while the camera moves.
  useEffect(() => {
    let raf = 0;
    const off = subscribe(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; setTick((t) => t + 1); });
    });
    return () => { off(); cancelAnimationFrame(raf); };
  }, [subscribe]);

  useEffect(() => {
    const id = requestAnimationFrame(() => setItems(measure(groupRef.current, itemSelector, sheetWidth)));
    return () => cancelAnimationFrame(id);
  }, [groupRef, itemSelector, sheetWidth, version]);

  const { width: W, height: H } = zoom.size;
  const cam = zoom.camera();
  const view = { x: -cam.x / cam.scale, y: -cam.y / cam.scale, w: W / cam.scale, h: H / cam.scale };
  const sheet = { x: 0, y: 0, w: sheetWidth, h: Math.max(contentHeight, 1) };

  const layout = () => {
    const x0 = Math.min(sheet.x, view.x);
    const y0 = Math.min(sheet.y, view.y);
    const x1 = Math.max(sheet.x + sheet.w, view.x + view.w);
    const y1 = Math.max(sheet.y + sheet.h, view.y + view.h);
    const pad = Math.max(x1 - x0, y1 - y0) * 0.06;
    const bw = x1 - x0 + pad * 2;
    const bh = y1 - y0 + pad * 2;
    const k = Math.min(MW / bw, MH / bh);
    return { k, ox: (MW - bw * k) / 2 - (x0 - pad) * k, oy: (MH - bh * k) / 2 - (y0 - pad) * k };
  };
  // While dragging, keep the mapping still so the view follows the pointer exactly.
  const m = frozen.current || layout();
  const rect = (r) => ({ x: m.ox + r.x * m.k, y: m.oy + r.y * m.k, width: Math.max(r.w * m.k, 1), height: Math.max(r.h * m.k, 1) });

  const local = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 || !W) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const mapping = layout();
    frozen.current = mapping;
    const p = local(e);
    const wx = (p.x - mapping.ox) / mapping.k;
    const wy = (p.y - mapping.oy) / mapping.k;
    const inside = wx >= view.x && wx <= view.x + view.w && wy >= view.y && wy <= view.y + view.h;
    if (!inside) zoom.centerOn(wx, wy, true);
    drag.current = { ...p, id: e.pointerId };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || !frozen.current) return;
    const p = local(e);
    const s = zoom.camera().scale;
    // Moving the map's view box right means looking further right: the world moves left.
    zoom.panBy(-((p.x - d.x) / frozen.current.k) * s, -((p.y - d.y) / frozen.current.k) * s);
    drag.current = { ...d, ...p };
  };

  const end = (e) => {
    if (!drag.current) return;
    e.currentTarget.releasePointerCapture?.(drag.current.id);
    drag.current = null;
    frozen.current = null;
    setTick((t) => t + 1);
  };

  if (!W || !H) return null;
  const v = rect(view);
  return (
    <div className="ws-studio-minimap" aria-label={label} role="img">
      <svg
        width={MW}
        height={MH}
        viewBox={`0 0 ${MW} ${MH}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <rect className="ws-studio-minimap__sheet" rx={2} {...rect(sheet)} />
        {items.map((it, i) => <rect key={i} className="ws-studio-minimap__block" rx={1.5} {...rect(it)} />)}
        <rect className="ws-studio-minimap__view" rx={3} {...v} />
      </svg>
    </div>
  );
}
