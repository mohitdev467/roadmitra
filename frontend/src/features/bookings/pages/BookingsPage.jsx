import { App, Button, Card, Input, Select, Space, Table, Typography } from 'antd';
import { useState } from 'react';
import { TbClipboardList, TbEye, TbSearch, TbX } from 'react-icons/tb';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/hooks';
import PageHeader from '@/components/common/PageHeader';
import { VehicleIcon } from '@/components/common/ServiceIcon';
import StatusTag from '@/components/common/StatusTag';
import { BOOKING_TYPE_LABEL, ROLE_HOME, STATUS_META, VEHICLE_LABEL } from '@/config/constants';
import { useDebounce } from '@/hooks/useDebounce';
import { apiError, dateTime, money } from '@/utils/format';
import { useBookingsQuery, useCancelBookingMutation } from '../api/bookingApi';

const SUBTITLE = {
  CUSTOMER: 'Every request you have made, with bills and status.',
  MECHANIC: 'Jobs you have accepted and completed.',
  GARAGE_OWNER: 'Jobs handled by your garages.',
  SUPER_ADMIN: 'All bookings across the platform.',
};

export default function BookingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { modal, message } = App.useApp();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState();
  const [type, setType] = useState();
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim(), 400);
  const { data, isFetching } = useBookingsQuery({ page, limit: 10, status, type, search: q || undefined });
  const [cancel] = useCancelBookingMutation();
  const base = ROLE_HOME[user.role];
  const isAdmin = user.role === 'SUPER_ADMIN';

  const adminCancel = (b) => {
    let reason = '';
    modal.confirm({
      title: `Cancel #${b.code}?`,
      content: <Input.TextArea rows={2} maxLength={300} placeholder="Reason (required)" onChange={(e) => (reason = e.target.value)} />,
      okButtonProps: { danger: true },
      okText: 'Cancel booking',
      onOk: async () => {
        if (reason.trim().length < 3) {
          message.error('Enter a reason (min 3 characters)');
          throw new Error('reason');
        }
        try {
          await cancel({ id: b.id, reason: reason.trim() }).unwrap();
          message.success('Booking cancelled');
        } catch (e) {
          message.error(apiError(e));
        }
      },
    });
  };

  const columns = [
    {
      title: 'Booking',
      key: 'code',
      render: (_, b) => (
        <div className="rm-cell-main">
          <span className="rm-cell-icon">
            <VehicleIcon type={b.vehicleType} />
          </span>
          <div>
            <Link to={`${base}/bookings/${b.id}`} className="rm-strong">
              #{b.code}
            </Link>
            <div className="rm-muted rm-text-xs">
              {BOOKING_TYPE_LABEL[b.type]} · {VEHICLE_LABEL[b.vehicleType]}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Service / issue',
      key: 'issue',
      ellipsis: true,
      responsive: ['md'],
      render: (_, b) => (
        <div className="rm-ellipsis">
          {b.serviceItem?.name ?? b.issueDescription}
          <div className="rm-muted rm-text-xs rm-ellipsis">{b.address}</div>
        </div>
      ),
    },
    ...(user.role === 'CUSTOMER'
      ? []
      : [{ title: 'Customer', key: 'customer', responsive: ['lg'], render: (_, b) => b.customer?.name ?? '—' }]),
    ...(user.role === 'CUSTOMER' || isAdmin
      ? [{ title: 'Mechanic', key: 'mechanic', responsive: ['lg'], render: (_, b) => b.mechanic?.name ?? <span className="rm-muted">Not assigned</span> }]
      : []),
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s) => <StatusTag status={s} /> },
    {
      title: 'Amount',
      key: 'amount',
      align: 'right',
      responsive: ['sm'],
      render: (_, b) => <span className="rm-strong">{money(b.totalAmount || b.estimatedTotal)}</span>,
    },
    { title: 'Date', dataIndex: 'createdAt', key: 'date', responsive: ['md'], render: (d, b) => dateTime(b.scheduledAt ?? d) },
    {
      title: '',
      key: 'act',
      align: 'right',
      width: isAdmin ? 110 : 60,
      render: (_, b) => (
        <Space size={4}>
          <Button type="text" icon={<TbEye />} onClick={() => navigate(`${base}/bookings/${b.id}`)} aria-label="View" />
          {isAdmin && !['PAID', 'CANCELLED', 'COMPLETED'].includes(b.status) && (
            <Button type="text" danger icon={<TbX />} onClick={() => adminCancel(b)} aria-label="Cancel" />
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="rm-page">
      <PageHeader icon={<TbClipboardList />} title="Bookings" subtitle={SUBTITLE[user.role]} />
      <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
        <div className="rm-toolbar">
          <Input
            allowClear
            prefix={<TbSearch />}
            placeholder="Search code, vehicle no. or address"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="rm-toolbar__search"
          />
          <Select
            allowClear
            placeholder="Status"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            options={Object.entries(STATUS_META).map(([value, m]) => ({ value, label: m.label }))}
            className="rm-toolbar__select"
          />
          <Select
            allowClear
            placeholder="Type"
            value={type}
            onChange={(v) => {
              setType(v);
              setPage(1);
            }}
            options={Object.entries(BOOKING_TYPE_LABEL).map(([value, label]) => ({ value, label }))}
            className="rm-toolbar__select"
          />
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data?.items ?? []}
          loading={isFetching}
          onRow={(b) => ({ onDoubleClick: () => navigate(`${base}/bookings/${b.id}`) })}
          pagination={{ current: page, pageSize: 10, total: data?.total ?? 0, onChange: setPage, showSizeChanger: false, hideOnSinglePage: true }}
          locale={{ emptyText: <Typography.Text type="secondary">No bookings found</Typography.Text> }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
}
