'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Alert, App, Button, Checkbox, Col, DatePicker, Empty, Form, Input, InputNumber, Row, Select, Skeleton } from 'antd';
import dayjs from 'dayjs';
import { Icon } from '../shared/icons';
import { useSession } from '../lib/session';
import { createRecord, getFormByTable, getRecord, referenceOptions, updateRecord } from '../lib/data';
import { deserialize, groupFields } from '../features/formBuilder/serialize';
import { withoutSystem } from '../lib/formUtils';

const SIMPLE = new Set(['textbox', 'textarea', 'number', 'date', 'datetime', 'checkbox', 'dropdown', 'reference']);

const opts = (list) => (Array.isArray(list) ? list : []).map((o) => ({ label: o.label || o.value, value: o.value ?? o.label }));

function ReferenceSelect({ field, ...rest }) {
  const [options, setOptions] = useState([]);
  const [state, setState] = useState('loading');
  useEffect(() => {
    if (!field.refTableName) { setState('none'); return undefined; }
    let off = false;
    referenceOptions(String(field.refTableName).toLowerCase(), field.refLabelName, field.refValueField)
      .then((o) => { if (!off) { setOptions(o); setState('ready'); } })
      .catch(() => { if (!off) setState('error'); });
    return () => { off = true; };
  }, [field.refTableName, field.refLabelName, field.refValueField]);
  return (
    <Select
      {...rest}
      allowClear
      showSearch
      optionFilterProp="label"
      loading={state === 'loading'}
      options={options}
      placeholder={field.placeholder || (field.refTableName ? `Choose from ${field.refTableName}` : 'Select')}
      notFoundContent={state === 'error' ? 'The referenced table could not be read' : state === 'none' ? 'No table is set for this field' : 'No records'}
    />
  );
}

function Control({ field, disabled, ...rest }) {
  const ph = field.placeholder || undefined;
  switch (field.type) {
    case 'textbox': return <Input {...rest} placeholder={ph} disabled={disabled} />;
    case 'textarea': return <Input.TextArea {...rest} rows={4} placeholder={ph} disabled={disabled} />;
    case 'number': return <InputNumber {...rest} style={{ width: '100%' }} placeholder={ph} disabled={disabled} />;
    case 'date': return <DatePicker {...rest} style={{ width: '100%' }} disabled={disabled} />;
    case 'datetime': return <DatePicker {...rest} showTime style={{ width: '100%' }} disabled={disabled} />;
    case 'checkbox': return <Checkbox {...rest} disabled={disabled}>{field.placeholder || 'Yes'}</Checkbox>;
    case 'dropdown': return <Select {...rest} allowClear options={opts(field.options)} placeholder={ph || 'Select'} disabled={disabled} />;
    case 'reference': return <ReferenceSelect {...rest} field={field} disabled={disabled} />;
    default: return <Input disabled value={field.type} readOnly />;
  }
}

const toForm = (field, value) => {
  if ((field.type === 'date' || field.type === 'datetime') && value) {
    const d = dayjs(value);
    return d.isValid() ? d : null;
  }
  return value;
};
const fromForm = (field, value) => {
  if (value === undefined) return undefined;
  if (field.type === 'date') return value ? value.format('YYYY-MM-DD') : null;
  if (field.type === 'datetime') return value ? value.toDate().toISOString() : null;
  if (field.type === 'number') return value === null ? null : Number(value);
  return value;
};

