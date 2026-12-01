/* Right pane when a field is selected: Basics / Options / Who sees it / Rules. */
import { useMemo, useState } from 'react';
import { Form, Input, InputNumber, Segmented, Select, Tabs } from 'antd';
import { Icon } from '../../shared/icons';
import { RELATIONS, hasOptions, joinList, splitList, typeMeta } from './fieldTypes';
import OptionEditor from './OptionEditors';
import { IconButton, Note, Subhead, SwitchRow, Toggles } from './controls';

const Item = Form.Item;
const text = (v) => (v == null ? '' : String(v));

function RegexTester({ pattern }) {
  const [sample, setSample] = useState('');
  let result = null;
  if (pattern && sample) {
    try {
      result = new RegExp(pattern).test(sample) ? 'ok' : 'bad';
    } catch {
      result = 'invalid';
    }
  } else if (pattern) {
    try { new RegExp(pattern); } catch { result = 'invalid'; }
  }
  return (
    <>
      <Input data-native-undo value={sample} onChange={(e) => setSample(e.target.value)} placeholder="Type a value to test" aria-label="Test value" />
      {result === 'ok' && <div className="ws-fb-regex-result is-ok"><Icon name="success" size={14} /> This value is accepted</div>}
      {result === 'bad' && <div className="ws-fb-regex-result is-bad"><Icon name="error" size={14} /> This value is rejected</div>}
      {result === 'invalid' && <div className="ws-fb-regex-result is-bad"><Icon name="error" size={14} /> The pattern is not valid</div>}
      {!result && <div className="ws-fb-regex-result is-muted">{pattern ? 'Type a value to see if it passes.' : 'No pattern: any value is accepted.'}</div>}
    </>
  );
}

function Basics({ field, set, onLabel, problem, isFresh, sectionOptions, sectionValue, onSection }) {
  return (
    <>
      <Item label="Label">
        <Input value={text(field.label)} onChange={(e) => onLabel(e.target.value)} placeholder="Leave type" />
      </Item>
      <Item
        label="Key"
        validateStatus={problem ? 'error' : undefined}
        help={problem === 'Duplicate key' ? 'Another field already uses this key.' : problem === 'No key' ? 'Add a key.' : undefined}
        extra={isFresh ? 'Made from the label. Used to store the value.' : undefined}
      >
        <Input className="ws-fb-mono" value={text(field.key)} onChange={(e) => set({ key: e.target.value.replace(/\s+/g, '') })} placeholder="leaveType" />
      </Item>
      {!isFresh && <Note>Saved records store their value under this key. Changing it hides those values.</Note>}
      <Item label="Placeholder"><Input value={text(field.placeholder)} onChange={(e) => set({ placeholder: e.target.value })} placeholder="Shown inside the empty box" /></Item>
      <Item label="Help text" extra="Shown as an info icon next to the label.">
        <Input value={text(field.tooltip)} onChange={(e) => set({ tooltip: e.target.value })} />
      </Item>
      <Item label="Default value"><Input value={text(field.defaultValue)} onChange={(e) => set({ defaultValue: e.target.value })} /></Item>
      {sectionOptions.length > 1 && (
        <Item label="Section">
          <Select value={sectionValue} options={sectionOptions} onChange={onSection} />
        </Item>
      )}
      <Toggles>
        <SwitchRow label="Required" hint="The form can't be submitted without it." checked={field.required} onChange={(v) => set({ required: v })} />
        <SwitchRow label="Full width" hint="Spans both columns." checked={field.fullWidthField} onChange={(v) => set({ fullWidthField: v })} />
      </Toggles>
    </>
  );
}

