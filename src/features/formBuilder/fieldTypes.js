/**
 * Field type registry for the form builder.
 *
 * `value` is the stored `field.type` (unchanged from the old builder, DynamicForm
 * switches on it). `options` names the type-specific editor rendered in the
 * inspector's "Options" tab (see OptionEditors.jsx); types without one hide the tab.
 * `defaults` are added on top of NEW_FIELD_BASE only where the old builder forced
 * the author to pick a value before the field could work.
 */
import {
  ArrowHorizontalIcon,
  Briefcase01Icon,
  Calendar01Icon,
  Calendar03Icon,
  CalendarCheckIcon,
  CalendarRemove01Icon,
  CheckListIcon,
  CheckmarkSquare02Icon,
  CircleArrowDown01Icon,
  Clock01Icon,
  CloudDownloadIcon,
  Coins01Icon,
  ColorPickerIcon,
  Comment01Icon,
  DatabaseSearchIcon,
  FileAttachmentIcon,
  FileUploadIcon,
  FlowIcon,
  HierarchyIcon,
  HashIcon,
  KanbanIcon,
  Key01Icon,
  Layers01Icon,
  Layers02Icon,
  LeftToRightListNumberIcon,
  Link01Icon,
  Link02Icon,
  LinkSquare02Icon,
  RadioButtonIcon,
  Route01Icon,
  ShieldCheckIcon,
  SignatureIcon,
  SourceCodeIcon,
  SplitIcon,
  SquareLockPasswordIcon,
  TextIcon,
  ParagraphIcon,
  Timer01Icon,
  UserIcon,
  UserMultipleIcon,
} from '@hugeicons/core-free-icons';

/** react-dnd item types: a palette entry, or a field already on the canvas. */
export const DND = { NEW: 'fb-new-field', FIELD: 'fb-field' };

