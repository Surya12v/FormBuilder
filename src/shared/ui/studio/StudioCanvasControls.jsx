/**
 * Floating zoom cluster for the bottom-left corner of a StudioCanvas:
 *   zoom out · 100% (preset menu) · zoom in | fit to width · actual size
 * Reads and drives the same useZoom() state as the toolbar zoom control.
 */
import { Tooltip } from 'antd';
import { CenterFocusIcon } from '@hugeicons/core-free-icons';
import { Icon } from '../../icons';
import ZoomPercentMenu from './ZoomPercentMenu';

const tip = (label, shortcut) => (shortcut ? <span>{label} <kbd className="ws-studio-kbd is-dark">{shortcut}</kbd></span> : label);

function Btn({ label, shortcut, onClick, disabled, active, children }) {
  return (
    <Tooltip title={tip(label, shortcut)} mouseEnterDelay={0.45} placement="top">
      <button
        type="button"
        className={`ws-studio-tool is-icon is-tight${active ? ' is-active' : ''}`}
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={active === undefined ? undefined : active}
      >
        {children}
      </button>
    </Tooltip>
  );
}

export default function StudioCanvasControls({ zoom }) {
  return (
    <div className="ws-studio-canvas-controls" role="group" aria-label="Canvas zoom">
      <Btn label="Zoom out" shortcut="Ctrl+-" onClick={zoom.zoomOut} disabled={!zoom.canZoomOut}>
        <Icon name="minus" size={16} />
      </Btn>
      <ZoomPercentMenu zoom={zoom} className="ws-studio-canvas-controls__value" placement="top" />
      <Btn label="Zoom in" shortcut="Ctrl+=" onClick={zoom.zoomIn} disabled={!zoom.canZoomIn}>
        <Icon name="add" size={16} />
      </Btn>
      <span className="ws-studio-canvas-controls__divider" aria-hidden />
      <Btn label="Fit to width" shortcut="Shift+1" onClick={zoom.fit} active={zoom.mode === 'fit'}>
        <Icon name="fitToScreen" size={16} />
      </Btn>
      <Btn label="Actual size (100%)" shortcut="Ctrl+0" onClick={zoom.reset}>
        <Icon icon={CenterFocusIcon} size={16} />
      </Btn>
    </div>
  );
}