function Visibility({ field, set, roles, otherKeys }) {
  const pin = field.tablePinnedLeft ? 'left' : field.tablePinnedRight ? 'right' : 'none';
  const showWhen = field.fieldRelationshipVisibility && field.fieldRelationshipVisibility !== 'default' ? field.fieldRelationshipVisibility : undefined;
  const values = splitList(field.valueRelationshipVisibility);
  return (
    <>
      <Subhead>On the form</Subhead>
      <Toggles>
        <SwitchRow label="Show on the form" checked={field.formView} onChange={(v) => set({ formView: v })} />
        <SwitchRow label="Only when editing a saved record" hint="Hidden while the record is being created." checked={field.formViewOnlyOnUpdate} onChange={(v) => set({ formViewOnlyOnUpdate: v })} />
        <SwitchRow label="Only the record's owner sees it" checked={field.onlyVisibleToSelf} onChange={(v) => set({ onlyVisibleToSelf: v })} />
        <SwitchRow label="Visible" hint="Turn off to keep the field but hide it everywhere." checked={field.visibility} onChange={(v) => set({ visibility: v })} />
      </Toggles>

      <Subhead>In the list</Subhead>
      <Toggles>
        <SwitchRow label="Show as a column" checked={field.tableView} onChange={(v) => set({ tableView: v })} />
      </Toggles>
      <Item label="Keep the column in view">
        <Segmented
          block
          value={pin}
          disabled={!field.tableView}
          onChange={(v) => set({ tablePinnedLeft: v === 'left', tablePinnedRight: v === 'right' })}
          options={[{ label: 'Scrolls', value: 'none' }, { label: 'Pin left', value: 'left' }, { label: 'Pin right', value: 'right' }]}
        />
      </Item>

      <Subhead>Roles</Subhead>
      <Item label="Who can see it" extra="Leave empty for everyone.">
        <Select mode="tags" allowClear value={field.rolesToVisible || []} onChange={(v) => set({ rolesToVisible: v })} placeholder="Everyone (type a role name, press Enter)" tokenSeparators={[',']} open={false} />
      </Item>
      <Item label="Who can change it" extra="Leave empty for everyone. Others see it read-only.">
        <Select mode="tags" allowClear value={field.rolesToEdit || []} onChange={(v) => set({ rolesToEdit: v })} placeholder="Everyone (type a role name, press Enter)" tokenSeparators={[',']} open={false} />
      </Item>
      <Item label="Statuses" extra="Master records only: show the field at these statuses.">
        <Select mode="tags" allowClear value={field.statusToVisible || []} onChange={(v) => set({ statusToVisible: v })} placeholder="Any status" tokenSeparators={[',']} open={false} />
      </Item>

      <Subhead>Show only when</Subhead>
      <Item label="This field">
        <Select allowClear showSearch value={showWhen} options={otherKeys} placeholder="Always show" optionFilterProp="label"
          onChange={(v) => set({ fieldRelationshipVisibility: v || '' })} />
      </Item>
      <Item label="has one of these values" extra="Type a value and press Enter.">
        <Select mode="tags" value={values} disabled={!showWhen} tokenSeparators={[',']} open={false}
          onChange={(v) => set({ valueRelationshipVisibility: joinList(v) })} placeholder="e.g. Sick Leave" />
      </Item>
      <Item label="Required when it has" extra="Pick from the values above.">
        <Select mode="multiple" value={splitList(field.valueRelationshipMandatoryVisibility)} disabled={!showWhen || !values.length}
          options={values.map((v) => ({ label: v, value: v }))}
          onChange={(v) => set({ valueRelationshipMandatoryVisibility: joinList(v) })} placeholder="Never required" />
      </Item>
    </>
  );
}

