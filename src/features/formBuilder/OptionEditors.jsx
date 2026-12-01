/*
 * Inspector "Options" tab: settings that only some field types have.
 * Same properties as the old builder; nothing is written until the author edits it.
 */
import { AutoComplete, Button, Form, Input, InputNumber, Segmented, Select } from 'antd';
import { Icon } from '../../shared/icons';
import { CODE_LANGUAGES, FILE_TYPES, KEY_VALUE_TYPES, RANGE_TYPES } from './fieldTypes';
import { IconButton, Note, Subhead, SwitchRow, Toggles } from './controls';

const Item = Form.Item;
const text = (v) => (v == null ? '' : String(v));

/** label/value rows for dropdown, radio and key-value dropdown options. */
function OptionList({ value, onChange, addLabel = 'Add option' }) {
  const rows = Array.isArray(value) ? value : [];
  const patch = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div className="ws-fb-options">
      {rows.length > 0 && (
        <div className="ws-fb-option ws-fb-option__head"><span>Label</span><span>Stored value</span><span /></div>
      )}
      {rows.map((r, i) => (
        <div className="ws-fb-option" key={i}>
          <Input size="small" value={text(r.label)} placeholder={`Option ${i + 1}`} onChange={(e) => patch(i, 'label', e.target.value)} aria-label={`Option ${i + 1} label`} />
          <Input size="small" className="ws-fb-mono" value={text(r.value)} placeholder={`option${i + 1}`} onChange={(e) => patch(i, 'value', e.target.value)} aria-label={`Option ${i + 1} value`} />
          <IconButton title="Remove option" danger onClick={() => onChange(rows.filter((_, j) => j !== i))}><Icon name="delete" size={15} /></IconButton>
        </div>
      ))}
      <div>
        <Button size="small" icon={<Icon name="add" size={14} />} onClick={() => onChange([...rows, { label: '', value: '' }])}>{addLabel}</Button>
      </div>
    </div>
  );
}

/** Comma-separated extensions; "*" (all files) excludes the rest, like the old builder. */
function FileTypes({ value, onChange }) {
  const selected = typeof value === 'string' ? value.split(',').filter(Boolean) : [];
  return (
    <Select
      mode="multiple"
      value={selected}
      options={FILE_TYPES}
      placeholder="All files"
      maxTagCount="responsive"
      onChange={(vals) => {
        const added = vals.find((v) => !selected.includes(v));
        const next = added === '*' ? ['*'] : vals.filter((v) => v !== '*');
        onChange(next.join(','));
      }}
    />
  );
}

/** Table / label / value trio for references. */
function RefFields({ f, set, tables, keys = { table: 'refTableName', label: 'refLabelName', value: 'refValueField' }, showLabel = true }) {
  return (
    <>
      <Item label="Table" extra="The table the record comes from.">
        <AutoComplete
          value={text(f[keys.table])}
          options={tables.map((t) => ({ value: t }))}
          filterOption={(input, o) => o.value.toLowerCase().includes(input.toLowerCase())}
          onChange={(v) => set({ [keys.table]: v })}
          placeholder="employees"
        />
      </Item>
      {showLabel && (
        <Item label="Show this column" extra="What people see in the list, like fullName.">
          <Input className="ws-fb-mono" value={text(f[keys.label])} onChange={(e) => set({ [keys.label]: e.target.value })} placeholder="fullName" />
        </Item>
      )}
      <Item label="Store this column" extra="Usually _id.">
        <Input className="ws-fb-mono" value={text(f[keys.value])} onChange={(e) => set({ [keys.value]: e.target.value })} placeholder="_id" />
      </Item>
    </>
  );
}

const num = (v) => (v === '' || v == null ? null : Number(v));

