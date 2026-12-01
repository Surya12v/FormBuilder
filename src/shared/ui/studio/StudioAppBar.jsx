/**
 * Studio app bar: [lead] [product icon] name / menu words ........ [status] [actions] [more]
 *
 * menus: [{ key, label, items: MenuItem[] }]   (see menuItems.jsx for MenuItem)
 * Once one menu is open, hovering another menu word switches to it (desktop menu-bar behaviour).
 * `compact` folds every menu into a single menu button.
 */
import { forwardRef, useState } from 'react';
import { Button, Dropdown, Input } from 'antd';
import { Icon } from '../../icons';
import { POP_CLASS, toMenu } from './menuItems';

const StudioAppBar = forwardRef(function StudioAppBar({
  lead,
  icon,
  name,
  onNameChange,
  namePlaceholder = 'Untitled',
  nameLabel = 'Name',
  nameMaxLength = 80,
  menus = [],
  compact = false,
  status,
  actions,
  more,
}, nameRef) {
  const [openMenu, setOpenMenu] = useState(null);
  const close = () => setOpenMenu(null);
  const value = String(name || '');

  const menuWords = compact ? (
    <Dropdown
      trigger={['click']}
      rootClassName={POP_CLASS}
      placement="bottomLeft"
      open={openMenu === '__all'}
      onOpenChange={(o) => setOpenMenu(o ? '__all' : null)}
      menu={toMenu(menus.map((m) => ({ key: `m-${m.key}`, label: m.label, children: m.items })), close)}
    >
      <button type="button" className="ws-studio-appbar__menuword is-icon" aria-label="Menu">
        <Icon name="menu" size={18} />
      </button>
    </Dropdown>
  ) : (
    <nav className="ws-studio-appbar__menus" aria-label="Menu bar">
      {menus.map((m) => (
        <Dropdown
          key={m.key}
          trigger={['click']}
          rootClassName={POP_CLASS}
          placement="bottomLeft"
          open={openMenu === m.key}
          onOpenChange={(o) => setOpenMenu((cur) => (o ? m.key : cur === m.key ? null : cur))}
          menu={toMenu(m.items, close)}
        >
          <button
            type="button"
            className={`ws-studio-appbar__menuword${openMenu === m.key ? ' is-open' : ''}`}
            onMouseEnter={() => { if (openMenu && openMenu !== m.key) setOpenMenu(m.key); }}
          >
            {m.label}
          </button>
        </Dropdown>
      ))}
    </nav>
  );

  return (
    <header className={`ws-studio-appbar${compact ? ' is-compact' : ''}`}>
      {lead}
      {icon && <span className="ws-studio-appbar__icon" aria-hidden>{icon}</span>}
      <div className="ws-studio-appbar__doc">
        {compact && menuWords}
        <div className="ws-studio-appbar__docmain">
          <Input
            ref={nameRef}
            className="ws-studio-appbar__name"
            value={value}
            onChange={(e) => onNameChange?.(e.target.value)}
            placeholder={namePlaceholder}
            aria-label={nameLabel}
            maxLength={nameMaxLength}
            readOnly={!onNameChange}
            style={{ width: `calc(${Math.min(Math.max(value.length, 10), 36)}ch + 20px)` }}
          />
          {!compact && menuWords}
        </div>
      </div>
      <div className="ws-studio-appbar__right">
        {status}
        {actions}
        {more && more.length > 0 && (
          <Dropdown trigger={['click']} rootClassName={POP_CLASS} placement="bottomRight" menu={toMenu(more)}>
            <Button type="text" className="ws-studio-appbar__more" icon={<Icon name="moreVertical" size={18} />} aria-label="More" title="More" />
          </Dropdown>
        )}
      </div>
    </header>
  );
});

export default StudioAppBar;
