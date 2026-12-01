/*
 * Form builder, laid out in the shared studio shell (shared/ui/studio):
 *   app bar (name, File/Edit/View/Insert/Help, Discard / Save / Preview / more)
 *   toolbar (undo, select, zoom, sections, add field / section / rule, show keys)
 *   canvas (the form as a white page) | Properties | Fields | rail
 *
 * State is the loaded form document kept as-is (features/formBuilder/serialize.js), held in
 * useHistory for undo / redo, so saving an untouched form sends back exactly what was loaded.
 *
 * Routes: /forms (new form) and /forms/:id (isUpdate).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Drawer, Modal, Tooltip, message } from 'antd';
import { motion, useReducedMotion } from 'framer-motion';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { createForm, getForm, updateForm } from '../../lib/data';
import { useSession } from '../../lib/session';
import { withoutSystem } from '../../lib/formUtils';
import { EASE_ENTER } from '../../shared/theme/motion';
import { Icon } from '../../shared/icons';
import { Bone, SkeletonFrame } from '../../shared/ui/skeletons';
import {
  StudioAppBar, StudioCanvas, StudioLayout, StudioPanel, StudioRail, StudioToolbar,
  useHistory, usePanels, useStudioViewport, useZoom,
} from '../../shared/ui/studio';
import { FIELD_TYPES, GROUPS, newField, toCamelCase, toTableName, typeMeta, uniqueKey } from './fieldTypes';
import {
  addField, addSection, deleteField, deserialize, duplicateField, groupFields, keyProblems, moveField,
  removeSection, renameSection, reorderSections, restoreField, sectionIndexOf, serialize, splitSections,
  takenKeys, updateField,
} from './serialize';
import Palette from './Palette';
import Canvas from './Canvas';
import Inspector from './Inspector';
import FormSettings from './FormSettings';
import Preview from './Preview';
import PropertiesEmpty from './PropertiesEmpty';
import ShortcutsModal from './ShortcutsModal';
import './formBuilder.css';

const SHEET_WIDTH = 640;
const PANEL_WIDTH = { properties: 304, fields: 252 };
const FORMS_LIST = '/';

const isTyping = (el) =>
  !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || !!el.closest?.('.monaco-editor, .ant-select, .ant-modal, .ant-drawer'));
/** Places where Ctrl+Z belongs to the text box, not the form: code editors, dialogs, search boxes. */
const nativeUndo = (el) => !!el?.closest?.('.monaco-editor, .ant-modal, [data-native-undo]');
const onlyText = (patch) => Object.values(patch).every((v) => typeof v === 'string');

const dateText = (d) => {
  const now = new Date();
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return `today at ${time}`;
  return `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}, ${time}`;
};
const parseDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Studio-shaped placeholder while the form loads. */
const BuilderSkeleton = ({ compact }) => (
  <SkeletonFrame label="Loading form" className="ws-studio ws-fb-skel">
    <div className="ws-studio-appbar">
      <Bone w={38} h={38} r={10} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Bone w={200} h={18} />
        <Bone w={240} h={12} />
      </span>
      <span style={{ flex: 1 }} />
      <Bone w={84} h={34} r={8} />
      <Bone w={84} h={34} r={8} />
    </div>
    <div className="ws-studio__toolbar-row"><Bone h={44} r={999} /></div>
    <div className="ws-studio__body">
      <div className="ws-studio__main ws-fb-skel__canvas">
        <div className="ws-fb-skel__sheet">
          <Bone w={180} h={20} />
          <Bone w={140} h={12} />
          <div className="ws-fb-skel__grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="ws-fb-skel__card">
                <Bone w={28} h={28} r={7} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                  <Bone w={`${[60, 45, 70, 52, 40, 66, 58, 48][i]}%`} h={12} />
                  <Bone w="35%" h={10} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {!compact && (
        <div className="ws-studio__slot" style={{ width: PANEL_WIDTH.properties }}>
          <div className="ws-fb-skel__col">
            <Bone w={110} h={18} />
            {Array.from({ length: 6 }).map((_, i) => <Bone key={i} w={`${[70, 55, 62, 48, 74, 58][i]}%`} h={12} />)}
          </div>
        </div>
      )}
      <div className="ws-studio-rail">
        <div className="ws-studio-rail__tabs">
          {[0, 1, 2].map((i) => <Bone key={i} h={56} r={10} />)}
        </div>
      </div>
    </div>
  </SkeletonFrame>
);

