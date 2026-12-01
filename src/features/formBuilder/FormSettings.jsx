/* Right pane when no field is selected: form-wide settings and scripts. */
import { useState } from 'react';
import { Button, Form, Input, Modal } from 'antd';
import { Icon } from '../../shared/icons';
import { Note, Subhead, SwitchRow, Toggles } from './controls';

const Item = Form.Item;
const text = (v) => (v == null ? '' : String(v));

const SCRIPTS = [
  { key: 'onLoadScript', label: 'When the form opens', hint: 'On load script', language: 'javascript' },
  { key: 'clientScript', label: 'When a value changes', hint: 'On change script', language: 'javascript' },
  { key: 'onSubmitScript', label: 'Before the form is saved', hint: 'On submit script', language: 'javascript' },
];
const ADVANCED = [
  { key: 'relatedList', label: 'Related lists', hint: 'Which linked records to list', language: 'javascript' },
  { key: 'relatedLinks', label: 'Related links', hint: 'Shortcut links on a saved record (JSON)', language: 'javascript' },
];

const linesOf = (v) => {
  const s = text(v).trim();
  return s ? `${s.split('\n').length} line${s.split('\n').length === 1 ? '' : 's'}` : 'Empty';
};

function ScriptRow({ def, value, onEdit }) {
  return (
    <div className="ws-fb-toggle">
      <span className="ws-fb-toggle__text">
        <span className="ws-fb-toggle__label">{def.label}</span>
        <span className="ws-fb-toggle__hint">{def.hint} · {linesOf(value)}</span>
      </span>
      <Button size="small" icon={<Icon name="code" size={14} />} onClick={() => onEdit(def)}>Edit</Button>
    </div>
  );
}

export default function FormSettings({ settings, onSet, isUpdate, onTableName }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');

  const openEditor = (def) => { setDraft(text(settings[def.key])); setEditing(def); };
  const apply = () => {
    if (draft !== text(settings[editing.key])) onSet(editing.key, draft);
    setEditing(null);
  };

  return (
    <div className="ws-fb-insp">
      <div className="ws-fb-insp__head">
        <span className="ws-fb-icon ws-fb-icon--lg"><Icon name="settings" size={18} /></span>
        <div className="ws-fb-insp__titles">
          <h2 className="ws-fb-insp__title">Form settings</h2>
          <span className="ws-fb-insp__sub">Select a field on the form to edit it.</span>
        </div>
      </div>
      <Form layout="vertical" className="ws-fb-insp__body" requiredMark={false} component="div" style={{ borderTop: '1px solid var(--ee-border)' }}>
        <Subhead>Table</Subhead>
        {isUpdate ? (
          <Note>Records are stored in <b className="ws-fb-mono">{settings.tableName}</b>. The table name can't change after the form is created.</Note>
        ) : (
          <Item label="Table name" extra="Made from the form name. Lowercase letters and numbers; can't change later.">
            <Input className="ws-fb-mono" value={text(settings.tableName)} onChange={(e) => onTableName(e.target.value)} placeholder="expenseclaims" />
          </Item>
        )}

        <Subhead>Records</Subhead>
        <Toggles>
          <SwitchRow label="Allow new records" hint="Shows the New button on the list." checked={settings.canCreate} onChange={(v) => onSet('canCreate', v)} />
          <SwitchRow label="Bulk upload" hint="Add many records from a spreadsheet." checked={settings.canBulkUpload} onChange={(v) => onSet('canBulkUpload', v)} />
          <SwitchRow label="Reports" hint="Records can be used in reports." checked={settings.canGenerateReports} onChange={(v) => onSet('canGenerateReports', v)} />
          <SwitchRow label="Hide the save button" hint="Records are saved by a script or a workflow step instead." checked={settings.cannotSubmitDirectly} onChange={(v) => onSet('cannotSubmitDirectly', v)} />
          <SwitchRow label="Related lists" hint="Shows linked records under a saved record." checked={settings.enableRelatedList} onChange={(v) => onSet('enableRelatedList', v)} />
        </Toggles>

        <Subhead>List page</Subhead>
        <Item label="New button label">
          <Input value={text(settings.createButtonName)} onChange={(e) => onSet('createButtonName', e.target.value)} placeholder="New" />
        </Item>
        <Item label="New button opens" extra="Leave empty to open this form.">
          <Input className="ws-fb-mono" value={text(settings.redirectUrl)} onChange={(e) => onSet('redirectUrl', e.target.value)} placeholder={`/form/${settings.tableName || 'tablename'}`} />
        </Item>

        <Subhead>Scripts</Subhead>
        <div className="ws-fb-toggles">
          {SCRIPTS.map((d) => <ScriptRow key={d.key} def={d} value={settings[d.key]} onEdit={openEditor} />)}
        </div>

        <Subhead>Related records</Subhead>
        <div className="ws-fb-toggles">
          {ADVANCED.map((d) => <ScriptRow key={d.key} def={d} value={settings[d.key]} onEdit={openEditor} />)}
        </div>
      </Form>

      <Modal
        open={!!editing}
        title={editing ? `${editing.label} · ${editing.hint}` : ''}
        width={960}
        okText="Apply"
        onOk={apply}
        onCancel={() => setEditing(null)}
        destroyOnHidden
        centered
      >
        {editing && (
          <Input.TextArea className="ws-fb-mono" value={draft} onChange={(e) => setDraft(e.target.value)} rows={18} spellCheck={false} />
        )}
      </Modal>
    </div>
  );
}