const EDITORS = {
  date: ({ f, set }) => (
    <>
      <Note>Limit which dates can be picked, counted in days from today. Leave empty for no limit.</Note>
      <Item label="Earliest date (days from today)">
        <InputNumber style={{ width: '100%' }} value={f.startOffset ?? null} onChange={(v) => set({ startOffset: num(v) })} placeholder="-30" precision={0} />
      </Item>
      <Item label="Latest date (days from today)">
        <InputNumber style={{ width: '100%' }} value={f.endOffset ?? null} onChange={(v) => set({ endOffset: num(v) })} placeholder="90" precision={0} />
      </Item>
    </>
  ),

  dropdown: ({ f, set }) => (
    <>
      <Subhead>Choices</Subhead>
      <OptionList value={f.options} onChange={(options) => set({ options })} />
      <Toggles>
        <SwitchRow label="Allow several choices" checked={f.allowMultipleSelectionManual} onChange={(v) => set({ allowMultipleSelectionManual: v })} />
      </Toggles>
    </>
  ),

  radio: ({ f, set }) => (
    <>
      <Subhead>Choices</Subhead>
      <OptionList value={f.options} onChange={(options) => set({ options })} />
    </>
  ),

  api: ({ f, set, tables }) => (
    <>
      <Item label="API URL">
        <Input className="ws-fb-mono" value={text(f.apiUrl)} onChange={(e) => set({ apiUrl: e.target.value })} placeholder="/api/dynamic/departments" />
      </Item>
      <Item label="Request header" extra="Sent with the request, if the API needs one.">
        <Input className="ws-fb-mono" value={text(f.apiHeader)} onChange={(e) => set({ apiHeader: e.target.value })} />
      </Item>
      <Toggles>
        <SwitchRow label="Allow several choices" checked={f.allowMultipleSelection} onChange={(v) => set({ allowMultipleSelection: v })} />
      </Toggles>
      <Subhead>Map the response</Subhead>
      <RefFields f={f} set={set} tables={tables} />
    </>
  ),

  cascade: ({ f, set, tables }) => (
    <>
      <Item label="Table">
        <AutoComplete value={text(f.tableNameForCascade)} options={tables.map((t) => ({ value: t }))} onChange={(v) => set({ tableNameForCascade: v })}
          filterOption={(input, o) => o.value.toLowerCase().includes(input.toLowerCase())} />
      </Item>
      <Item label="Levels, in order" extra="Column names from that table, for example country, state, city.">
        <Select mode="tags" value={text(f.cascadeFields).split(',').filter(Boolean)} onChange={(v) => set({ cascadeFields: v.join(',') })} tokenSeparators={[',']} open={false} placeholder="Type a column and press Enter" />
      </Item>
    </>
  ),

  reference: ({ f, set, tables }) => <RefFields f={f} set={set} tables={tables} />,

  addableReference: ({ f, set, tables }) => <RefFields f={f} set={set} tables={tables} showLabel={false} />,

  fileupload: ({ f, set }) => (
    <>
      <Item label="Accepted file types"><FileTypes value={f.acceptedFileTypes} onChange={(v) => set({ acceptedFileTypes: v })} /></Item>
      <Item label="Largest file (MB)">
        <InputNumber style={{ width: '100%' }} min={1} value={f.maxFileSize ?? null} onChange={(v) => set({ maxFileSize: v })} />
      </Item>
      <Item label="Save in folder" extra="End with a slash, like documents/leave/.">
        <Input className="ws-fb-mono" value={text(f.fileLocationToCapture)} onChange={(e) => set({ fileLocationToCapture: e.target.value })} />
      </Item>
      <Item label="Save as file name" extra="Leave empty to keep the uploaded name.">
        <Input value={text(f.fileName)} onChange={(e) => set({ fileName: e.target.value })} />
      </Item>
      <Item label="Who can open the file">
        <Segmented block value={f.privacy || 'public'} onChange={(v) => set({ privacy: v })}
          options={[{ label: 'Anyone with the link', value: 'public' }, { label: 'Signed-in only', value: 'private' }]} />
      </Item>
    </>
  ),

  fileWithUrl: ({ f, set }) => (
    <Item label="Largest file (MB)">
      <InputNumber style={{ width: '100%' }} min={1} value={f.maxFileSize ?? null} onChange={(v) => set({ maxFileSize: v })} />
    </Item>
  ),

  autoincrement: ({ f, set }) => (
    <>
      <Note>Numbers are given when a record is saved, so this field is hidden on new records.</Note>
      <Item label="Prefix"><Input className="ws-fb-mono" value={text(f.prefixForAutoIncrement)} onChange={(e) => set({ prefixForAutoIncrement: e.target.value })} placeholder="LV-" /></Item>
      <Item label="Digits" extra={`Example: ${text(f.prefixForAutoIncrement)}${'1'.padStart(Number(f.minLengthForAutoIncrement) || 1, '0')}`}>
        <Input type="number" min={0} value={text(f.minLengthForAutoIncrement)} onChange={(e) => set({ minLengthForAutoIncrement: e.target.value })} placeholder="4" />
      </Item>
    </>
  ),

  keyValue: ({ f, set, tables }) => {
    const refTypes = ['reference', 'multipleselectreference'];
    return (
      <>
        <Subhead>Key column</Subhead>
        <Item label="Heading"><Input value={text(f.keyLabel)} onChange={(e) => set({ keyLabel: e.target.value })} placeholder="Key" /></Item>
        <Item label="Type"><Select value={f.keyType || undefined} options={KEY_VALUE_TYPES} onChange={(v) => set({ keyType: v })} placeholder="Choose a type" /></Item>
        {f.keyType === 'dropdown' && <OptionList value={f.dropdownOptionsForKey} onChange={(v) => set({ dropdownOptionsForKey: v })} />}
        {f.keyType === 'upload' && <Item label="Accepted file types"><FileTypes value={f.acceptedFileTypesForKey} onChange={(v) => set({ acceptedFileTypesForKey: v })} /></Item>}
        {refTypes.includes(f.keyType) && (
          <>
            <RefFields f={f} set={set} tables={tables} keys={{ table: 'refTableNameForKey', label: 'refLabelNameForKey', value: 'refValueFieldForKey' }} />
            <Toggles><SwitchRow label="Allow the same record twice" checked={f.allowSelectDuplicateForKey} onChange={(v) => set({ allowSelectDuplicateForKey: v })} /></Toggles>
          </>
        )}

        <Subhead>Value column</Subhead>
        <Item label="Heading"><Input value={text(f.valueLabel)} onChange={(e) => set({ valueLabel: e.target.value })} placeholder="Value" /></Item>
        <Item label="Type"><Select value={f.valueType || undefined} options={KEY_VALUE_TYPES} onChange={(v) => set({ valueType: v })} placeholder="Choose a type" /></Item>
        {f.valueType === 'dropdown' && <OptionList value={f.dropdownOptions} onChange={(v) => set({ dropdownOptions: v })} />}
        {f.valueType === 'upload' && <Item label="Accepted file types"><FileTypes value={f.acceptedFileTypes} onChange={(v) => set({ acceptedFileTypes: v })} /></Item>}
        {refTypes.includes(f.valueType) && (
          <>
            <RefFields f={f} set={set} tables={tables} />
            <Toggles><SwitchRow label="Allow the same record twice" checked={f.allowSelectDuplicate} onChange={(v) => set({ allowSelectDuplicate: v })} /></Toggles>
          </>
        )}
      </>
    );
  },

  customSlab: ({ f, set }) => (
    <>
      <Item label="Value after the last slab" extra="Used for the open-ended top slab.">
        <Input value={text(f.infiniteLastValue)} onChange={(e) => set({ infiniteLastValue: e.target.value })} />
      </Item>
      <Item label="Columns" extra="startFieldName, endFieldName and valueFieldName.">
        <Input.TextArea className="ws-fb-mono" autoSize={{ minRows: 3, maxRows: 8 }} value={text(f.colConfig)} onChange={(e) => set({ colConfig: e.target.value })}
          placeholder={"{ startFieldName: 'startRange', endFieldName: 'endRange', valueFieldName: 'value' }"} />
      </Item>
      <Item label="Add button text"><Input value={text(f.addButtonText)} onChange={(e) => set({ addButtonText: e.target.value })} placeholder="Add slab" /></Item>
    </>
  ),

  splituptable: ({ f, set, tables }) => (
    <Item label="Table for the dropdown">
      <AutoComplete value={text(f.tableNameForDropdown)} options={tables.map((t) => ({ value: t }))} onChange={(v) => set({ tableNameForDropdown: v })}
        filterOption={(input, o) => o.value.toLowerCase().includes(input.toLowerCase())} />
    </Item>
  ),

  codeEditor: ({ f, set }) => (
    <Item label="Language">
      <Select value={f.codeEditorLanguage || undefined} onChange={(v) => set({ codeEditorLanguage: v })} options={CODE_LANGUAGES.map((l) => ({ label: l, value: l }))} placeholder="javascript" />
    </Item>
  ),

  weeklyOffTable: ({ f, set }) => (
    <Toggles>
      <SwitchRow label="Show a dropdown in each row" checked={f.needDropdownInTable} onChange={(v) => set({ needDropdownInTable: v })} />
    </Toggles>
  ),

  yearRange: ({ f, set }) => (
    <Item label="Pick by">
      <Segmented block value={f.rangeType || 'year'} options={RANGE_TYPES} onChange={(v) => set({ rangeType: v })} />
    </Item>
  ),
};

export default function OptionEditor({ kind, field, set, tables }) {
  const Editor = EDITORS[kind];
  if (!Editor) return null;
  return <Editor f={field} set={set} tables={tables} />;
}