export default function FormBuilder({ isUpdate = false, id }) {
  const router = useRouter();
  const navigate = useCallback((to, opts) => (typeof to === 'number' ? router.back() : opts?.replace ? router.replace(to) : router.push(to)), [router]);
  const { ctx, forms, reloadForms } = useSession();
  const actor = useMemo(() => ({ id: ctx?.userId, name: ctx?.name }), [ctx]);
  const reduced = useReducedMotion();
  const [msg, msgHolder] = message.useMessage();
  const [modal, modalHolder] = Modal.useModal();
  const { narrow, compact } = useStudioViewport();

  const history = useHistory(() => deserialize(null));
  const doc = history.value;
  const [savedDoc, setSavedDoc] = useState(doc);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const dirty = doc !== savedDoc;

  const [status, setStatus] = useState(isUpdate ? 'loading' : 'ready');
  const [saving, setSaving] = useState(false);
  const [selectedUid, setSelectedUid] = useState(null);
  const [formSelected, setFormSelected] = useState(false);
  const [tab, setTab] = useState('basics');
  const [fresh, setFresh] = useState(() => new Set());
  const autoKeyRef = useRef(new Set());
  const tableTouchedRef = useRef(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [showKeys, setShowKeys] = useState(true);
  const [fieldQuery, setFieldQuery] = useState('');
  const [editingSection, setEditingSection] = useState(null);
  const roles = [];
  const tables = useMemo(() => forms.map((f) => f.tableName).filter(Boolean).sort(), [forms]);
  const nameRef = useRef(null);
  const propsBodyRef = useRef(null);
  const [canvasEl, setCanvasEl] = useState(null);
  const [currentSection, setCurrentSection] = useState(0);

  const panels = usePanels(
    compact ? { properties: false, fields: false } : narrow ? { properties: true, fields: false } : { properties: true, fields: true },
    { exclusive: narrow },
  );
  const zoom = useZoom({ sheetWidth: SHEET_WIDTH, gutter: 48, initialMode: compact ? 'fit' : 'manual' });
  const { subscribe: subscribeCamera } = zoom;
  const revealRef = useRef(zoom.reveal);
  useEffect(() => { revealRef.current = zoom.reveal; }, [zoom.reveal]);

  // Shrinking into drawer mode: close panels so the drawer doesn't pop open.
  const { collapseAll } = panels;
  useEffect(() => { if (compact) collapseAll(); }, [compact, collapseAll]);

  /* ------------------------------- loading ------------------------------- */
  const { reset: resetHistory } = history;
  const resetTo = useCallback((next, savedAt = null) => {
    resetHistory(next);
    setSavedDoc(next);
    setLastSavedAt(savedAt);
    setSelectedUid(null);
    setFormSelected(false);
    setFresh(new Set());
    autoKeyRef.current = new Set();
    tableTouchedRef.current = false;
  }, [resetHistory]);

  const load = useCallback(async () => {
    if (!isUpdate) { resetTo(deserialize(null)); setStatus('ready'); return; }
    setStatus('loading');
    try {
      const form = await getForm(id);
      if (!form) throw new Error('Form not found');
      const doc = withoutSystem(form);
      resetTo(deserialize(doc), parseDate(form.updated_at));
      setStatus('ready');
    } catch (err) {
      console.error('Could not load form', err);
      setStatus('error');
    }
  }, [isUpdate, id, resetTo]);

  useEffect(() => { load(); }, [load]);

  /* ------------------------------ mutations ------------------------------ */
  const { get: getDoc, set: setDoc } = history;
  const commit = useCallback((next, coalesce) => setDoc(next, { coalesce }), [setDoc]);
  const setFields = useCallback((fields, coalesce) => commit({ ...getDoc(), fields }, coalesce), [commit, getDoc]);
  const setSetting = useCallback((key, value) => {
    const d = getDoc();
    if (d.settings[key] === value) return;
    commit({ ...d, settings: { ...d.settings, [key]: value } }, typeof value === 'string' ? `setting:${key}` : undefined);
  }, [commit, getDoc]);

  const markFresh = (uid) => setFresh((s) => new Set(s).add(uid));

  /** Select a field. `reveal` opens the Properties panel (canvas clicks, menus). */
  const selectField = useCallback((uid, { reveal = false } = {}) => {
    setSelectedUid(uid);
    setFormSelected(false);
    if (uid && reveal) panels.show('properties');
  }, [panels]);
  const selectOnCanvas = useCallback((uid) => selectField(uid, { reveal: true }), [selectField]);
  const selectForm = useCallback(() => {
    setSelectedUid(null);
    setFormSelected(true);
    panels.show('properties');
  }, [panels]);
  const clearSelection = useCallback(() => { setSelectedUid(null); setFormSelected(false); }, []);

  const addAt = useCallback((type, toIndex, beforeUid = null) => {
    const d = getDoc();
    const field = newField(type, { takenKeys: takenKeys(d.fields) });
    const r = addField(d.fields, d.settings.sections, field, toIndex, beforeUid);
    autoKeyRef.current.add(r.uid);
    markFresh(r.uid);
    setFields(r.fields);
    selectField(r.uid, { reveal: compact });
    setTab('basics');
  }, [getDoc, setFields, selectField, compact]);

  /** Click-to-add: into the selected field's section, else the last one shown. */
  const quickAdd = useCallback((type) => {
    const d = getDoc();
    const { names, groups } = groupFields(d.fields, d.settings.sections);
    const sel = d.fields.find((f) => f.uid === selectedUid);
    const toIndex = sel ? sectionIndexOf(sel.field, names) : groups[groups.length - 1].index;
    addAt(type, toIndex, null);
  }, [addAt, getDoc, selectedUid]);

  const onMove = useCallback((uid, toIndex, beforeUid) => {
    const d = getDoc();
    const next = moveField(d.fields, d.settings.sections, uid, toIndex, beforeUid);
    if (next.every((f, i) => f === d.fields[i])) return;
    setFields(next);
  }, [getDoc, setFields]);

  const onDuplicate = useCallback((uid) => {
    const r = duplicateField(getDoc().fields, uid, uniqueKey);
    if (!r.uid) return;
    markFresh(r.uid);
    setFields(r.fields);
    selectField(r.uid);
  }, [getDoc, setFields, selectField]);

  const onDelete = useCallback((uid) => {
    const r = deleteField(getDoc().fields, uid);
    if (!r.removed) return;
    setFields(r.fields);
    setSelectedUid((cur) => (cur === uid ? null : cur));
    const key = `fb-del-${uid}`;
    const label = r.removed.item.field.label || 'Field';
    msg.open({
      key,
      type: 'info',
      duration: 6,
      content: (
        <span>
          {label} deleted.{' '}
          <Button type="link" size="small" style={{ padding: 0, height: 'auto' }} onClick={() => {
            setFields(restoreField(getDoc().fields, r.removed));
            selectField(uid);
            msg.destroy(key);
          }}>Undo</Button>
        </span>
      ),
    });
  }, [getDoc, setFields, selectField, msg]);

  const onChange = useCallback((uid, patch) => {
    if ('key' in patch) autoKeyRef.current.delete(uid);
    const d = getDoc();
    const next = updateField(d.fields, uid, patch);
    if (next !== d.fields && next.some((f, i) => f !== d.fields[i])) {
      setFields(next, onlyText(patch) ? `field:${uid}:${Object.keys(patch).sort().join(',')}` : undefined);
    }
  }, [getDoc, setFields]);

  const onLabel = useCallback((uid, label) => {
    const patch = { label };
    if (autoKeyRef.current.has(uid)) {
      patch.key = uniqueKey(toCamelCase(label) || 'field', takenKeys(getDoc().fields, uid));
    }
    setFields(updateField(getDoc().fields, uid, patch), `field:${uid}:label`);
  }, [getDoc, setFields]);

  const onSectionOf = useCallback((uid, value) => onMove(uid, Number(value), null), [onMove]);

  const sectionActions = useMemo(() => ({
    add: () => {
      const d = getDoc();
      const n = splitSections(d.settings.sections).length;
      commit({ ...d, settings: { ...d.settings, sections: addSection(d.settings.sections, `Section ${n + 1}`) } });
    },
    rename: (index, name) => {
      const d = getDoc();
      commit({ ...d, settings: { ...d.settings, sections: renameSection(d.settings.sections, index, name) } });
    },
    move: (index, dir) => {
      const d = getDoc();
      const order = splitSections(d.settings.sections).map((_, i) => i);
      const j = index + dir;
      if (j < 0 || j >= order.length) return;
      [order[index], order[j]] = [order[j], order[index]];
      const r = reorderSections(d.fields, d.settings.sections, order);
      commit({ settings: { ...d.settings, sections: r.sections }, fields: r.fields });
    },
    remove: (index) => {
      const d = getDoc();
      const r = removeSection(d.fields, d.settings.sections, index);
      commit({ settings: { ...d.settings, sections: r.sections }, fields: r.fields });
    },
  }), [commit, getDoc]);

  const onDisplayName = (value) => {
    const d = getDoc();
    const settings = { ...d.settings, tableDisplayName: value };
    if (!isUpdate && !tableTouchedRef.current) settings.tableName = toTableName(value);
    commit({ ...d, settings }, 'name');
  };
  const onTableName = (value) => {
    tableTouchedRef.current = true;
    setSetting('tableName', toTableName(value));
  };

  /* -------------------------------- save -------------------------------- */
  const save = useCallback(async () => {
    if (saving || status !== 'ready') return;
    const d = getDoc();
    if (!String(d.settings.tableDisplayName || '').trim()) {
      msg.error('Give the form a name before saving.');
      nameRef.current?.focus();
      return;
    }
    if (!isUpdate && !d.settings.tableName) {
      msg.error('Add a table name in Form settings.');
      selectForm();
      return;
    }
    const { duplicates, missing } = keyProblems(d.fields);
    const bad = d.fields.find((f) => missing.includes(f.uid) || duplicates.has(String(f.field.key || '').trim()));
    if (bad) {
      selectField(bad.uid, { reveal: true });
      setTab('basics');
      msg.error('Each field needs its own key. Fix the highlighted field first.');
      return;
    }
    setSaving(true);
    try {
      const payload = serialize(d);
      if (isUpdate) {
        await updateForm(id, payload, actor);
        reloadForms();
        setSavedDoc(d);
        setLastSavedAt(new Date());
        msg.success('Form saved');
      } else {
        const insertedId = await createForm(payload, actor);
        reloadForms();
        setSavedDoc(d);
        setLastSavedAt(new Date());
        msg.success('Form created');
        if (insertedId) navigate(`/forms/${insertedId}`, { replace: true });
      }
    } catch (err) {
      msg.error(err?.message ? `Could not save the form: ${err.message}` : 'Could not save the form. Try again.');
    } finally {
      setSaving(false);
    }
  }, [saving, status, isUpdate, id, msg, navigate, getDoc, selectForm, selectField, actor, reloadForms]);

  /* ------------------------------ leaving ------------------------------ */
  useEffect(() => {
    if (!dirty) return undefined;
    const onUnload = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  const confirmLeave = (leave) => {
    if (!dirty) { leave(); return; }
    modal.confirm({
      title: 'Leave without saving?',
      content: 'Your changes to this form will be lost.',
      okText: 'Leave',
      okButtonProps: { danger: true },
      cancelText: 'Keep editing',
      onOk: leave,
    });
  };
  const goBack = () => confirmLeave(() => (window.history.length > 1 ? navigate(-1) : navigate(FORMS_LIST)));
  const goToForms = () => confirmLeave(() => navigate(FORMS_LIST));
  const discard = () => {
    if (!dirty) return;
    modal.confirm({
      title: 'Discard your changes?',
      content: 'The form goes back to how it was when it was last saved.',
      okText: 'Discard changes',
      okButtonProps: { danger: true },
      cancelText: 'Keep editing',
      onOk: () => { resetTo(savedDoc, lastSavedAt); msg.info('Changes discarded'); },
    });
  };

  /* ------------------------------- derived ------------------------------- */
  const { names, groups } = useMemo(() => groupFields(doc.fields, doc.settings.sections), [doc.fields, doc.settings.sections]);
  const problems = useMemo(() => {
    const { duplicates, missing } = keyProblems(doc.fields);
    const m = new Map();
    doc.fields.forEach(({ uid, field }) => {
      if (missing.includes(uid)) m.set(uid, 'No key');
      else if (duplicates.has(String(field.key).trim())) m.set(uid, 'Duplicate key');
    });
    return m;
  }, [doc.fields]);
  const selected = doc.fields.find((f) => f.uid === selectedUid) || null;
  const sectionOptions = useMemo(() => [
    ...names.map((n, i) => ({ label: n.trim() || 'Untitled section', value: i })).filter((_, i) => names[i].length),
    { label: 'Not in a section', value: -1 },
  ], [names]);

  // Undo can remove the selected field: drop the selection with it.
  useEffect(() => { if (selectedUid && !selected) setSelectedUid(null); }, [selectedUid, selected]);

  const groupTitle = useCallback((g) => (g.index >= 0 ? (g.name.trim() || 'Untitled section') : names.length ? 'Not in a section' : 'Fields'), [names]);

  /* ---------------------------- section nav ---------------------------- */
  const sectionCount = groups.length;
  const current = Math.min(currentSection, Math.max(sectionCount - 1, 0));
  useEffect(() => {
    if (!canvasEl) return undefined;
    let frame = 0;
    const track = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const top = canvasEl.getBoundingClientRect().top + 96;
        const els = [...canvasEl.querySelectorAll('[data-section-id]')];
        let idx = 0;
        els.forEach((el, i) => { if (el.getBoundingClientRect().top <= top) idx = i; });
        setCurrentSection(idx);
      });
    };
    const off = subscribeCamera(track);
    return () => { off(); cancelAnimationFrame(frame); };
  }, [canvasEl, subscribeCamera]);

  const goSection = useCallback((i) => {
    if (!canvasEl || i < 0 || i >= groups.length) return;
    const el = canvasEl.querySelector(`[data-section-id="${groups[i].id}"]`);
    if (!el) return;
    zoom.reveal(el, { block: 'start' });
    setCurrentSection(i);
  }, [canvasEl, groups, zoom]);

  const addSectionCmd = useCallback(() => {
    sectionActions.add();
    const n = names.length;
    setEditingSection(n);
    setTimeout(() => {
      const el = canvasEl?.querySelector(`[data-section-id="s${n}"]`);
      if (el) zoom.reveal(el);
    }, 80);
  }, [sectionActions, names.length, canvasEl, zoom]);

  /* -------------------- inspector + selected card scroll -------------------- */
  useEffect(() => {
    if (propsBodyRef.current) propsBodyRef.current.scrollTop = 0;
    if (!selectedUid) return undefined;
    const t = setTimeout(() => {
      const el = document.querySelector(`.ws-fb [data-uid="${selectedUid}"]`);
      if (el) revealRef.current(el);
    }, 60);
    return () => clearTimeout(t);
  }, [selectedUid, formSelected]);

  /* ---------------------------- keyboard ---------------------------- */
  const keysRef = useRef({});
  keysRef.current = { save, onDuplicate, onDelete, selectedUid, history, zoom, clearSelection, status };
  useEffect(() => {
    const onKey = (e) => {
      const k = keysRef.current;
      if (k.status !== 'ready') return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 's') { e.preventDefault(); k.save(); return; }
      if (mod && (key === 'z' || key === 'y') && !nativeUndo(e.target)) {
        e.preventDefault();
        if (key === 'y' || e.shiftKey) k.history.redo(); else k.history.undo();
        return;
      }
      if (mod && (key === '/' || key === '?')) { e.preventDefault(); setShortcutsOpen(true); return; }
      if (mod && !isTyping(e.target)) {
        if (key === '=' || key === '+') { e.preventDefault(); k.zoom.zoomIn(); return; }
        if (key === '-' || key === '_') { e.preventDefault(); k.zoom.zoomOut(); return; }
        if (key === '0') { e.preventDefault(); k.zoom.reset(); return; }
      }
      if (!mod && !e.altKey && e.shiftKey && e.code === 'Digit1' && !isTyping(e.target)) { e.preventDefault(); k.zoom.fit(); return; }
      if (e.key === 'Escape' && !isTyping(e.target)) { k.clearSelection(); return; }
      if (!k.selectedUid) return;
      if (mod && key === 'd') { e.preventDefault(); k.onDuplicate(k.selectedUid); return; }
      if (isTyping(e.target)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); k.onDelete(k.selectedUid); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ---------------------------- states ---------------------------- */
  if (status === 'loading') return <div className="ws-fb"><BuilderSkeleton compact={compact} /></div>;
  if (status === 'error') {
    return (
      <div className="ws-fb">
        <div className="ws-fb-error">
          <div className="ws-fb-empty">
            <span className="ws-fb-empty__icon"><Icon name="warning" size={26} /></span>
            <h3 className="ws-fb-empty__title">This form didn't load</h3>
            <p className="ws-fb-empty__text">Check your connection and try again. Nothing has been changed.</p>
            <div className="ws-fb-empty__quick">
              <Button onClick={goBack}>Back</Button>
              <Button type="primary" onClick={load}>Try again</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------------------- commands ---------------------------- */
  const settings = doc.settings;
  const nameValue = String(settings.tableDisplayName || '');
  const openPreview = () => setPreviewOpen(true);

  const fieldTypeMenu = GROUPS.map((g) => ({
    key: `grp-${g.id}`,
    label: g.label,
    children: FIELD_TYPES.filter((t) => t.group === g.id).map((t) => ({
      key: `add-${t.value}`,
      label: t.label,
      icon: <Icon icon={t.icon} size={16} />,
      onClick: () => quickAdd(t.value),
    })),
  }));

  const ruleItems = selected ? [
    { key: 'r-required', label: 'Required', checked: !!selected.field.required, onClick: () => onChange(selected.uid, { required: !selected.field.required }) },
    { key: 'r-unique', label: 'No duplicates', checked: !!selected.field.unique, onClick: () => onChange(selected.uid, { unique: !selected.field.unique }) },
    { key: 'r-readonly', label: 'Read-only', checked: !!selected.field.disabled, onClick: () => onChange(selected.uid, { disabled: !selected.field.disabled }) },
    { divider: true },
    { key: 'r-when', label: 'Show only when another field has a value…', icon: 'view', onClick: () => { setTab('visibility'); panels.show('properties'); } },
    { key: 'r-roles', label: 'Limit who can see or change it…', icon: 'user', onClick: () => { setTab('visibility'); panels.show('properties'); } },
    { key: 'r-pattern', label: 'Check the format with a pattern…', icon: 'filter', onClick: () => { setTab('rules'); panels.show('properties'); } },
    { key: 'r-compare', label: 'Compare with another field…', icon: 'connection', onClick: () => { setTab('rules'); panels.show('properties'); } },
  ] : [];

  const selectItems = [
    { key: 'sel-form', label: 'Form settings', icon: 'settings', onClick: selectForm },
    { divider: true },
    ...(doc.fields.length ? groups.filter((g) => g.items.length).map((g) => ({
      group: groupTitle(g),
      key: `selg-${g.id}`,
      children: g.items.map(({ uid, field }) => ({
        key: `sel-${uid}`,
        label: field.label || 'Untitled field',
        icon: <Icon icon={typeMeta(field.type).icon} size={16} />,
        onClick: () => selectField(uid, { reveal: true }),
      })),
    })) : [{ key: 'sel-none', label: 'No fields yet', disabled: true }]),
  ];

  const menus = [
    {
      key: 'file',
      label: 'File',
      items: [
        { key: 'f-save', label: 'Save', icon: 'save', shortcut: 'Ctrl+S', onClick: save, disabled: saving },
        { key: 'f-preview', label: 'Preview', icon: 'view', onClick: openPreview },
        { key: 'f-settings', label: 'Form settings', icon: 'settings', onClick: selectForm },
        { divider: true },
        { key: 'f-discard', label: 'Discard changes', icon: 'undo', danger: true, disabled: !dirty, onClick: discard },
        { divider: true },
        { key: 'f-back', label: 'Back to forms', icon: 'back', onClick: goToForms },
      ],
    },
    {
      key: 'edit',
      label: 'Edit',
      items: [
        { key: 'e-undo', label: 'Undo', icon: 'undo', shortcut: 'Ctrl+Z', disabled: !history.canUndo, onClick: history.undo },
        { key: 'e-redo', label: 'Redo', icon: 'redo', shortcut: 'Ctrl+Shift+Z', disabled: !history.canRedo, onClick: history.redo },
        { divider: true },
        { key: 'e-dup', label: 'Duplicate field', icon: 'duplicate', shortcut: 'Ctrl+D', disabled: !selected, onClick: () => onDuplicate(selectedUid) },
        { key: 'e-del', label: 'Delete field', icon: 'delete', shortcut: 'Del', danger: true, disabled: !selected, onClick: () => onDelete(selectedUid) },
        { divider: true },
        { key: 'e-clear', label: 'Clear selection', shortcut: 'Esc', disabled: !selected && !formSelected, onClick: clearSelection },
      ],
    },
    {
      key: 'view',
      label: 'View',
      items: [
        { key: 'v-in', label: 'Zoom in', icon: 'zoomIn', shortcut: 'Ctrl+=', disabled: !zoom.canZoomIn, onClick: zoom.zoomIn },
        { key: 'v-out', label: 'Zoom out', icon: 'zoomOut', shortcut: 'Ctrl+-', disabled: !zoom.canZoomOut, onClick: zoom.zoomOut },
        { key: 'v-100', label: 'Actual size (100%)', shortcut: 'Ctrl+0', checked: zoom.mode === 'manual' && zoom.value === 1, onClick: zoom.reset },
        { key: 'v-fit', label: 'Fit to width', shortcut: 'Shift+1', checked: zoom.mode === 'fit', onClick: zoom.fit },
        { divider: true },
        { key: 'v-keys', label: 'Show field keys', checked: showKeys, onClick: () => setShowKeys((v) => !v) },
        { divider: true },
        { key: 'v-props', label: 'Properties panel', checked: !!panels.open.properties, onClick: () => panels.toggle('properties') },
        { key: 'v-fields', label: 'Fields panel', checked: !!panels.open.fields, onClick: () => panels.toggle('fields') },
      ],
    },
    {
      key: 'insert',
      label: 'Insert',
      items: [
        ...fieldTypeMenu,
        { divider: true },
        { key: 'i-section', label: 'Section', icon: 'section', onClick: addSectionCmd },
      ],
    },
    {
      key: 'help',
      label: 'Help',
      items: [{ key: 'h-keys', label: 'Keyboard shortcuts', icon: 'keyboard', shortcut: 'Ctrl+/', onClick: () => setShortcutsOpen(true) }],
    },
  ];

  const moreItems = [
    compact && { key: 'm-discard', label: 'Discard changes', icon: 'undo', danger: true, disabled: !dirty, onClick: discard },
    { key: 'm-settings', label: 'Form settings', icon: 'settings', onClick: selectForm },
    { key: 'm-keys', label: 'Keyboard shortcuts', icon: 'keyboard', shortcut: 'Ctrl+/', onClick: () => setShortcutsOpen(true) },
    { divider: true },
    { key: 'm-back', label: 'Back to forms', icon: 'back', onClick: goToForms },
  ].filter(Boolean);

  const toolbarItems = [
    { type: 'button', key: 'undo', icon: 'undo', label: 'Undo', shortcut: 'Ctrl+Z', iconOnly: true, disabled: !history.canUndo, onClick: history.undo },
    { type: 'button', key: 'redo', icon: 'redo', label: 'Redo', shortcut: 'Ctrl+Shift+Z', iconOnly: true, disabled: !history.canRedo, onClick: history.redo },
    { type: 'divider' },
    { type: 'menu', key: 'select', icon: 'select', label: 'Select', items: selectItems },
    { type: 'divider' },
    { type: 'zoom', zoom },
    { type: 'divider' },
    {
      type: 'nav',
      key: 'sections',
      label: `Section ${current + 1} of ${sectionCount}`,
      shortLabel: `${current + 1} / ${sectionCount}`,
      onPrev: () => goSection(current - 1),
      onNext: () => goSection(current + 1),
      prevDisabled: current <= 0,
      nextDisabled: current >= sectionCount - 1,
      items: groups.map((g, i) => ({ key: `nav-${g.id}`, label: groupTitle(g), checked: i === current, onClick: () => goSection(i) })),
    },
    { type: 'divider' },
    { type: 'menu', key: 'add-field', icon: 'add', label: 'Add field', items: fieldTypeMenu },
    { type: 'button', key: 'add-section', icon: 'section', label: 'Add section', onClick: addSectionCmd },
    { type: 'menu', key: 'rule', icon: 'rule', label: 'Add a rule', items: ruleItems, disabled: !selected, tooltip: selected ? 'Add a rule' : 'Select a field to add a rule' },
    { type: 'toggle', key: 'keys', icon: 'key', label: 'Show keys', checked: showKeys, onChange: setShowKeys },
  ];

  /* ---------------------------- panels ---------------------------- */
  const propertiesBody = selected ? (
    <Inspector
      item={selected}
      problem={problems.get(selected.uid)}
      isFresh={autoKeyRef.current.has(selected.uid)}
      roles={roles}
      tables={tables}
      allFields={doc.fields}
      sectionOptions={sectionOptions}
      sectionValue={sectionIndexOf(selected.field, names)}
      tab={tab}
      onTab={setTab}
      onChange={onChange}
      onLabel={onLabel}
      onSection={onSectionOf}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
    />
  ) : formSelected ? (
    <FormSettings settings={settings} onSet={setSetting} isUpdate={isUpdate} onTableName={onTableName} />
  ) : (
    <PropertiesEmpty fieldsOpen={!!panels.open.fields} onOpenFields={() => panels.show('fields')} onFormSettings={selectForm} />
  );

  const propertiesPanel = (
    <StudioPanel title="Properties" onClose={() => panels.hide('properties')} bodyRef={propsBodyRef} className="ws-fb-props">
      <motion.div
        key={selected ? selected.uid : formSelected ? 'form' : 'empty'}
        initial={{ opacity: 0, y: reduced ? 0 : 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: EASE_ENTER }}
      >
        {propertiesBody}
      </motion.div>
    </StudioPanel>
  );

  const fieldsPanel = (
    <StudioPanel
      title="Fields"
      onClose={() => panels.hide('fields')}
      search={{ value: fieldQuery, onChange: setFieldQuery, placeholder: 'Search field types' }}
      className="ws-fb-fields"
    >
      <Palette query={fieldQuery} onAdd={quickAdd} />
    </StudioPanel>
  );

  const propsActive = !!panels.open.properties && !formSelected;
  const settingsActive = !!panels.open.properties && formSelected;
  const railTabs = [
    { key: 'fields', icon: 'fields', label: 'Fields', active: !!panels.open.fields, onClick: () => panels.toggle('fields') },
    {
      key: 'properties',
      icon: 'properties',
      label: 'Properties',
      active: propsActive,
      onClick: () => { if (propsActive) panels.hide('properties'); else { setFormSelected(false); panels.show('properties'); } },
    },
    {
      key: 'settings',
      icon: 'settings',
      label: 'Settings',
      active: settingsActive,
      onClick: () => { if (settingsActive) panels.hide('properties'); else selectForm(); },
    },
  ];

  /* ---------------------------- chrome ---------------------------- */
  const stateText = saving ? 'Saving…' : dirty ? 'Unsaved changes' : null;
  const caption = saving
    ? 'Saving…'
    : lastSavedAt
      ? `${dirty ? 'Unsaved changes · ' : ''}Last saved ${dateText(lastSavedAt)}`
      : dirty ? (isUpdate ? 'Unsaved changes' : 'Not saved yet') : isUpdate ? 'No changes yet' : 'Not saved yet';

  const appBar = (
    <StudioAppBar
      ref={nameRef}
      lead={(
        <Tooltip title="Back" mouseEnterDelay={0.4}>
          <Button type="text" className="ws-fb-back" icon={<Icon name="back" size={18} />} onClick={goBack} aria-label="Back" />
        </Tooltip>
      )}
      icon={<Icon name="form" size={20} />}
      name={nameValue}
      onNameChange={onDisplayName}
      namePlaceholder="Untitled form"
      nameLabel="Form name"
      menus={menus}
      compact={compact}
      status={stateText && (
        <span className={`ws-fb__state${dirty && !saving ? ' is-dirty' : ''}`} role="status">
          <span className="ws-fb__dot" />
          <span className="ws-fb__state-text">{stateText}</span>
        </span>
      )}
      actions={(
        <>
          {!compact && <Button type="text" className="ws-fb-discard" disabled={!dirty} onClick={discard}>Discard changes</Button>}
          <Button shape="round" icon={<Icon name="view" size={16} />} onClick={openPreview}>Preview</Button>
          <Tooltip title="Ctrl+S" mouseEnterDelay={0.6}>
            <Button type="primary" icon={<Icon name="save" size={16} />} loading={saving} onClick={save}>Save</Button>
          </Tooltip>
        </>
      )}
      more={moreItems}
    />
  );

  const sheetHead = (
    <div className="ws-fb-sheet__head">
      <h1 className="ws-fb-sheet__title">{nameValue.trim() || 'Untitled form'}</h1>
      <div className="ws-fb-sheet__meta">
        {isUpdate ? (
          <Tooltip title="The table name can't change after the form is created.">
            <span className="ws-fb-chip"><Icon name="lock" size={12} /><span className="ws-fb-chip__prefix">table:</span> <code>{settings.tableName}</code></span>
          </Tooltip>
        ) : (
          <Tooltip title="Change the table name in Form settings">
            <button type="button" className="ws-fb-chip" onClick={selectForm}>
              <span className="ws-fb-chip__prefix">table:</span> <code>{settings.tableName || '…'}</code>
            </button>
          </Tooltip>
        )}
        <span className="ws-fb-sheet__count">{doc.fields.length} {doc.fields.length === 1 ? 'field' : 'fields'}</span>
      </div>
    </div>
  );

  const canvas = (
    <StudioCanvas
      zoom={zoom}
      label="Form layout"
      scrollRef={setCanvasEl}
      minimapSelector="[data-section-id]"
      onBackgroundClick={clearSelection}
      sheetProps={{
        className: `ws-fb-sheet${formSelected ? ' is-selected' : ''}`,
        'aria-label': 'Form page. Click an empty part of the page for form settings.',
        onClick: (e) => {
          if (e.target.closest('.ws-fb-field, button, a, input, textarea, .ant-select, .ant-popover, [role="button"]')) return;
          selectForm();
        },
      }}
      footer={<span>{caption}</span>}
    >
      {sheetHead}
      <Canvas
        groups={groups}
        names={names}
        selectedUid={selectedUid}
        problems={problems}
        freshUids={fresh}
        paletteVisible={!!panels.open.fields}
        showKeys={showKeys}
        editingSection={editingSection}
        onEditingSection={setEditingSection}
        onSelect={selectOnCanvas}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        onMove={onMove}
        onAddAt={addAt}
        onQuickAdd={quickAdd}
        sectionActions={sectionActions}
      />
    </StudioCanvas>
  );

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="ws-fb">
        {msgHolder}
        {modalHolder}
        <StudioLayout
          drawer={compact}
          onDrawerClose={() => { panels.hide('properties'); panels.hide('fields'); }}
          appBar={appBar}
          toolbar={<StudioToolbar items={toolbarItems} label="Form tools" />}
          canvas={canvas}
          panels={[
            { key: 'properties', label: 'Properties', open: !!panels.open.properties, width: PANEL_WIDTH.properties, node: propertiesPanel },
            { key: 'fields', label: 'Fields', open: !!panels.open.fields, width: PANEL_WIDTH.fields, node: fieldsPanel },
          ]}
          rail={(
            <StudioRail
              tabs={railTabs}
              collapsed={!panels.anyOpen}
              onCollapseToggle={panels.anyOpen ? panels.collapseAll : panels.restore}
              label="Builder panels"
            />
          )}
        />

        <Drawer
          title={`Preview${nameValue ? ` · ${nameValue}` : ''}`}
          placement="right"
          width={Math.min(760, typeof window !== 'undefined' ? window.innerWidth : 760)}
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          destroyOnHidden
        >
          <Preview fields={doc.fields} sections={settings.sections} />
        </Drawer>
        <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      </div>
    </DndProvider>
  );
}