/** "a,b,c" <-> ['a','b','c'] for the comma-separated field properties. */
export const splitList = (v) => (typeof v === 'string' && v.length ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
export const joinList = (arr) => (arr || []).map((s) => String(s).trim()).filter(Boolean).join(',');

export const GROUPS = [
  { id: 'basic', label: 'Basic' },
  { id: 'choices', label: 'Choices' },
  { id: 'people', label: 'People & records' },
  { id: 'files', label: 'Files' },
  { id: 'advanced', label: 'Advanced' },
];

const STARTER_OPTIONS = [
  { label: 'Option 1', value: 'option1' },
  { label: 'Option 2', value: 'option2' },
];

export const FIELD_TYPES = [
  // Basic
  { value: 'textbox', label: 'Short text', group: 'basic', icon: TextIcon, hint: 'One line, like a name or code' },
  { value: 'textarea', label: 'Long text', group: 'basic', icon: ParagraphIcon, hint: 'Several lines, like a reason or note' },
  { value: 'number', label: 'Number', group: 'basic', icon: HashIcon, hint: 'Amounts, counts, days' },
  { value: 'date', label: 'Date', group: 'basic', icon: Calendar03Icon, hint: 'A calendar date', options: 'date' },
  { value: 'datetime', label: 'Date & time', group: 'basic', icon: Calendar01Icon, hint: 'Date with a time of day' },
  { value: 'timepicker', label: 'Time', group: 'basic', icon: Clock01Icon, hint: 'A time of day' },
  { value: 'checkbox', label: 'Checkbox', group: 'basic', icon: CheckmarkSquare02Icon, hint: 'A yes / no tick' },
  { value: 'password', label: 'Password', group: 'basic', icon: SquareLockPasswordIcon, hint: 'Hidden while typing' },
  { value: 'colorpicker', label: 'Color', group: 'basic', icon: ColorPickerIcon, hint: 'Pick a colour' },

  // Choices
  { value: 'dropdown', label: 'Dropdown', group: 'choices', icon: CircleArrowDown01Icon, hint: 'Pick from a list you define', options: 'dropdown', defaults: { options: STARTER_OPTIONS } },
  { value: 'radio', label: 'Radio buttons', group: 'choices', icon: RadioButtonIcon, hint: 'Pick one, all choices visible', options: 'radio', defaults: { options: STARTER_OPTIONS } },
  { value: 'multipleselect', label: 'Multi-select', group: 'choices', icon: CheckListIcon, hint: 'Pick several values' },
  { value: 'dropdownFromAPI', label: 'Dropdown from API', group: 'choices', icon: CloudDownloadIcon, hint: 'Choices loaded from a URL', options: 'api' },
  { value: 'cascadingReference', label: 'Cascading reference', group: 'choices', icon: HierarchyIcon, hint: 'Nested choices, like country then city', options: 'cascade' },

  // People & records
  { value: 'reference', label: 'Reference', group: 'people', icon: Link01Icon, hint: 'Link to a record in another table', options: 'reference' },
  { value: 'multipleselectreference', label: 'Multi reference', group: 'people', icon: Link02Icon, hint: 'Link to several records', options: 'reference' },
  { value: 'addableReference', label: 'Addable reference', group: 'people', icon: LinkSquare02Icon, hint: 'Link a record or add a new one', options: 'addableReference' },
  { value: 'rolepicker', label: 'Role picker', group: 'people', icon: UserMultipleIcon, hint: 'Choose one or more roles' },
  { value: 'singlerolepicker', label: 'Single role picker', group: 'people', icon: UserIcon, hint: 'Choose exactly one role' },
  { value: 'permissionpicker', label: 'Permission picker', group: 'people', icon: ShieldCheckIcon, hint: 'Choose permissions' },

  // Files
  { value: 'fileupload', label: 'File upload', group: 'files', icon: FileUploadIcon, hint: 'Attach documents or images', options: 'fileupload' },
  { value: 'FileUploaderWithURL', label: 'File with link', group: 'files', icon: FileAttachmentIcon, hint: 'Upload a file and keep its link', options: 'fileWithUrl' },

  // Advanced
  { value: 'autoincrement', label: 'Auto number', group: 'advanced', icon: LeftToRightListNumberIcon, hint: 'Numbered automatically, like LV-0001', options: 'autoincrement' },
  { value: 'keyValue', label: 'Key–value list', group: 'advanced', icon: Key01Icon, hint: 'Rows of paired values', options: 'keyValue', defaults: { keyType: 'text' } },
  { value: 'slab', label: 'Slab', group: 'advanced', icon: Layers01Icon, hint: 'Ranges with a value each' },
  { value: 'customSlab', label: 'Custom slab', group: 'advanced', icon: Layers02Icon, hint: 'Slabs with your own columns', options: 'customSlab' },
  { value: 'splituptable', label: 'Split-up table', group: 'advanced', icon: SplitIcon, hint: 'Split an amount across rows', options: 'splituptable' },
  { value: 'codeEditor', label: 'Code editor', group: 'advanced', icon: SourceCodeIcon, hint: 'Write code or JSON', options: 'codeEditor', defaults: { codeEditorLanguage: 'javascript' } },
  { value: 'approvalChain', label: 'Approval chain', group: 'advanced', icon: SignatureIcon, hint: 'Who approves, in which order' },
  { value: 'stepper', label: 'Stepper', group: 'advanced', icon: Route01Icon, hint: 'Progress through steps' },
  { value: 'flow', label: 'Flow', group: 'advanced', icon: FlowIcon, hint: 'A visual flow of steps' },
  { value: 'queryGenerator', label: 'Query generator', group: 'advanced', icon: DatabaseSearchIcon, hint: 'Build a data filter' },
  { value: 'kanbanWorkflow', label: 'Kanban workflow', group: 'advanced', icon: KanbanIcon, hint: 'Stages on a board' },
  { value: 'ctcbreakdown', label: 'CTC breakdown', group: 'advanced', icon: Coins01Icon, hint: 'Salary split into components' },
  { value: 'weeklyOffTable', label: 'Weekly off table', group: 'advanced', icon: CalendarRemove01Icon, hint: 'Days off in each week', options: 'weeklyOffTable' },
  { value: 'projectAllocations', label: 'Project allocation', group: 'advanced', icon: Briefcase01Icon, hint: 'Time split across projects' },
  { value: 'timeduration', label: 'Time duration', group: 'advanced', icon: Timer01Icon, hint: 'Hours and minutes' },
  { value: 'yearRange', label: 'Year range', group: 'advanced', icon: CalendarCheckIcon, hint: 'A year, month, week or date range', options: 'yearRange', defaults: { rangeType: 'year' } },
  { value: 'integerrangepicker', label: 'Number range', group: 'advanced', icon: ArrowHorizontalIcon, hint: 'From and to numbers' },
  { value: 'chat', label: 'Chat', group: 'advanced', icon: Comment01Icon, hint: 'Comments on the record' },
];

export const TYPE_BY_VALUE = Object.fromEntries(FIELD_TYPES.map((t) => [t.value, t]));

/** Unknown / legacy types still render: generic text icon, raw type as label. */
export const typeMeta = (type) =>
  TYPE_BY_VALUE[type] || { value: type, label: type || 'Field', group: 'advanced', icon: TextIcon, hint: '' };

/** The old builder's per-type extras need the Options tab. */
export const hasOptions = (type) => !!TYPE_BY_VALUE[type]?.options;

/**
 * Template for a new field: exactly the old builder's `resetCurrentField()`.
 * (type/label/key are set by `newField`.)
 */
export const NEW_FIELD_BASE = Object.freeze({
  type: '',
  label: '',
  key: '',
  defaultValue: '',
  sectionNumber: '',
  privacy: 'public',
  fileLocationToCapture: '',
  maxFileSize: 5,
  options: [],
  placeholder: '',
  tooltip: '',
  disabled: false,
  required: false,
  tableView: false,
  formView: true,
  formViewOnlyOnUpdate: false,
  tablePinnedLeft: false,
  tablePinnedRight: false,
  apiUrl: '',
  tableNameForCascade: '',
  cascadeFields: '',
  visibility: true,
  disabledWithDefaultValue: false,
  fillDefaultValue: false,
  onlyVisibleToSelf: false,
  fullWidthField: false,
  viewOnlyOnUpdate: false,
  disabledAfterFilled: false,
  allowOnlyCaps: false,
  prefixForAutoIncrement: '',
  minLengthForAutoIncrement: '',
  rolesToVisible: [],
  rolesToEdit: [],
  statusToVisible: [],
  refTableName: '',
  refTableNameForKey: '',
  refLabelName: '',
  refLabelNameForKey: '',
  refValueFieldForKey: '',
  refValueField: '',
  order: 0,
  regex: '',
  rangeType: '',
  maxCount: 5,
  relativeField: '',
  relation: '',
  relativeFieldErrorText: '',
  needDropdownInTable: false,
  allowSelectDuplicate: true,
  allowSelectDuplicateForKey: true,
  keyLabel: 'Key',
  valueLabel: 'Value',
  keyType: '',
  valueType: 'text',
  dropdownOptions: [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3' },
  ],
  dropdownOptionsForKey: [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3' },
  ],
  acceptedFileTypes: '*',
  acceptedFileTypesForKey: '*',
  startOffset: 0,
  endOffset: 0,
  fieldRelationshipVisibility: '',
  ValueRelationshipVisibility: '',
  valueRelationshipMandatoryVisibility: '',
});

/** Old builder's `toCamelCase` (field keys). */
export const toCamelCase = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/[^a-zA-Z0-9]+(.)/g, (_m, ch) => ch.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '');