function Inner() {
  const { table, id } = useParams();
  const isNew = !id;
  const router = useRouter();
  const { message } = App.useApp();
  const { ctx } = useSession();
  const [antForm] = Form.useForm();

  const [form, setForm] = useState(undefined);
  const [record, setRecord] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const f = await getFormByTable(table);
        if (off) return;
        if (!f) { setForm(null); return; }
        let rec = null;
        if (!isNew) {
          rec = await getRecord(table, id);
          if (off) return;
          if (!rec) { setError(new Error('This record was not found. It may have been deleted.')); setForm(f); return; }
        }
        setRecord(rec);
        setForm(f);
      } catch (e) {
        if (!off) { setError(e); setForm(null); }
      }
    })();
    return () => { off = true; };
  }, [table, id, isNew]);

  const { groups, named } = useMemo(() => {
    if (!form) return { groups: [], named: false };
    const doc = deserialize(form);
    const shown = doc.fields.filter(({ field }) => field.key && field.formView !== false && field.visibility !== false
      && (!isNew || (!field.formViewOnlyOnUpdate && field.type !== 'autoincrement')));
    const g = groupFields(shown, doc.settings.sections).groups.filter((x) => x.items.length);
    return { groups: g, named: g.some((x) => x.index >= 0) };
  }, [form, isNew]);

  const allFields = useMemo(() => groups.flatMap((g) => g.items.map((i) => i.field)), [groups]);

  useEffect(() => {
    if (!form) return;
    const values = {};
    allFields.forEach((f) => {
      const stored = record ? record[f.key] : (f.defaultValue !== '' && f.defaultValue != null ? f.defaultValue : undefined);
      values[f.key] = toForm(f, f.type === 'checkbox' ? !!stored : stored);
    });
    antForm.setFieldsValue(values);
  }, [form, record, allFields, antForm]);

  const submit = async (values) => {
    setSaving(true);
    try {
      const doc = isNew ? {} : withoutSystem(record);
      allFields.forEach((f) => {
        if (!SIMPLE.has(f.type) || f.disabled || f.disabledWithDefaultValue) return;
        const v = fromForm(f, values[f.key]);
        if (v !== undefined) doc[f.key] = v;
      });
      if (isNew) await createRecord(table, doc, ctx);
      else await updateRecord(table, id, doc, ctx);
      message.success(isNew ? 'Record created' : 'Record saved');
      router.push(`/t/${table}`);
    } catch (e) {
      message.error(e.message);
      setSaving(false);
    }
  };

  if (form === undefined) return <div className="ws-pf"><Skeleton active paragraph={{ rows: 8 }} /></div>;
  if (!form) {
    return (
      <div className="ws-pf">
        <Empty description={error?.message || `There is no form for the table "${table}".`}>
          <Link href="/"><Button>Back to forms</Button></Link>
        </Empty>
      </div>
    );
  }

  return (
    <div className="ws-pf ws-pf--narrow">
      <div className="ws-pc">
        <div className="ws-pagehead">
          <div>
            <Link href={`/t/${table}`} className="ws-backlink"><Icon name="back" size={14} /> {form.tableDisplayName || table}</Link>
            <h1 className="ws-page-title">{isNew ? (form.createButtonName || 'New record') : 'Edit record'}</h1>
          </div>
        </div>
        {error && <Alert type="error" showIcon message={error.message} />}
        <Form form={antForm} layout="vertical" requiredMark onFinish={submit} disabled={!!error && !isNew}>
          {groups.map((g) => (
            <section key={g.id} className="ws-section">
              {(named || g.index >= 0) && <h2 className="ws-card-title ws-section__title">{g.index >= 0 ? g.name : 'Others'}</h2>}
              <Row gutter={16}>
                {g.items.map(({ uid, field }) => {
                  const supported = SIMPLE.has(field.type);
                  const disabled = !supported || !!field.disabled || !!field.disabledWithDefaultValue;
                  return (
                    <Col key={uid} xs={24} md={field.fullWidthField || field.type === 'textarea' ? 24 : 12}>
                      <Form.Item
                        name={supported ? field.key : undefined}
                        label={field.label || field.key}
                        tooltip={field.tooltip?.trim() || undefined}
                        valuePropName={field.type === 'checkbox' ? 'checked' : 'value'}
                        rules={field.required && supported && !disabled ? [{ required: true, message: `${field.label || field.key} is required` }] : undefined}
                      >
                        <Control field={field} disabled={disabled} />
                      </Form.Item>
                    </Col>
                  );
                })}
              </Row>
            </section>
          ))}
          {!groups.length && <p className="ws-helper">This form has no fields yet. Add some in the form builder.</p>}
          <div className="ws-formbar">
            <Link href={`/t/${table}`}><Button>Cancel</Button></Link>
            <Button type="primary" htmlType="submit" loading={saving} icon={<Icon name="save" size={16} />}>Save</Button>
          </div>
        </Form>
      </div>
    </div>
  );
}

export default function RecordPage() {
  return <App><Inner /></App>;
}