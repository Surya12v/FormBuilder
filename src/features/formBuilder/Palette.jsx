/* Fields panel list: grouped field types. Click to add, or drag onto the form. Search lives in the panel header. */
import { useMemo } from 'react';
import { Tooltip } from 'antd';
import { useDrag } from 'react-dnd';
import { Icon } from '../../shared/icons';
import { DND, FIELD_TYPES, GROUPS } from './fieldTypes';

const TypeItem = ({ meta, onAdd }) => {
  const [, drag] = useDrag(() => ({ type: DND.NEW, item: { fieldType: meta.value } }), [meta.value]);
  return (
    <Tooltip title={meta.hint} placement="left" mouseEnterDelay={0.6}>
      <button ref={drag} type="button" className="ws-fb-type" onClick={() => onAdd(meta.value)}>
        <span className="ws-fb-icon"><Icon icon={meta.icon} size={16} /></span>
        <span>{meta.label}</span>
        <Icon name="add" size={14} className="ws-fb-type__add" />
      </button>
    </Tooltip>
  );
};

/** Field types matching a search, grouped like the palette. */
function matchTypes(query) {
  const q = String(query || '').trim().toLowerCase();
  const match = (t) => !q || `${t.label} ${t.hint} ${t.value}`.toLowerCase().includes(q);
  return GROUPS.map((g) => ({ ...g, items: FIELD_TYPES.filter((t) => t.group === g.id && match(t)) })).filter((g) => g.items.length);
}

export default function Palette({ onAdd, query = '' }) {
  const groups = useMemo(() => matchTypes(query), [query]);
  return (
    <div className="ws-fb-palette">
      <p className="ws-fb-palette__sub">Click a type to add it, or drag it onto the form.</p>
      <div className="ws-fb-palette__list">
        {groups.map((g) => (
          <div key={g.id} role="group" aria-label={g.label}>
            <div className="ws-fb-group-label">{g.label}</div>
            {g.items.map((t) => <TypeItem key={t.value} meta={t} onAdd={onAdd} />)}
          </div>
        ))}
        {!groups.length && <div className="ws-fb-palette__empty">No field type matches "{String(query).trim()}".</div>}
      </div>
    </div>
  );
}
