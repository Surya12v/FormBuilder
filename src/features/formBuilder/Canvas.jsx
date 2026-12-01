/* Centre canvas: section cards with a 2-column field grid; drag to add / move fields. */
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { useDragLayer, useDrop } from 'react-dnd';
import { Button, Input, Popconfirm } from 'antd';
import { Icon } from '../../shared/icons';
import { EASE_ENTER, SPRING_SNAPPY } from '../../shared/theme/motion';
import { DND, typeMeta } from './fieldTypes';
import FieldCard from './FieldCard';
import { IconButton } from './controls';

const QUICK_TYPES = ['textbox', 'number', 'date', 'dropdown', 'reference', 'fileupload'];

/** Inline-editable section title. */
function SectionTitle({ name, editing, onStartEdit, onCommit }) {
  const [draft, setDraft] = useState(name);
  useEffect(() => { if (editing) setDraft(name); }, [editing, name]);
  if (editing) {
    const commit = () => onCommit(draft.trim() || name);
    return (
      <Input
        size="small"
        autoFocus
        className="ws-fb-section__input"
        value={draft}
        maxLength={60}
        onChange={(e) => setDraft(e.target.value.replace(/,/g, ''))}
        onBlur={commit}
        onPressEnter={commit}
        onKeyDown={(e) => { if (e.key === 'Escape') onCommit(name); }}
        aria-label="Section title"
      />
    );
  }
  return (
    <button type="button" className="ws-fb-section__title" onClick={onStartEdit} title="Rename section">
      <span>{name.trim() || 'Untitled section'}</span>
      <Icon name="edit" size={13} />
    </button>
  );
}

function Section({ group, count, names, editing, setEditing, children, onDropEnd, actions, empty }) {
  const reduced = useReducedMotion();
  const [{ isOver }, drop] = useDrop(() => ({
    accept: [DND.FIELD, DND.NEW],
    collect: (m) => ({ isOver: m.isOver({ shallow: true }) && !!m.getItem() }),
    drop: (dragged, monitor) => {
      if (monitor.didDrop()) return undefined;
      onDropEnd(dragged, group.index);
      return { handled: true };
    },
  }), [group.index, onDropEnd]);

  const named = group.index >= 0;
  const title = named ? null : (names.length ? 'Not in a section' : 'Fields');
  const hint = named ? null : (names.length ? 'Shown last, under "Others"' : 'Add a section to split the form into parts');

  return (
    <motion.section
      ref={drop}
      layout={reduced ? false : 'position'}
      transition={{ layout: SPRING_SNAPPY }}
      className={`ws-fb-section${isOver ? ' is-over' : ''}`}
      data-section-id={group.id}
      aria-label={named ? group.name : title}
    >
      <header className="ws-fb-section__head">
        {named ? (
          <SectionTitle
            name={group.name}
            editing={editing === group.index}
            onStartEdit={() => setEditing(group.index)}
            onCommit={(v) => { setEditing(null); if (v !== group.name) actions.rename(group.index, v); }}
          />
        ) : (
          <span className="ws-fb-section__title">{title}</span>
        )}
        <span className="ws-fb-section__count" aria-label={`${count} fields`}>{count}</span>
        {hint && count > 0 && <span className="ws-fb-section__hint">{hint}</span>}
        {named && (
          <span className="ws-fb-section__tools">
            <IconButton title="Move section up" disabled={group.index === 0} onClick={() => actions.move(group.index, -1)}><Icon name="arrowUp" size={15} /></IconButton>
            <IconButton title="Move section down" disabled={group.index === names.length - 1} onClick={() => actions.move(group.index, 1)}><Icon name="arrowDown" size={15} /></IconButton>
            <Popconfirm
              title="Remove this section?"
              description={count ? 'Its fields stay on the form, outside any section.' : undefined}
              okText="Remove"
              okButtonProps={{ danger: true }}
              onConfirm={() => actions.remove(group.index)}
            >
              <span><IconButton title="Remove section" danger stopPropagation={false}><Icon name="delete" size={15} /></IconButton></span>
            </Popconfirm>
          </span>
        )}
      </header>
      {count ? children : empty(isOver)}
    </motion.section>
  );
}