/** Old builder's `toTableName` (table names). */
export const toTableName = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .replace(/^_+|_+$/g, '');

/** Next free key: base, base2, base3… */
export const uniqueKey = (base, taken) => {
  const root = base || 'field';
  if (!taken.has(root)) return root;
  let n = 2;
  while (taken.has(`${root}${n}`)) n += 1;
  return `${root}${n}`;
};

const clone = (v) => JSON.parse(JSON.stringify(v));

/** A brand-new field of `type`, with a unique key, placed in `sectionNumber`. */
export const newField = (type, { takenKeys = new Set(), sectionNumber = '' } = {}) => {
  const meta = typeMeta(type);
  const label = meta.label;
  return {
    ...clone(NEW_FIELD_BASE),
    ...(meta.defaults ? clone(meta.defaults) : {}),
    type,
    label,
    key: uniqueKey(toCamelCase(label), takenKeys),
    sectionNumber,
  };
};

/* --------------------------- shared option lists --------------------------- */

export const KEY_VALUE_TYPES = [
  { label: 'Text', value: 'text' },
  { label: 'Number', value: 'number' },
  { label: 'Textarea', value: 'textarea' },
  { label: 'Dropdown', value: 'dropdown' },
  { label: 'Checkbox', value: 'checkbox' },
  { label: 'Upload', value: 'upload' },
  { label: 'Reference', value: 'reference' },
  { label: 'Multiple Select Reference', value: 'multipleselectreference' },
];

export const FILE_TYPES = [
  { value: '*', label: 'All files' },
  { value: '.pdf', label: 'PDF (.pdf)' },
  { value: '.doc', label: 'Word (.doc)' },
  { value: '.docx', label: 'Word (.docx)' },
  { value: '.xls', label: 'Excel (.xls)' },
  { value: '.xlsx', label: 'Excel (.xlsx)' },
  { value: '.jpg', label: 'JPEG (.jpg)' },
  { value: '.jpeg', label: 'JPEG (.jpeg)' },
  { value: '.png', label: 'PNG (.png)' },
  { value: '.txt', label: 'Text (.txt)' },
  { value: '.csv', label: 'CSV (.csv)' },
  { value: '.zip', label: 'ZIP (.zip)' },
  { value: '.mp4', label: 'MP4 video (.mp4)' },
  { value: '.mp3', label: 'MP3 audio (.mp3)' },
];

export const RELATIONS = [
  { label: 'equal to', value: 'equals' },
  { label: 'greater than', value: 'greaterthan' },
  { label: 'greater than or equal to', value: 'greaterthanequalto' },
  { label: 'less than', value: 'lesserthan' },
  { label: 'less than or equal to', value: 'lesserthanequalto' },
  { label: 'containing', value: 'contains' },
];

export const CODE_LANGUAGES = ['javascript', 'typescript', 'html', 'css', 'python', 'java', 'php'];

export const RANGE_TYPES = [
  { label: 'Year', value: 'year' },
  { label: 'Month', value: 'month' },
  { label: 'Week', value: 'week' },
  { label: 'Date', value: 'date' },
];
