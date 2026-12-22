import { App, Avatar, Card, Input, Select, Switch, Table, Tag } from 'antd';
import { useState } from 'react';
import { TbSearch, TbUsers } from 'react-icons/tb';
import { useAuth } from '@/app/hooks';
import PageHeader from '@/components/common/PageHeader';
import { ROLE_COLOR, ROLE_LABEL } from '@/config/constants';
import { useDebounce } from '@/hooks/useDebounce';
import { apiError, dateOnly, fileUrl, initials, money } from '@/utils/format';
import { useSetUserStatusMutation, useUsersQuery } from '../api/adminApi';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [page, setPage] = useState(1);
  const [role, setRole] = useState();
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim(), 400);
  const { data, isFetching } = useUsersQuery({ page, limit: 15, role, search: q || undefined });
  const [setStatus] = useSetUserStatusMutation();
  const { message } = App.useApp();

  const columns = [
    {
      title: 'User',
      key: 'u',
      render: (_, u) => (
        <div className="rm-cell-main">
          <Avatar src={fileUrl(u.avatarUrl)} className="rm-avatar">
            {initials(u.name)}
          </Avatar>
          <div>
            <div className="rm-strong">{u.name}</div>
            <div className="rm-muted rm-text-xs">{u.email}</div>
          </div>
        </div>
      ),
    },
    { title: 'Phone', dataIndex: 'phone', key: 'p', responsive: ['md'], render: (p) => (p ? `+91 ${p}` : '—') },
    { title: 'Role', dataIndex: 'role', key: 'r', render: (r) => <Tag color={ROLE_COLOR[r]}>{ROLE_LABEL[r]}</Tag> },
    {
      title: 'Email',
      dataIndex: 'isEmailVerified',
      key: 'v',
      responsive: ['lg'],
      render: (v) => (v ? <Tag color="green">Verified</Tag> : <Tag color="gold">Unverified</Tag>),
    },
    { title: 'Dues', dataIndex: 'pendingDues', key: 'd', responsive: ['lg'], render: (d) => (d > 0 ? <span className="rm-text-danger">{money(d)}</span> : '—') },
    { title: 'Joined', dataIndex: 'createdAt', key: 'c', responsive: ['md'], render: dateOnly },
    {
      title: 'Active',
      key: 'a',
      align: 'right',
      render: (_, u) => (
        <Switch
          checked={u.isActive}
          disabled={u.id === me.id}
          onChange={async (isActive) => {
            try {
              await setStatus({ id: u.id, isActive }).unwrap();
              message.success(isActive ? 'User activated' : 'User blocked and signed out');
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
      <PageHeader icon={<TbUsers />} title="Users" subtitle="Block abusive accounts. Blocking signs the user out everywhere." />
      <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
        <div className="rm-toolbar">
          <Input
            allowClear
            prefix={<TbSearch />}
            placeholder="Search name, email or phone"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="rm-toolbar__search"
          />
          <Select
            allowClear
            placeholder="Role"
            value={role}
            onChange={(v) => {
              setRole(v);
              setPage(1);
            }}
            options={Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }))}
            className="rm-toolbar__select"
          />
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data?.items ?? []}
          loading={isFetching}
          pagination={{ current: page, pageSize: 15, total: data?.total ?? 0, onChange: setPage, showSizeChanger: false, hideOnSinglePage: true }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
}