function Rules({ field, set, otherKeys }) {
  return (
    <>
      <Subhead>Validation</Subhead>
      <Item label="Pattern (regular expression)">
        <Input className="ws-fb-mono" value={text(field.regex)} onChange={(e) => set({ regex: e.target.value })} placeholder="^[A-Z]{3}[0-9]{4}$" />
      </Item>
      <div style={{ marginTop: -6, marginBottom: 14 }}><RegexTester pattern={text(field.regex)} /></div>
      <Toggles>
        <SwitchRow label="No duplicates" hint="Two records can't have the same value." checked={field.unique} onChange={(v) => set({ unique: v })} />
      </Toggles>
      <Item label="Most items allowed" extra="For uploads and multi-selects.">
        <InputNumber style={{ width: '100%' }} min={1} value={field.maxCount ?? null} onChange={(v) => set({ maxCount: v })} />
      </Item>

      <Subhead>Compare with another field</Subhead>
      <div className="ws-fb-sentence" style={{ marginBottom: 10 }}>Value must be</div>
      <Item>
        <Select allowClear value={field.relation || undefined} options={RELATIONS} onChange={(v) => set({ relation: v || '' })} placeholder="No comparison" />
      </Item>
      <Item>
        <Select allowClear showSearch value={field.relativeField || undefined} options={otherKeys} optionFilterProp="label"
          onChange={(v) => set({ relativeField: v || '' })} placeholder="Choose a field" disabled={!field.relation} />
      </Item>
      <Item label="Message when it isn't">
        <Input value={text(field.relativeFieldErrorText)} onChange={(e) => set({ relativeFieldErrorText: e.target.value })} placeholder="End date must be after start date" disabled={!field.relation} />
      </Item>

      <Subhead>Editing</Subhead>
      <Toggles>
        <SwitchRow label="Read-only" checked={field.disabled} onChange={(v) => set({ disabled: v })} />
        <SwitchRow label="Lock once filled" hint="Can be set once, then can't be changed." checked={field.disabledAfterFilled} onChange={(v) => set({ disabledAfterFilled: v })} />
        <SwitchRow label="Read-only when editing a saved record" checked={field.viewOnlyOnUpdate} onChange={(v) => set({ viewOnlyOnUpdate: v })} />
        <SwitchRow label="Read-only, filled with the default" checked={field.disabledWithDefaultValue} onChange={(v) => set({ disabledWithDefaultValue: v })} />
        <SwitchRow label="Work out the default with a script" hint="The default value runs as JavaScript, like new Date().getFullYear()." checked={field.fillDefaultValue} onChange={(v) => set({ fillDefaultValue: v })} />
      </Toggles>

      <Subhead>Data</Subhead>
      <Toggles>
        <SwitchRow label="Capital letters only" checked={field.allowOnlyCaps} onChange={(v) => set({ allowOnlyCaps: v })} />
        <SwitchRow label="Sensitive" hint="Stored encrypted." checked={field.encrypt} onChange={(v) => set({ encrypt: v })} />
      </Toggles>
    </>
  );
}

export default function Inspector({
  item, problem, isFresh, roles, tables, allFields, sectionOptions, sectionValue,
  tab, onTab, onChange, onLabel, onSection, onDuplicate, onDelete,
}) {
  const { uid, field } = item;
  const meta = typeMeta(field.type);
  const set = (patch) => onChange(uid, patch);
  const otherKeys = useMemo(
    () => allFields.filter((f) => f.uid !== uid && f.field.key).map((f) => ({ label: `${f.field.label || f.field.key} (${f.field.key})`, value: f.field.key })),
    [allFields, uid],
  );
  const withOptions = hasOptions(field.type);
  const active = tab === 'options' && !withOptions ? 'basics' : tab;

  const body = {
    basics: <Basics field={field} set={set} onLabel={(v) => onLabel(uid, v)} problem={problem} isFresh={isFresh} sectionOptions={sectionOptions} sectionValue={sectionValue} onSection={(v) => onSection(uid, v)} />,
    options: withOptions ? <OptionEditor kind={meta.options} field={field} set={set} tables={tables} /> : null,
    visibility: <Visibility field={field} set={set} roles={roles} otherKeys={otherKeys} />,
    rules: <Rules field={field} set={set} otherKeys={otherKeys} />,
  }[active];

  const items = [
    { key: 'basics', label: 'Basics' },
    withOptions && { key: 'options', label: 'Options' },
    { key: 'visibility', label: 'Who sees it' },
    { key: 'rules', label: 'Rules' },
  ].filter(Boolean);

  return (
    <div className="ws-fb-insp">
      <div className="ws-fb-insp__top">
        <div className="ws-fb-insp__head">
          <span className="ws-fb-icon ws-fb-icon--lg"><Icon icon={meta.icon} size={18} /></span>
          <div className="ws-fb-insp__titles">
            <h2 className="ws-fb-insp__title">{field.label || 'Untitled field'}</h2>
            <span className="ws-fb-insp__sub">{meta.label}</span>
          </div>
          <IconButton title="Duplicate (Ctrl+D)" onClick={() => onDuplicate(uid)}><Icon name="duplicate" size={16} /></IconButton>
          <IconButton title="Delete (Del)" danger onClick={() => onDelete(uid)}><Icon name="delete" size={16} /></IconButton>
        </div>
        <Tabs className="ws-fb-tabs" size="small" activeKey={active} onChange={onTab} items={items} animated={{ inkBar: true, tabPane: false }} />
      </div>
      <Form layout="vertical" className="ws-fb-insp__body" requiredMark={false} component="div">
        {body}
      </Form>
    </div>
  );
}
