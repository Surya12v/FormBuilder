'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Alert, App, Button, Empty, Input, Popconfirm, Skeleton, Table } from 'antd';
import { Icon } from '../shared/icons';
import { useSession } from '../lib/session';
import { deleteRecord, getFormByTable, listRecords } from '../lib/data';
import { cellText, listFields } from '../lib/formUtils';

const PAGE_SIZE = 10;

function Inner() {
  const { table } = useParams();
  const router = useRouter();
  const { message } = App.useApp();
  const { ctx } = useSession();

  const [form, setForm] = useState(undefined);
  const [formError, setFormError] = useState(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let off = false;
    setForm(undefined);
    setFormError(null);
    getFormByTable(table).then((f) => { if (!off) setForm(f); }).catch((e) => { if (!off) { setFormError(e.message); setForm(null); } });
    return () => { off = true; };
  }, [table]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(query); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const fields = useMemo(() => listFields(form), [form]);

  useEffect(() => {
    if (!form) return undefined;
    let off = false;
    setLoading(true);
    listRecords(table, { page, pageSize: PAGE_SIZE, search, searchKeys: fields.map((f) => f.key) })
      .then((r) => { if (!off) { setRows(r.rows); setTotal(r.total); setError(null); } })
      .catch((e) => { if (!off) { setRows([]); setTotal(0); setError(e); } })
      .finally(() => { if (!off) setLoading(false); });
    return () => { off = true; };
  }, [form, table, page, search, fields, tick]);

  const remove = useCallback(async (id) => {
    try {
      await deleteRecord(table, id, ctx);
      message.success('Record deleted');
      setTick((n) => n + 1);
    } catch (e) {
      message.error(e.message);
    }
  }, [table, ctx, message]);

  if (form === undefined) return <div className="ws-pf"><Skeleton active paragraph={{ rows: 6 }} /></div>;
  if (!form) {
    return (
      <div className="ws-pf">
        <Empty description={formError || `There is no form for the table "${table}".`}>
          <Link href="/"><Button>Back to forms</Button></Link>
        </Empty>
      </div>
    );
  }

  const columns = [
    ...fields.map((f) => ({
      title: f.label || f.key,
      key: f.key,
      ellipsis: true,
      render: (_, row) => cellText(f, row[f.key]),
    })),
    {
      title: '',
      key: 'actions',
      width: 64,
      align: 'right',
      render: (_, row) => (
        <Popconfirm
          title="Delete this record?"
          description="It is hidden from the list. It is not erased."
          okText="Delete"
          okButtonProps={{ danger: true }}
          onConfirm={(e) => { e?.stopPropagation(); return remove(row._id); }}
          onCancel={(e) => e?.stopPropagation()}
        >
          <Button type="text" danger aria-label="Delete record" icon={<Icon name="delete" size={16} />} onClick={(e) => e.stopPropagation()} />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div className="ws-pf">
      <div className="ws-pc">
        <div className="ws-pagehead">
          <div>
            <h1 className="ws-page-title">{form.tableDisplayName || table}</h1>
            <p className="ws-helper">{total} {total === 1 ? 'record' : 'records'}</p>
          </div>
          <Link href={`/t/${table}/new`}><Button type="primary" icon={<Icon name="add" size={16} />}>{form.createButtonName || 'New'}</Button></Link>
        </div>
        <div className="ws-filters">
          <Input allowClear value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" prefix={<Icon name="search" size={16} />} aria-label="Search records" />
        </div>
        {error && (
          <Alert
            type="error"
            showIcon
            message="Records could not be loaded"
            description={error.message}
          />
        )}
        <Table
          rowKey="_id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          onRow={(row) => ({ onClick: () => router.push(`/t/${table}/${row._id}`), className: 'ws-row-link' })}
          pagination={{ current: page, pageSize: PAGE_SIZE, total, showSizeChanger: false, hideOnSinglePage: true, onChange: setPage }}
          locale={{ emptyText: search ? 'No records match your search.' : 'No records yet.' }}
          scroll={{ x: 'max-content' }}
        />
      </div>
    </div>
  );
}

export default function TablePage() {
  return <App><Inner /></App>;
}