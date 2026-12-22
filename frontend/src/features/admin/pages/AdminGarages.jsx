import { App, Card, Input, Segmented, Switch, Table, Tag } from 'antd';
import { useState } from 'react';
import { TbBuildingStore, TbSearch } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import { VEHICLE_LABEL } from '@/config/constants';
import { useDebounce } from '@/hooks/useDebounce';
import { apiError, money } from '@/utils/format';
import { useAdminGaragesQuery, useVerifyGarageMutation } from '../api/adminApi';

export default function AdminGarages() {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim(), 400);
  const { data, isFetching } = useAdminGaragesQuery({ page, limit: 15, search: q || undefined, isVerified: filter === 'ALL' ? undefined : filter === 'VERIFIED' });
  const [verify] = useVerifyGarageMutation();
  const { message } = App.useApp();

  const columns = [
    {
      title: 'Garage',
      key: 'g',
      render: (_, g) => (
        <div>
          <div className="rm-strong">{g.name}</div>
          <div className="rm-muted rm-text-xs">
            {g.city} · +91 {g.phone}
          </div>
        </div>
      ),
    },
    { title: 'Owner', key: 'o', responsive: ['md'], render: (_, g) => g.owner?.name ?? '—' },
    { title: 'Vehicles', key: 'v', responsive: ['lg'], render: (_, g) => g.vehicleTypes.map((v) => <Tag key={v} bordered={false}>{VEHICLE_LABEL[v]}</Tag>) },
    { title: 'GSTIN', dataIndex: 'gstNumber', key: 'gst', responsive: ['lg'], render: (v) => v ?? '—' },
    { title: 'Wallet', dataIndex: 'walletBalance', key: 'w', responsive: ['md'], render: (w) => <span className={w < 0 ? 'rm-text-danger' : ''}>{money(w)}</span> },
    { title: 'Status', key: 's', render: (_, g) => (g.isActive ? <Tag color="green">Active</Tag> : <Tag>Paused</Tag>) },
    {
      title: 'Verified',
      key: 'ver',
      align: 'right',
      render: (_, g) => (
        <Switch
          checked={g.isVerified}
          onChange={async (isVerified) => {
            try {
              await verify({ id: g.id, isVerified }).unwrap();
              message.success(isVerified ? 'Garage verified' : 'Verification removed');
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
      <PageHeader icon={<TbBuildingStore />} title="Garages" subtitle="Verify garages after checking documents and location." />
      <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
        <div className="rm-toolbar">
          <Input allowClear prefix={<TbSearch />} placeholder="Search name or city" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="rm-toolbar__search" />
          <Segmented
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setPage(1);
            }}
            options={[
              { value: 'ALL', label: 'All' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'VERIFIED', label: 'Verified' },
            ]}
          />
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data?.items ?? []}
          loading={isFetching}
          pagination={{ current: page, pageSize: 15, total: data?.total ?? 0, onChange: setPage, hideOnSinglePage: true }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
}
