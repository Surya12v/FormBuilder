/**
 * A side panel: header (title + optional actions + close), optional search box, scrolling body, optional footer.
 *
 *   <StudioPanel title="Fields" onClose={...} search={{ value, onChange, placeholder }} bodyRef={ref}>
 *     ...
 *   </StudioPanel>
 */
import { Input, Tooltip } from 'antd';
import { Icon } from '../../icons';

export default function StudioPanel({ title, actions, onClose, search, footer, bodyRef, children, className = '' }) {
  return (
    <section className={`ws-studio-panel ${className}`} aria-label={typeof title === 'string' ? title : undefined}>
      <header className="ws-studio-panel__head">
        <h2 className="ws-studio-panel__title">{title}</h2>
        {actions}
        {onClose && (
          <Tooltip title="Close panel" mouseEnterDelay={0.5}>
            <button type="button" className="ws-studio-iconbtn" onClick={onClose} aria-label={`Close ${typeof title === 'string' ? title : 'panel'}`}>
              <Icon name="close" size={16} />
            </button>
          </Tooltip>
        )}
      </header>
      {search && (
        <div className="ws-studio-panel__search">
          <Input
            allowClear
            data-native-undo
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            placeholder={search.placeholder || 'Search'}
            prefix={<Icon name="search" size={15} />}
            aria-label={search.placeholder || 'Search'}
          />
        </div>
      )}
      <div className="ws-studio-panel__body" ref={bodyRef}>{children}</div>
      {footer && <footer className="ws-studio-panel__foot">{footer}</footer>}
    </section>
  );
}
