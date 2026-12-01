/**
 * Load / save mapping between the stored form document and builder state.
 *
 * The stored document is kept as-is: builder state holds the original document
 * (`doc`, minus `fields`) and the original field objects, each wrapped with a
 * private `uid` for React keys and drag-and-drop. Edits patch the original objects
 * (unknown properties survive). Serialising an untouched state gives back the
 * loaded document exactly.
 *
 * Section rules mirror DynamicForm.mapFieldsToSections:
 *   sections = doc.sections.split(',');  a field belongs to sections[parseInt(sectionNumber)]
 *   when that name is non-empty, otherwise to the trailing "Others" group.
 *
 * No React / antd imports: this file is unit-tested in plain Node.
 */

/** The old builder's initial `formData` (create mode). */
export const EMPTY_FORM = Object.freeze({
  tableName: '',
  tableDisplayName: '',
  sections: '',
  clientScript: '',
  onSubmitScript: '',
  onLoadScript: '',
  relatedList: '',
  relatedLinks: '',
  enableRelatedList: false,
  canCreate: true,
  fields: [],
  canBulkUpload: true,
  canGenerateReports: true,
  cannotSubmitDirectly: false,
  createButtonName: '',
  redirectUrl: '',
});

let uidSeq = 0;
export const makeUid = () => `f${Date.now().toString(36)}${(uidSeq += 1).toString(36)}`;

/** Stored document -> builder state. */
export function deserialize(doc) {
  const source = doc && typeof doc === 'object' ? doc : EMPTY_FORM;
  const { fields } = source;
  return {
    // `fields: undefined` keeps the key's original position, so a saved payload has
    // the same key order as the loaded document.
    settings: { ...source, fields: undefined },
    fields: (Array.isArray(fields) ? fields : []).map((field) => ({ uid: makeUid(), field })),
  };
}

/**
 * Builder state -> payload for POST /api/data/forms and PUT /api/data/forms/:id.
 * Untouched fields are the loaded objects themselves, so an unedited save is
 * byte-identical to what was loaded. `order` is never rewritten: DynamicForm
 * renders in array order, and the old builder only set `order` on new fields.
 */
export function serialize({ settings, fields }) {
  return { ...settings, fields: fields.map(({ field }) => field) };
}

/* -------------------------------- sections -------------------------------- */

/** Section names exactly as DynamicForm splits them (empty string -> no sections). */
export const splitSections = (sections) =>
  typeof sections === 'string' && sections.length ? sections.split(',') : [];

export const joinSections = (names) => names.map((n) => String(n).replace(/,/g, ' ')).join(',');

/** Index of the section a field renders in, or -1 for the "Others" group. */
export function sectionIndexOf(field, names) {
  if (!names.length) return -1;
  const idx = parseInt(field?.sectionNumber, 10);
  return Number.isInteger(idx) && names[idx] ? idx : -1;
}

export const OTHERS_ID = 'others';

/**
 * Canvas groups in render order: named sections, then "Others" (shown when there
 * are no sections, or when some fields are not in a named section).
 */
export function groupFields(fields, sectionsString) {
  const names = splitSections(sectionsString);
  const groups = names.map((name, index) => ({ id: `s${index}`, index, name, items: [] }));
  const others = { id: OTHERS_ID, index: -1, name: '', items: [] };
  fields.forEach((item) => {
    const idx = sectionIndexOf(item.field, names);
    (idx === -1 ? others : groups[idx]).items.push(item);
  });
  if (!names.length || others.items.length) groups.push(others);
  return { names, groups };
}

/** The sectionNumber value that puts a field in group `index` (-1 = Others). */
export const sectionNumberFor = (index) => (index >= 0 ? String(index) : '');

/**
 * Move field `uid` into group `toIndex`, before `beforeUid` (or at the end of that
 * group). Array order is the column order in tables, so the rest of the array is
 * left alone. sectionNumber is only rewritten when the group actually changes.
 */
export function moveField(fields, sectionsString, uid, toIndex, beforeUid = null) {
  const names = splitSections(sectionsString);
  const from = fields.findIndex((f) => f.uid === uid);
  if (from === -1) return fields;
  const moving = fields[from];
  const rest = fields.filter((f) => f.uid !== uid);
  const fromIndex = sectionIndexOf(moving.field, names);
  const placed = fromIndex === toIndex ? moving : { ...moving, field: { ...moving.field, sectionNumber: sectionNumberFor(toIndex) } };
  return insertIntoGroup(rest, names, placed, toIndex, beforeUid);
}

/** Insert `item` (already carrying the right sectionNumber) into group `toIndex`. */
export function insertIntoGroup(fields, names, item, toIndex, beforeUid = null) {
  const next = [...fields];
  let at = beforeUid ? next.findIndex((f) => f.uid === beforeUid) : -1;
  if (at === -1) {
    // after the last field of the target group, else at the end
    let last = -1;
    next.forEach((f, i) => { if (sectionIndexOf(f.field, names) === toIndex) last = i; });
    at = last === -1 ? next.length : last + 1;
  }
  next.splice(at, 0, item);
  return next;
}

