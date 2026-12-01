import { SYSTEM_FIELDS } from './objectSchema';

const HIDDEN_IN_LIST = new Set(['password', 'chat', 'fileupload', 'FileUploaderWithURL', 'codeEditor']);

/** Columns for the table page: fields marked "show as a column", else the first few visible fields. */
export function listFields(form) {
  const all = Array.isArray(form?.fields) ? form.fields.filter((f) => f?.key && !HIDDEN_IN_LIST.has(f.type)) : [];
  const marked = all.filter((f) => f.tableView);
  if (marked.length) return marked;
  return all.filter((f) => f.formView !== false && f.visibility !== false).slice(0, 5);
}

/** Plain text for one table cell. */
export function cellText(field, value) {
  if (value === undefined || value === null || value === '') return '';
  if (field.type === 'checkbox') return value ? 'Yes' : 'No';
  if (field.type === 'date' || field.type === 'datetime') {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return field.type === 'date' ? d.toLocaleDateString() : d.toLocaleString();
  }
  if (field.type === 'dropdown' || field.type === 'radio') {
    const list = Array.isArray(field.options) ? field.options : [];
    const one = (v) => list.find((o) => String(o.value) === String(v))?.label || String(v);
    return Array.isArray(value) ? value.map(one).join(', ') : one(value);
  }
  if (Array.isArray(value)) return value.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/** The record without its system columns, so an edit only sends what the form owns. */
export function withoutSystem(doc) {
  const out = {};
  for (const [k, v] of Object.entries(doc || {})) if (!(k in SYSTEM_FIELDS)) out[k] = v;
  return out;
}