/**
 * Reads and writes for the browser, through supabase-js as the signed-in user.
 * The demo database has no row-level security: everything is readable and writable, and nothing is filtered by organisation.
 * Same document shape as the HRMS: promoted columns plus a data jsonb column (see objectSchema.js).
 */
import { getSupabase } from './supabase/client';
import { isGlobalTable, promotedColumnFor, toDoc, toRow } from './objectSchema';

const MISSING_TABLE = new Set(['42P01', 'PGRST205', 'PGRST200']);
const TABLE_RE = /^[a-z][a-z0-9_]{0,62}$/;
const JSON_TEXT = 'data->' + '>';

export class DataError extends Error {
  constructor(error) {
    super(error?.message || 'Request failed');
    this.code = error?.code;
    this.missingTable = MISSING_TABLE.has(error?.code);
  }
}

const check = (error) => { if (error) throw new DataError(error); };
const safeTable = (t) => {
  const table = String(t || '').trim().toLowerCase();
  if (!TABLE_RE.test(table)) throw new DataError({ message: 'Unknown table' });
  return table;
};

/* ------------------------------ forms ------------------------------ */

export async function listForms() {
  const { data, error } = await getSupabase()
    .from('forms')
    .select('*')
    .eq('is_deleted', false)
    .order('updated_at', { ascending: false });
  check(error);
  return (data || []).map((row) => ({ ...toDoc('forms', row), _id: row.id, updated_at: row.updated_at }));
}

export async function getForm(id) {
  const { data, error } = await getSupabase().from('forms').select('*').eq('id', id).eq('is_deleted', false).maybeSingle();
  check(error);
  return data ? { ...toDoc('forms', data), _id: data.id } : null;
}

export async function getFormByTable(table) {
  const { data, error } = await getSupabase()
    .from('forms').select('*').eq('table_name', safeTable(table)).eq('is_deleted', false).limit(1).maybeSingle();
  check(error);
  return data ? { ...toDoc('forms', data), _id: data.id } : null;
}

/** Create the table behind a form (open demo database RPC). An already existing table is fine. */
export async function ensureTable(name, label) {
  const { error } = await getSupabase().rpc('create_open_object_table', { p_name: safeTable(name), p_label: label || name });
  if (error && !/already exists/i.test(error.message || '') && error.code !== '42P07') throw new DataError(error);
}

/** Create a form definition and its table. Forms are shared metadata, so org_id stays null. */
export async function createForm(payload, actor) {
  await ensureTable(payload.tableName, payload.tableDisplayName);
  const row = toRow('forms', {
    ...payload,
    createdBy_id: actor?.id, createdBy_name: actor?.name,
    updatedBy_id: actor?.id, updatedBy_name: actor?.name,
  });
  row.org_id = null;
  const { data, error } = await getSupabase().from('forms').insert(row).select('id').single();
  check(error);
  return data.id;
}

export async function updateForm(id, payload, actor) {
  const row = toRow('forms', { ...payload, updatedBy_id: actor?.id, updatedBy_name: actor?.name });
  const { error } = await getSupabase().from('forms').update(row).eq('id', id);
  check(error);
}

/* ------------------------------ records ------------------------------ */

export async function listRecords(table, { page = 1, pageSize = 10, search = '', searchKeys = [] } = {}) {
  const t = safeTable(table);
  let q = getSupabase().from(t).select('*', { count: 'exact' }).eq('is_deleted', false);
  const term = search.trim().replace(/[%,()*]/g, ' ').trim();
  const keys = searchKeys.filter((k) => /^[A-Za-z0-9_]+$/.test(k));
  if (term && keys.length) {
    const parts = keys.map((key) => {
      const column = promotedColumnFor(t, key);
      return column ? `${column}.ilike.%${term}%` : `${JSON_TEXT}${key}.ilike.%${term}%`;
    });
    q = q.or(parts.join(','));
  }
  const from = (page - 1) * pageSize;
  const { data, error, count } = await q.order('created_at', { ascending: false }).range(from, from + pageSize - 1);
  check(error);
  return { rows: (data || []).map((row) => toDoc(t, row)), total: count ?? 0 };
}

export async function getRecord(table, id) {
  const t = safeTable(table);
  const { data, error } = await getSupabase().from(t).select('*').eq('id', id).eq('is_deleted', false).maybeSingle();
  check(error);
  return toDoc(t, data);
}

export async function createRecord(table, doc, ctx) {
  const t = safeTable(table);
  const row = toRow(t, {
    ...doc,
    createdBy_id: ctx.userId, createdBy_name: ctx.name,
    updatedBy_id: ctx.userId, updatedBy_name: ctx.name,
  });
  row.org_id = isGlobalTable(t) ? null : (ctx.orgId || null);
  const { data, error } = await getSupabase().from(t).insert(row).select('id').single();
  check(error);
  return data.id;
}

export async function updateRecord(table, id, doc, ctx) {
  const t = safeTable(table);
  const row = toRow(t, { ...doc, updatedBy_id: ctx.userId, updatedBy_name: ctx.name });
  const { error } = await getSupabase().from(t).update(row).eq('id', id);
  check(error);
}

/** Soft delete: the row stays and is_deleted turns true. */
export async function deleteRecord(table, id, ctx) {
  const t = safeTable(table);
  const { error } = await getSupabase()
    .from(t).update({ is_deleted: true, updated_by: ctx.userId, updated_by_name: ctx.name }).eq('id', id);
  check(error);
}

/** Options for a reference field: a value (the id by default) and a label from the referenced table. */
export async function referenceOptions(table, labelKey, valueKey, limit = 200) {
  const t = safeTable(table);
  const { data, error } = await getSupabase().from(t).select('*').eq('is_deleted', false).order('created_at', { ascending: false }).limit(limit);
  check(error);
  return (data || []).map((row) => {
    const doc = toDoc(t, row);
    const label = (labelKey && doc[labelKey]) || doc.name || doc.fullName || doc.title || doc.email || doc._id;
    return { value: String((valueKey && doc[valueKey]) || doc._id), label: String(label) };
  });
}