/**
 * Reorder sections: `order` is the new list of old indexes.
 * Returns { sections, fields } with sectionNumber remapped only where it changes.
 */
export function reorderSections(fields, sectionsString, order) {
  const names = splitSections(sectionsString);
  const newIndexOfOld = new Map(order.map((oldIdx, newIdx) => [oldIdx, newIdx]));
  const nextFields = fields.map((item) => {
    const idx = sectionIndexOf(item.field, names);
    if (idx === -1) return item;
    const ni = newIndexOfOld.get(idx);
    return ni === idx ? item : { ...item, field: { ...item.field, sectionNumber: sectionNumberFor(ni) } };
  });
  return { sections: joinSections(order.map((i) => names[i])), fields: nextFields };
}

/** Remove section `index`; its fields move to the Others group. */
export function removeSection(fields, sectionsString, index) {
  const names = splitSections(sectionsString);
  const nextNames = names.filter((_, i) => i !== index);
  const nextFields = fields.map((item) => {
    const idx = sectionIndexOf(item.field, names);
    if (idx === -1) return item;
    if (idx === index) return { ...item, field: { ...item.field, sectionNumber: '' } };
    if (idx > index) return { ...item, field: { ...item.field, sectionNumber: sectionNumberFor(idx - 1) } };
    return item;
  });
  return { sections: joinSections(nextNames), fields: nextFields };
}

/** Keys used more than once, and fields with no key. */
export function keyProblems(fields) {
  const seen = new Map();
  fields.forEach(({ field }) => {
    const k = String(field.key || '').trim();
    seen.set(k, (seen.get(k) || 0) + 1);
  });
  const duplicates = new Set([...seen].filter(([k, n]) => k && n > 1).map(([k]) => k));
  const missing = fields.filter(({ field }) => !String(field.key || '').trim()).map((f) => f.uid);
  return { duplicates, missing };
}

/* ------------------------------ field edits ------------------------------- */

/** The old builder's `order` for a new field: highest existing order + 1 (0 when empty). */
export function nextOrder(fields) {
  const orders = fields.map(({ field }) => Number(field.order)).filter(Number.isFinite);
  return orders.length ? Math.max(...orders) + 1 : 0;
}

export const takenKeys = (fields, exceptUid = null) =>
  new Set(fields.filter((f) => f.uid !== exceptUid).map(({ field }) => String(field.key || '')));

/**
 * Add a ready-made field object to group `toIndex` (before `beforeUid`, else at the
 * end of that group). sectionNumber and order are set here. Returns { fields, uid }.
 */
export function addField(fields, sectionsString, field, toIndex, beforeUid = null) {
  const names = splitSections(sectionsString);
  const item = { uid: makeUid(), field: { ...field, sectionNumber: sectionNumberFor(toIndex), order: nextOrder(fields) } };
  return { fields: insertIntoGroup(fields, names, item, toIndex, beforeUid), uid: item.uid };
}

/**
 * Patch one field. The original object is spread, so unknown properties survive and
 * existing keys keep their position; unchanged values leave the object untouched.
 */
export function updateField(fields, uid, patch) {
  return fields.map((item) => {
    if (item.uid !== uid) return item;
    const changed = Object.keys(patch).some((k) => !Object.is(item.field[k], patch[k]) || !(k in item.field));
    return changed ? { ...item, field: { ...item.field, ...patch } } : item;
  });
}

/** Copy a field right after itself: unique key, "(copy)" label, next order. Returns { fields, uid }. */
export function duplicateField(fields, uid, uniqueKeyFn) {
  const at = fields.findIndex((f) => f.uid === uid);
  if (at === -1) return { fields, uid: null };
  const source = fields[at].field;
  const copy = JSON.parse(JSON.stringify(source));
  copy.key = uniqueKeyFn(String(source.key || 'field'), takenKeys(fields));
  copy.label = `${source.label || 'Field'} (copy)`;
  copy.order = nextOrder(fields);
  const item = { uid: makeUid(), field: copy };
  const next = [...fields];
  next.splice(at + 1, 0, item);
  return { fields: next, uid: item.uid };
}

/** Remove a field. Returns { fields, removed } where `removed` feeds restoreField (undo). */
export function deleteField(fields, uid) {
  const index = fields.findIndex((f) => f.uid === uid);
  if (index === -1) return { fields, removed: null };
  return { fields: fields.filter((f) => f.uid !== uid), removed: { item: fields[index], index } };
}

/** Undo a delete: put the same object back where it was. */
export function restoreField(fields, removed) {
  if (!removed || fields.some((f) => f.uid === removed.item.uid)) return fields;
  const next = [...fields];
  next.splice(Math.min(removed.index, next.length), 0, removed.item);
  return next;
}

/* ---------------------------- section editing ----------------------------- */

/** Append a section. Fields are untouched (new sections start empty). */
export const addSection = (sectionsString, name) =>
  joinSections([...splitSections(sectionsString), name]);

/** Rename section `index`; other names keep their exact spelling. */
export const renameSection = (sectionsString, index, name) =>
  joinSections(splitSections(sectionsString).map((n, i) => (i === index ? name : n)));
