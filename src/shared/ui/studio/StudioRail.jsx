/**
 * Far-right vertical rail of tall tab buttons (icon above label) with a collapse chevron at the bottom.
 *
 *   tabs: [{ key, icon, label, active, onClick, shortcut? }]
 *   collapsed: true when every panel is closed (chevron points left = "open panels")
 *   onCollapseToggle()
 */
import { Tooltip } from 'antd';
import { Icon } from '../../icons';

export default function StudioRail({ tabs = [], collapsed, onCollapseToggle, label = 'Panels' }) {
  return (
    <nav className="ws-studio-rail" aria-label={label}>
      <div className="ws-studio-rail__tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`ws-studio-rail__tab${t.active ? ' is-active' : ''}`}
            aria-pressed={!!t.active}
            onClick={t.onClick}
            title={t.shortcut ? `${t.label} (${t.shortcut})` : t.label}
          >
            {typeof t.icon === 'string' ? <Icon name={t.icon} size={20} /> : t.icon}
            <span className="ws-studio-rail__label">{t.label}</span>
          </button>
        ))}
      </div>
      {onCollapseToggle && (
        <Tooltip title={collapsed ? 'Show panels' : 'Hide panels'} placement="left" mouseEnterDelay={0.4}>
          <button type="button" className="ws-studio-rail__collapse" onClick={onCollapseToggle} aria-label={collapsed ? 'Show panels' : 'Hide panels'}>
            <Icon name={collapsed ? 'chevronLeft' : 'chevronRight'} size={18} />
          </button>
        </Tooltip>
      )}
    </nav>
  );
}
