'use client';

import Link from 'next/link';
import { Alert, Button, Table } from 'antd';
import { Icon } from '../shared/icons';
import { useSession } from '../lib/session';

const when = (v) => {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
};

export default function FormsHome() {
  const { forms, formsError, reloadForms } = useSession();

  const columns = [
    {
      title: 'Form',
      key: 'name',
      render: (_, f) => (
        <div className="ws-cell">
          <Link href={`/forms/${f._id}`} className="ws-cell__title">{f.tableDisplayName || f.tableName || 'Untitled form'}</Link>
          <code className="ws-helper">{f.tableName}</code>
        </div>
      ),
    },
    { title: 'Fields', key: 'fields', width: 100, render: (_, f) => <span className="ws-num">{Array.isArray(f.fields) ? f.fields.length : 0}</span> },
    { title: 'Updated', key: 'updated', width: 160, render: (_, f) => <span className="ws-num">{when(f.updated_at)}</span> },
    {
      title: '',
      key: 'actions',
      width: 230,
      align: 'right',
      render: (_, f) => (
        <span className="ws-actions">
          <Link href={`/forms/${f._id}`}><Button size="small" icon={<Icon name="edit" size={14} />}>Edit</Button></Link>
          <Link href={`/t/${f.tableName}`}><Button size="small" icon={<Icon name="table" size={14} />}>Open table</Button></Link>
        </span>
      ),
    },
  ];

  return (
    <div className="ws-pf">
      <div className="ws-pc">
        <div className="ws-pagehead">
          <div>
            <h1 className="ws-page-title">Forms</h1>
            <p className="ws-helper">Each form describes one table: its fields and how a record is entered.</p>
          </div>
          <Link href="/forms/new"><Button type="primary" icon={<Icon name="add" size={16} />}>New form</Button></Link>
        </div>
        {formsError && (
          <Alert type="error" showIcon message="Forms could not be loaded" description={formsError}
            action={<Button size="small" onClick={reloadForms}>Try again</Button>} />
        )}
        <Table
          rowKey="_id"
          columns={columns}
          dataSource={forms}
          pagination={forms.length > 10 ? { pageSize: 10, showSizeChanger: false } : false}
          locale={{ emptyText: 'No forms yet. Create one with New form.' }}
        />
      </div>
    </div>
  );
}