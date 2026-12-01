/* Small building blocks shared by the inspector tabs and form settings. */
import { Switch, Tooltip } from 'antd';
import { Icon } from '../../shared/icons';

/** A labelled switch row. `value` may be undefined (property not set on the field). */
export const SwitchRow = ({ label, hint, checked, onChange, disabled }) => (
  <label className="ws-fb-toggle">
    <span className="ws-fb-toggle__text">
      <span className="ws-fb-toggle__label">{label}</span>
      {hint && <span className="ws-fb-toggle__hint">{hint}</span>}
    </span>
    <Switch size="small" checked={!!checked} onChange={onChange} disabled={disabled} />
  </label>
);

export const Toggles = ({ children }) => <div className="ws-fb-toggles">{children}</div>;

export const Subhead = ({ children }) => <div className="ws-fb-subhead">{children}</div>;

export const Note = ({ children, warning = false }) => (
  <div className={`ws-fb-note${warning ? ' is-warning' : ''}`}>
    <Icon name={warning ? 'warning' : 'info'} size={15} />
    <span>{children}</span>
  </div>
);

/** Square icon button with a tooltip (cards, section headers, inspector header). */
export const IconButton = ({ title, onClick, danger, disabled, children, stopPropagation = true, ...rest }) => (
  <Tooltip title={title} mouseEnterDelay={0.4}>
    <button
      type="button"
      className={`ws-fb-iconbtn${danger ? ' is-danger' : ''}`}
      aria-label={title}
      onClick={(e) => { if (stopPropagation) e.stopPropagation(); onClick?.(e); }}
      disabled={disabled}
      {...rest}
    >
      {children}
    </button>
  </Tooltip>
);
