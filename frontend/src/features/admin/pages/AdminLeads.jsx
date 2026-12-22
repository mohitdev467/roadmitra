import { App, Card, Input, Segmented, Select, Table, Tag } from 'antd';
import { useState } from 'react';
import { TbBriefcase, TbMail, TbPhone, TbSearch } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import { VEHICLE_LABEL } from '@/config/constants';
import { useDebounce } from '@/hooks/useDebounce';
import { apiError, dateTime } from '@/utils/format';
import { useLeadsQuery, useUpdateLeadMutation } from '../api/adminApi';

const STATUS = [
  { value: 'NEW', label: 'New', color: 'orange' },
  { value: 'CONTACTED', label: 'Contacted', color: 'blue' },
  { value: 'CLOSED', label: 'Closed', color: 'default' },
];

export default function AdminLeads() {
  const [status, setStatus] = useState('NEW');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim(), 400);
  const { data, isFetching } = useLeadsQuery({ page, limit: 15, status: status === 'ALL' ? undefined : status, search: q || undefined });
  const [update] = useUpdateLeadMutation();
  const { message } = App.useApp();

  const columns = [
    {
      title: 'Company',
      key: 'c',
      render: (_, l) => (
        <div>
          <div className="rm-strong">{l.company}</div>
          <div className="rm-muted rm-text-xs">
            {l.city} · {dateTime(l.createdAt)}
          </div>
        </div>
      ),
    },
    {
      title: 'Contact',
      key: 'p',
      render: (_, l) => (
        <div className="rm-text-sm">
          <div className="rm-strong">{l.name}</div>
          <a href={`tel:+91${l.phone}`}>
            <TbPhone /> {l.phone}
          </a>{' '}
          ·{' '}
          <a href={`mailto:${l.email}`}>
            <TbMail /> email
          </a>
        </div>
      ),
    },
    {
      title: 'Fleet',
      key: 'f',
      render: (_, l) => (
        <div>
          <strong>{l.fleetSize}</strong> vehicles
          <div>
            {l.vehicleTypes.map((v) => (
              <Tag key={v} bordered={false}>
                {VEHICLE_LABEL[v] ?? v}
              </Tag>
            ))}
          </div>
        </div>
      ),
    },
    { title: 'Message', dataIndex: 'message', key: 'm', responsive: ['lg'], ellipsis: true, render: (m) => m ?? '—' },
    {
      title: 'Status',
      key: 's',
      align: 'right',
      render: (_, l) => (
        <Select
          value={l.status}
          size="small"
          className="rm-w-130"
          options={STATUS}
          onChange={async (s) => {
            try {
              await update({ id: l.id, status: s }).unwrap();
              message.success('Lead updated');
            } catch (e) {
              message.error(apiError(e));
            }
          }}
        />
      ),
    },
  ];

  return (
    <div className="rm-page">
      <PageHeader icon={<TbBriefcase />} title="B2B fleet leads" subtitle="Enquiries from logistics, delivery and cab fleets via the landing page." />
      <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
        <div className="rm-toolbar">
          <Input allowClear prefix={<TbSearch />} placeholder="Search company, name or city" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="rm-toolbar__search" />
          <Segmented
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            options={[...STATUS.map(({ value, label }) => ({ value, label })), { value: 'ALL', label: 'All' }]}
          />
        </div>
        <Table rowKey="id" columns={columns} dataSource={data?.items ?? []} loading={isFetching} pagination={{ current: page, pageSize: 15, total: data?.total ?? 0, onChange: setPage, hideOnSinglePage: true }} scroll={{ x: 'max-content' }} />
      </Card>
    </div>
  );
}
