/**
 * Browser copy of the HRMS object-table mapping (backend/src/db/objectSchema.js).
 * Every object table has system columns plus `data jsonb`; PROMOTED fields live in real columns.
 */
export const SYSTEM_FIELDS = {
  _id: { column: 'id', type: 'uuid' },
  entry_number: { column: 'entry_number', type: 'int' },
  orgId: { column: 'org_id', type: 'uuid' },
  isDeleted: { column: 'is_deleted', type: 'bool' },
  createdBy_id: { column: 'created_by', type: 'uuid' },
  createdBy_name: { column: 'created_by_name', type: 'text' },
  updatedBy_id: { column: 'updated_by', type: 'uuid' },
  updatedBy_name: { column: 'updated_by_name', type: 'text' },
  created_at: { column: 'created_at', type: 'timestamptz' },
  updated_at: { column: 'updated_at', type: 'timestamptz' },
};

export const PROMOTED = {
  users: {
    email: { column: 'email', type: 'text' },
    name: { column: 'name', type: 'text' },
    roles: { column: 'roles', type: 'text[]' },
    status: { column: 'status', type: 'text' },
    reportingManager: { column: 'reporting_manager', type: 'text' },
    profilePicture: { column: 'profile_picture', type: 'text' },
  },
  roles: {
    roleName: { column: 'role_name', type: 'text' },
    roleDisplayName: { column: 'role_display_name', type: 'text' },
    permissions: { column: 'permissions', type: 'text' },
    order: { column: 'role_order', type: 'int' },
  },
  employees: {
    userId: { column: 'user_id', type: 'uuid' },
    employeeID: { column: 'employee_code', type: 'text' },
    fullName: { column: 'full_name', type: 'text' },
    email: { column: 'email', type: 'text' },
  },
  forms: { tableName: { column: 'table_name', type: 'text' } },
  history: {
    tableName: { column: 'table_name', type: 'text' },
    reference: { column: 'reference', type: 'text' },
    actionType: { column: 'action_type', type: 'text' },
  },
  notifications: {
    userId: { column: 'user_id', type: 'uuid' },
    isRead: { column: 'is_read', type: 'bool' },
  },
  leaveapplications: { employeeId: { column: 'employee_id', type: 'text' } },
  timesheets: { employeeId: { column: 'employee_id', type: 'text' } },
  payslips: { employeeId: { column: 'employee_id', type: 'text' } },
};

/** Shared platform metadata: rows have org_id null and every org sees them. */
const GLOBAL_TABLES = new Set([
  'forms', 'stepperdetails', 'configset', 'utility', 'customscripts', 'datamappings',
  'roles', 'workflow', 'flow', 'scheduledjobs', 'rollback', 'systemsettings',
  'charts', 'dashboards', 'documenttemplates', 'emailtemplates', 'status',
  'master', 'kanbanstageflow',
]);
export const isGlobalTable = (table) => GLOBAL_TABLES.has(String(table || '').toLowerCase());

const DB_MANAGED = new Set(['id', 'entry_number', 'created_at', 'updated_at']);

export const fieldMap = (table) => ({ ...SYSTEM_FIELDS, ...(PROMOTED[table] || {}) });

const columnMap = (table) => {
  const out = {};
  for (const [field, spec] of Object.entries(fieldMap(table))) out[spec.column] = field;
  return out;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Row from Postgres to the document the form works with. */
export function toDoc(table, row) {
  if (!row) return null;
  const cols = columnMap(table);
  const doc = { ...(row.data || {}) };
  for (const [column, value] of Object.entries(row)) {
    if (column === 'data') continue;
    if (cols[column]) doc[cols[column]] = value;
  }
  return doc;
}

function coerce(spec, value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return spec.type === 'text' ? value : null;
  switch (spec.type) {
    case 'uuid': return typeof value === 'string' && UUID_RE.test(value) ? value : null;
    case 'int': { const n = Number(value); return Number.isFinite(n) ? Math.trunc(n) : null; }
    case 'bool': return value === true || value === 'true' || value === 1;
    case 'text[]':
      if (Array.isArray(value)) return value.map(String);
      return String(value).split(',').map((s) => s.trim()).filter(Boolean);
    default: return typeof value === 'string' ? value : JSON.stringify(value);
  }
}

/** Document to row payload: promoted fields into columns, everything else into data. */
export function toRow(table, doc) {
  const map = fieldMap(table);
  const row = {};
  const data = {};
  for (const [key, value] of Object.entries(doc || {})) {
    if (value === undefined) continue;
    const spec = map[key];
    if (spec) {
      if (key === '_id' || DB_MANAGED.has(spec.column)) continue;
      row[spec.column] = coerce(spec, value);
    } else {
      data[key] = value;
    }
  }
  row.data = JSON.parse(JSON.stringify(data));
  return row;
}

/** Real column name for a promoted field, or null when the field lives in data. */
export const promotedColumnFor = (table, key) => PROMOTED[table]?.[key]?.column || null;
