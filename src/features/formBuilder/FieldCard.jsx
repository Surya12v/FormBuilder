/* One field on the canvas: icon, label, required mark, key, flag badges; drag / duplicate / delete. */
import { forwardRef, memo, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useDrag, useDrop } from 'react-dnd';
import { Icon } from '../../shared/icons';
import { EASE_ENTER, EASE_EXIT, SPRING_SNAPPY } from '../../shared/theme/motion';
import { DND, typeMeta } from './fieldTypes';
import { IconButton } from './controls';

const MAX_BADGES = 2;

/** Short flags worth seeing at a glance, most important first. */
function badgesFor(field, problem) {
  const out = [];
  if (problem) out.push({ text: problem, tone: 'is-danger' });
  if (field.formView === false) out.push({ text: 'Hidden on form', tone: 'is-warning' });
  if (field.formViewOnlyOnUpdate) out.push({ text: 'Edit only' });
  if (field.fieldRelationshipVisibility && field.fieldRelationshipVisibility !== 'default') out.push({ text: 'Conditional', tone: 'is-primary' });
  if (field.rolesToVisible?.length) out.push({ text: 'Some roles' });
  if (field.disabled || field.disabledWithDefaultValue) out.push({ text: 'Read-only' });
  if (field.tableView) out.push({ text: 'In list' });
  if (field.unique) out.push({ text: 'Unique' });
  if (field.encrypt) out.push({ text: 'Encrypted' });
  return out;
}

/** Which edge the pointer is nearest: full-width cards split top/bottom, half-width left/right. */
function sideFor(node, monitor, full) {
  const rect = node.getBoundingClientRect();
  const p = monitor.getClientOffset();
  if (!p) return null;
  if (full) return p.y < rect.top + rect.height / 2 ? 'top' : 'bottom';
  return p.x < rect.left + rect.width / 2 ? 'left' : 'right';
}

const FieldCard = forwardRef(function FieldCard({ item, selected, problem, dropSide, isNew, showKeys = true, onSelect, onDuplicate, onDelete, onHoverSide, onDropAt }, outerRef) {
  const { uid, field } = item;
  const full = !!field.fullWidthField;
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const meta = typeMeta(field.type);

  const [{ isDragging }, drag] = useDrag(() => ({
    type: DND.FIELD,
    item: { uid },
    collect: (m) => ({ isDragging: m.isDragging() }),
  }), [uid]);

  const [, drop] = useDrop(() => ({
    accept: [DND.FIELD, DND.NEW],
    hover: (dragged, monitor) => {
      if (!ref.current || !monitor.isOver({ shallow: true })) return;
      if (dragged.uid === uid) { onHoverSide(null); return; }
      onHoverSide({ uid, side: sideFor(ref.current, monitor, full) });
    },
    drop: (dragged, monitor) => {
      if (dragged.uid === uid || !ref.current) return undefined;
      onDropAt(dragged, uid, sideFor(ref.current, monitor, full));
      return { handled: true };
    },
  }), [uid, full, onHoverSide, onDropAt]);

  drag(drop(ref));
  // AnimatePresence (popLayout) measures the card through the forwarded ref.
  const setRef = (node) => {
    ref.current = node;
    if (typeof outerRef === 'function') outerRef(node);
    else if (outerRef) outerRef.current = node;
  };

  const badges = badgesFor(field, problem);
  const shown = badges.slice(0, MAX_BADGES);
  const extra = badges.length - shown.length;

  const classes = [
    'ws-fb-field',
    full && 'is-full',
    selected && 'is-selected',
    isDragging && 'is-dragging',
    problem && 'is-error',
    dropSide && `drop-${dropSide}`,
  ].filter(Boolean).join(' ');

  return (
    <motion.div
      ref={setRef}
      data-uid={uid}
      layout={reduced ? false : 'position'}
      layoutId={reduced ? undefined : uid}
      className={classes}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${field.label || 'Untitled field'}, ${meta.label}`}
      onClick={() => onSelect(uid)}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(uid); } }}
      initial={isNew ? { opacity: 0, scale: reduced ? 1 : 0.97 } : false}
      animate={{ opacity: isDragging ? 0.55 : 1, scale: isDragging && !reduced ? 1.02 : 1 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.97, transition: { duration: 0.15, ease: EASE_EXIT } }}
      transition={{ opacity: { duration: 0.22, ease: EASE_ENTER }, scale: SPRING_SNAPPY, layout: SPRING_SNAPPY }}
    >
      <span className="ws-fb-field__handle" aria-hidden><Icon name="dragHandle" size={14} /></span>
      <span className="ws-fb-icon"><Icon icon={meta.icon} size={16} /></span>
      <span className="ws-fb-field__text">
        <span className="ws-fb-field__label">
          <span>{field.label || 'Untitled field'}</span>
          {field.required && <span className="ws-fb-field__req" aria-label="required">*</span>}
        </span>
        <span className="ws-fb-field__meta">
          {showKeys
            ? <span className="ws-fb-field__key">{field.key || 'no key'}</span>
            : <span className="ws-fb-field__type">{meta.label}</span>}
          {shown.map((b) => <span key={b.text} className={`ws-fb-badge ${b.tone || ''}`}>{b.text}</span>)}
          {extra > 0 && <span className="ws-fb-badge" title={badges.slice(MAX_BADGES).map((b) => b.text).join(', ')}>+{extra}</span>}
        </span>
      </span>
      <span className="ws-fb-field__tools">
        <IconButton title="Duplicate (Ctrl+D)" onClick={() => onDuplicate(uid)}><Icon name="duplicate" size={16} /></IconButton>
        <IconButton title="Delete (Del)" danger onClick={() => onDelete(uid)}><Icon name="delete" size={16} /></IconButton>
      </span>
    </motion.div>
  );
});

export default memo(FieldCard);