export default function Canvas({
  groups, names, selectedUid, problems, freshUids, paletteVisible, showKeys = true, editingSection, onEditingSection,
  onSelect, onDuplicate, onDelete, onMove, onAddAt, onQuickAdd, sectionActions,
}) {
  const reduced = useReducedMotion();
  const [hover, setHover] = useState(null);
  const [ownEditing, setOwnEditing] = useState(null);
  const editing = onEditingSection ? editingSection : ownEditing;
  const setEditing = onEditingSection || setOwnEditing;
  const dragging = useDragLayer((m) => m.isDragging());
  useEffect(() => { if (!dragging) setHover(null); }, [dragging]);

  const onHoverSide = useCallback((h) => {
    setHover((cur) => (cur?.uid === h?.uid && cur?.side === h?.side ? cur : h));
  }, []);

  /** Resolve "dropped on card X, side S" into (group, beforeUid) and apply. */
  const onDropAt = useCallback((dragged, targetUid, side) => {
    const group = groups.find((g) => g.items.some((i) => i.uid === targetUid));
    if (!group) return;
    const uids = group.items.map((i) => i.uid).filter((u) => u !== dragged.uid);
    const at = uids.indexOf(targetUid);
    const before = side === 'left' || side === 'top' ? targetUid : uids[at + 1] || null;
    setHover(null);
    if (dragged.uid) onMove(dragged.uid, group.index, before);
    else if (dragged.fieldType) onAddAt(dragged.fieldType, group.index, before);
  }, [groups, onMove, onAddAt]);

  const onDropEnd = useCallback((dragged, groupIndex) => {
    setHover(null);
    if (dragged.uid) onMove(dragged.uid, groupIndex, null);
    else if (dragged.fieldType) onAddAt(dragged.fieldType, groupIndex, null);
  }, [onMove, onAddAt]);

  const addSection = () => {
    sectionActions.add();
    setEditing(names.length);
  };

  const totalFields = groups.reduce((n, g) => n + g.items.length, 0);

  const firstFieldEmpty = (isOver) => (
    <div className={`ws-fb-empty${isOver ? ' is-over' : ''}`}>
      <span className="ws-fb-empty__icon"><Icon name="select" size={26} /></span>
      <h3 className="ws-fb-empty__title">Add your first field</h3>
      <p className="ws-fb-empty__text">
        {paletteVisible ? 'Pick a field type in the Fields panel, or drag it here.' : 'Use "Add field" in the toolbar, or start with one of these.'}
      </p>
      <div className="ws-fb-empty__quick">
        {QUICK_TYPES.map((t) => {
          const meta = typeMeta(t);
          return <Button key={t} size="small" icon={<Icon icon={meta.icon} size={14} />} onClick={() => onQuickAdd(t)}>{meta.label}</Button>;
        })}
      </div>
    </div>
  );

  const sectionEmpty = (isOver) => (
    <div className={`ws-fb-drop-empty${isOver ? ' is-over' : ''}`}>
      <Icon name="add" size={15} /> Drop a field here
    </div>
  );

  return (
    <div className="ws-fb-canvas">
      <LayoutGroup>
        {groups.map((group) => (
          <Section
            key={group.id}
            group={group}
            count={group.items.length}
            names={names}
            editing={editing}
            setEditing={setEditing}
            onDropEnd={onDropEnd}
            actions={sectionActions}
            empty={totalFields === 0 && group.index < 0 ? firstFieldEmpty : sectionEmpty}
          >
            <div className="ws-fb-grid">
              <AnimatePresence initial={false} mode="popLayout">
                {group.items.map((item) => (
                  <FieldCard
                    key={item.uid}
                    item={item}
                    selected={item.uid === selectedUid}
                    problem={problems.get(item.uid)}
                    dropSide={hover?.uid === item.uid ? hover.side : null}
                    isNew={freshUids.has(item.uid)}
                    showKeys={showKeys}
                    onSelect={onSelect}
                    onDuplicate={onDuplicate}
                    onDelete={onDelete}
                    onHoverSide={onHoverSide}
                    onDropAt={onDropAt}
                  />
                ))}
              </AnimatePresence>
            </div>
          </Section>
        ))}
        <motion.button
          layout={reduced ? false : 'position'}
          transition={{ layout: SPRING_SNAPPY, opacity: { duration: 0.22, ease: EASE_ENTER } }}
          type="button"
          className="ws-fb-add-section"
          onClick={addSection}
        >
          <Icon name="add" size={15} /> Add section
        </motion.button>
      </LayoutGroup>
    </div>
  );
}
