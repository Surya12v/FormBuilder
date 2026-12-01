/** Live zoom percent: follows the camera every frame without re-rendering the whole builder. */
import { useState } from 'react';
import { useMotionValueEvent } from 'framer-motion';

export const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

export default function useZoomPercent(zoom) {
  const [pct, setPct] = useState(() => Math.round(zoom.scale.get() * 100));
  useMotionValueEvent(zoom.scale, 'change', (v) => setPct(Math.round(v * 100)));
  return pct;
}
