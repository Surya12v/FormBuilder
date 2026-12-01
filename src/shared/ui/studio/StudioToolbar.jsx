/**
 * Studio toolbar: one rounded pill bar of tools.
 *
 * items: array of
 *   { type: 'button', key, icon, label, tooltip?, shortcut?, onClick, disabled?, active?, iconOnly? }
 *   { type: 'menu',   key, icon, label, items: MenuItem[], disabled?, iconOnly?, tooltip? }   label + caret, opens a menu
 *   { type: 'divider' }
 *   { type: 'zoom',   zoom }                                  zoom from useZoom(): − 100% + fit (live %, same state as the canvas controls)
 *   { type: 'nav',    key, label, shortLabel?, onPrev, onNext, prevDisabled?, nextDisabled?, items?: MenuItem[] }
 *   { type: 'toggle', key, icon?, label, checked, onChange }  pill switch, pinned to the right
 * Labels hide below 1100px (icons stay, tooltips carry the name).
 */
import { Dropdown, Tooltip } from 'antd';
import { motion, useReducedMotion } from 'framer-motion';
import { Icon } from '../../icons';
import { SPRING_SNAPPY } from '../../theme/motion';
import { POP_CLASS, toMenu } from './menuItems';
import ZoomPercentMenu from './ZoomPercentMenu';

const tip = (label, shortcut) => (shortcut ? <span>{label} <kbd className="ws-studio-kbd is-dark">{shortcut}</kbd></span> : label);
const glyph = (icon) => (typeof icon === 'string' ? <Icon name={icon} size={18} /> : icon);

function ToolButton({ item }) {
  const { icon, label, tooltip, shortcut, onClick, disabled, active, iconOnly } = item;
  return (
    <Tooltip title={tip(tooltip || label, shortcut)} mouseEnterDelay={0.45}>
      <button
        type="button"
        className={`ws-studio-tool${active ? ' is-active' : ''}${iconOnly ? ' is-icon' : ''}`}
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={active || undefined}
      >
        {icon && glyph(icon)}
        {!iconOnly && <span className="ws-studio-tool__label">{label}</span>}
      </button>
    </Tooltip>
  );
}

function ToolMenu({ item }) {
  const { icon, label, items, disabled, iconOnly, tooltip } = item;
  const button = (
    <button type="button" className={`ws-studio-tool${iconOnly ? ' is-icon' : ''}`} disabled={disabled} aria-label={label} aria-haspopup="menu">
      {icon && glyph(icon)}
      {!iconOnly && <span className="ws-studio-tool__label">{label}</span>}
      <Icon name="chevronDown" size={14} className="ws-studio-tool__caret" />
    </button>
  );
  if (disabled) return <Tooltip title={tooltip || label} mouseEnterDelay={0.45}><span className="ws-studio-tool-wrap">{button}</span></Tooltip>;
  return (
    <Dropdown trigger={['click']} rootClassName={POP_CLASS} placement="bottomLeft" menu={toMenu(items)}>
      {button}
    </Dropdown>
  );
}

function ZoomControl({ zoom }) {
  return (
    <div className="ws-studio-zoom" role="group" aria-label="Zoom">
      <Tooltip title={tip('Zoom out', 'Ctrl+-')} mouseEnterDelay={0.45}>
        <button type="button" className="ws-studio-tool is-icon is-tight" onClick={zoom.zoomOut} disabled={!zoom.canZoomOut} aria-label="Zoom out">
          <Icon name="minus" size={16} />
        </button>
      </Tooltip>
      <ZoomPercentMenu zoom={zoom} />
      <Tooltip title={tip('Zoom in', 'Ctrl+=')} mouseEnterDelay={0.45}>
        <button type="button" className="ws-studio-tool is-icon is-tight" onClick={zoom.zoomIn} disabled={!zoom.canZoomIn} aria-label="Zoom in">
          <Icon name="add" size={16} />
        </button>
      </Tooltip>
      <Tooltip title={tip('Fit to width', 'Shift+1')} mouseEnterDelay={0.45}>
        <button type="button" className={`ws-studio-tool is-icon is-tight${zoom.mode === 'fit' ? ' is-active' : ''}`} onClick={zoom.fit} aria-label="Fit to width" aria-pressed={zoom.mode === 'fit'}>
          <Icon name="fitToScreen" size={16} />
        </button>
      </Tooltip>
    </div>
  );
}

function NavControl({ item }) {
  const { label, shortLabel, onPrev, onNext, prevDisabled, nextDisabled, items } = item;
  const text = (
    <>
      <span className="ws-studio-nav__long">{label}</span>
      <span className="ws-studio-nav__short">{shortLabel || label}</span>
    </>
  );
  return (
    <div className="ws-studio-nav" role="group" aria-label={label}>
      <Tooltip title="Previous" mouseEnterDelay={0.45}>
        <button type="button" className="ws-studio-tool is-icon is-tight" onClick={onPrev} disabled={prevDisabled} aria-label="Previous">
          <Icon name="chevronLeft" size={16} />
        </button>
      </Tooltip>
      {items?.length ? (
        <Dropdown trigger={['click']} rootClassName={POP_CLASS} placement="bottom" menu={toMenu(items)}>
          <button type="button" className="ws-studio-nav__label">{text}</button>
        </Dropdown>
      ) : <span className="ws-studio-nav__label">{text}</span>}
      <Tooltip title="Next" mouseEnterDelay={0.45}>
        <button type="button" className="ws-studio-tool is-icon is-tight" onClick={onNext} disabled={nextDisabled} aria-label="Next">
          <Icon name="chevronRight" size={16} />
        </button>
      </Tooltip>
    </div>
  );
}

function TogglePill({ item }) {
  const reduced = useReducedMotion();
  const { icon, label, checked, onChange } = item;
  return (
    <button type="button" role="switch" aria-checked={!!checked} className={`ws-studio-toggle${checked ? ' is-on' : ''}`} onClick={() => onChange(!checked)}>
      {icon && glyph(icon)}
      <span className="ws-studio-tool__label is-keep">{label}</span>
      <span className="ws-studio-toggle__track" aria-hidden>
        <motion.span
          className="ws-studio-toggle__knob"
          initial={false}
          animate={{ x: checked ? 12 : 0 }}
          transition={reduced ? { duration: 0 } : SPRING_SNAPPY}
        />
      </span>
    </button>
  );
}

export default function StudioToolbar({ items = [], label = 'Tools' }) {
  const left = items.filter((it) => it && it.type !== 'toggle');
  const right = items.filter((it) => it && it.type === 'toggle');
  return (
    <div className="ws-studio-toolbar" role="toolbar" aria-label={label}>
      <div className="ws-studio-toolbar__tools">
        {left.map((it, i) => {
          switch (it.type) {
            case 'divider': return <span key={`d${i}`} className="ws-studio-toolbar__divider" aria-hidden />;
            case 'menu': return <ToolMenu key={it.key} item={it} />;
            case 'zoom': return <ZoomControl key="zoom" zoom={it.zoom} />;
            case 'nav': return <NavControl key={it.key} item={it} />;
            default: return <ToolButton key={it.key} item={it} />;
          }
        })}
      </div>
      {right.length > 0 && (
        <div className="ws-studio-toolbar__right">
          {right.map((it) => <TogglePill key={it.key} item={it} />)}
        </div>
      )}
    </div>
  );
}
