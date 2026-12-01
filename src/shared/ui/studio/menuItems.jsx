/**
 * Studio menu config -> antd Dropdown `menu` prop.
 *
 * Item config: { key, label, icon?, shortcut?, disabled?, danger?, checked?, onClick?, children? }
 *   { divider: true }                  a separator
 *   { group: 'Label', children: [...] } a labelled group (no submenu)
 * `checked` (true/false) shows a tick column for toggles. `children` makes a submenu.
 */
import { Icon } from '../../icons';

export const POP_CLASS = 'ws-studio-pop';

function convert(items, handlers) {
  return items.filter(Boolean).map((it, i) => {
    if (it.divider) return { type: 'divider', key: it.key || `d${i}` };
    if (it.group) {
      return { type: 'group', key: it.key || `g${i}`, label: it.group, children: convert(it.children || [], handlers) };
    }
    if (it.onClick) handlers.set(it.key, it.onClick);
    const toggled = typeof it.checked === 'boolean';
    const base = {
      key: it.key,
      disabled: !!it.disabled,
      danger: !!it.danger,
      label: <span className="ws-studio-menu__label">{it.label}</span>,
      icon: toggled
        ? <span className="ws-studio-menu__tick">{it.checked && <Icon name="check" size={15} />}</span>
        : it.icon ? <span className="ws-studio-menu__icon">{typeof it.icon === 'string' ? <Icon name={it.icon} size={16} /> : it.icon}</span> : undefined,
      extra: it.shortcut ? <kbd className="ws-studio-kbd">{it.shortcut}</kbd> : undefined,
    };
    if (it.children) {
      return { ...base, popupClassName: POP_CLASS, children: convert(it.children, handlers) };
    }
    return base;
  });
}

/** Returns props for antd <Dropdown menu={...}>. `onAfter` runs after any command (e.g. close the menu). */
export function toMenu(items, onAfter) {
  const handlers = new Map();
  const converted = convert(items, handlers);
  return {
    items: converted,
    onClick: ({ key, domEvent }) => {
      const fn = handlers.get(key);
      onAfter?.(key);
      fn?.(domEvent);
    },
  };
}
