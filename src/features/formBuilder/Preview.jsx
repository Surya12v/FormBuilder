/*
 * Preview of the unsaved form, laid out like DynamicForm (sections, two columns,
 * full-width fields). Simple antd inputs stand in for the custom widgets.
 */
import { useMemo, useState } from 'react';
import { Checkbox, Col, ColorPicker, DatePicker, Form, Input, InputNumber, Radio, Row, Segmented, Select, TimePicker, Tooltip } from 'antd';
import { Icon } from '../../shared/icons';
import { typeMeta } from './fieldTypes';
import { groupFields } from './serialize';

const opts = (list) => (Array.isArray(list) ? list : []).map((o) => ({ label: o.label || o.value, value: o.value || o.label }));

function Control({ field }) {
  const ph = field.placeholder || undefined;
  const disabled = !!(field.disabled || field.disabledWithDefaultValue);
  switch (field.type) {
    case 'textbox': return <Input placeholder={ph || field.label} disabled={disabled} />;
    case 'password': return <Input.Password placeholder={ph} disabled={disabled} />;
    case 'textarea': return <Input.TextArea rows={3} placeholder={ph} disabled={disabled} />;
    case 'number': return <InputNumber style={{ width: '100%' }} placeholder={ph} disabled={disabled} />;
    case 'date': return <DatePicker style={{ width: '100%' }} disabled={disabled} />;
    case 'datetime': return <DatePicker showTime style={{ width: '100%' }} disabled={disabled} />;
    case 'timepicker': return <TimePicker style={{ width: '100%' }} disabled={disabled} />;
    case 'yearRange': return <DatePicker.RangePicker picker={field.rangeType || 'year'} style={{ width: '100%' }} disabled={disabled} />;
    case 'checkbox': return <Checkbox disabled={disabled}>{field.placeholder || 'Yes'}</Checkbox>;
    case 'colorpicker': return <ColorPicker disabled={disabled} />;
    case 'radio': return <Radio.Group options={opts(field.options)} disabled={disabled} />;
    case 'dropdown':
      return <Select options={opts(field.options)} mode={field.allowMultipleSelectionManual ? 'multiple' : undefined} placeholder={ph || 'Select'} disabled={disabled} />;
    case 'multipleselect': return <Select mode="tags" open={false} placeholder={ph || 'Type and press Enter'} disabled={disabled} />;
    case 'reference':
    case 'multipleselectreference':
    case 'addableReference':
    case 'dropdownFromAPI':
      return (
        <Select
          mode={field.type === 'multipleselectreference' || field.allowMultipleSelection ? 'multiple' : undefined}
          placeholder={ph || (field.refTableName ? `Choose from ${field.refTableName}` : 'Select')}
          options={[]}
          notFoundContent="Records load on the real form"
          disabled={disabled}
        />
      );
    case 'rolepicker':
    case 'singlerolepicker':
    case 'permissionpicker':
      return <Select mode={field.type === 'singlerolepicker' ? undefined : 'multiple'} placeholder={ph || 'Select'} options={[]} disabled={disabled} />;
    default: {
      const meta = typeMeta(field.type);
      return <div className="ws-fb-preview__stub"><Icon icon={meta.icon} size={16} /> {meta.label} appears here</div>;
    }
  }
}

export default function Preview({ fields, sections }) {
  const [mode, setMode] = useState('create');
  const groups = useMemo(() => {
    const shown = fields.filter(({ field }) => field.formView !== false && (mode === 'update' || (!field.formViewOnlyOnUpdate && field.type !== 'autoincrement')));
    return groupFields(shown, sections).groups.filter((g) => g.items.length);
  }, [fields, sections, mode]);
  const named = groups.some((g) => g.index >= 0);

  return (
    <div className="ws-fb-preview">
      <Segmented
        value={mode}
        onChange={setMode}
        options={[{ label: 'New record', value: 'create' }, { label: 'Editing a saved record', value: 'update' }]}
        style={{ marginBottom: 12 }}
      />
      <p className="ws-fb-preview__intro">This is how the form looks with your unsaved changes. Nothing you type here is stored.</p>
      <Form layout="vertical" requiredMark>
        {groups.map((g) => (
          <div key={g.id} className="ws-fb-preview__section">
            {(named || g.index >= 0) && <h3>{g.index >= 0 ? g.name : 'Others'}</h3>}
            <Row gutter={16}>
              {g.items.map(({ uid, field }) => (
                <Col key={uid} xs={24} md={field.fullWidthField ? 24 : 12}>
                  <Form.Item
                    required={!!field.required}
                    label={(
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {field.label || field.key}
                        {field.tooltip?.trim() && <Tooltip title={field.tooltip}><span style={{ display: 'inline-flex' }}><Icon name="info" size={14} /></span></Tooltip>}
                      </span>
                    )}
                  >
                    <Control field={field} />
                  </Form.Item>
                </Col>
              ))}
            </Row>
          </div>
        ))}
        {!groups.length && <p className="ws-fb-preview__intro">No fields are shown on the form yet.</p>}
      </Form>
    </div>
  );
}
