/**
 * Zoom pieces shared by the toolbar zoom control and the floating canvas controls,
 * so both always show the same number from the same useZoom() state.
 */
import { Dropdown } from 'antd';
import { POP_CLASS, toMenu } from './menuItems';
import useZoomPercent, { ZOOM_PRESETS } from './useZoomPercent';

/** "100%" button that opens the preset menu (presets, fit to width). */
export default function ZoomPercentMenu({ zoom, className = 'ws-studio-zoom__value', placement = 'bottom' }) {
  const pct = useZoomPercent(zoom);
  const items = [
    ...ZOOM_PRESETS.map((v) => ({
      key: `z${v}`,
      label: `${Math.round(v * 100)}%`,
      checked: zoom.mode === 'manual' && Math.abs(zoom.value - v) < 0.001,
      onClick: () => zoom.setZoom(v),
    })),
    { divider: true },
    { key: 'fit', label: 'Fit to width', checked: zoom.mode === 'fit', onClick: zoom.fit },
  ];
  return (
    <Dropdown trigger={['click']} rootClassName={POP_CLASS} placement={placement} menu={toMenu(items)}>
      <button type="button" className={className} aria-label={`Zoom ${pct}%. Choose a zoom level`}>
        {pct}%
      </button>
    </Dropdown>
  );
}
