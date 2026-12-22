import { App, Button, Card, Form, Input, Modal, Segmented, Space, Table, Tag } from 'antd';
import { useState } from 'react';
import { TbAlertOctagon, TbCheck, TbMapPin, TbPhone } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import { ROLE_LABEL } from '@/config/constants';
import { apiError, dateTime, fromNow } from '@/utils/format';
import { useResolveSosMutation, useSosAlertsQuery } from '../api/adminApi';

export default function AdminSos() {
  const [status, setStatus] = useState('OPEN');
  const [page, setPage] = useState(1);
  const { data, isFetching } = useSosAlertsQuery({ status: status === 'ALL' ? undefined : status, page, limit: 15 }, { pollingInterval: 20000 });
  const [resolve, { isLoading }] = useResolveSosMutation();
  const [target, setTarget] = useState(null);
  const { message } = App.useApp();

  const columns = [
    {
      title: 'Alert',
      key: 'a',
      render: (_, s) => (
        <div>
          <Space size={6}>
            <Tag color={s.status === 'OPEN' ? 'red' : 'green'}>{s.status}</Tag>
            <Link to={`/admin/bookings/${s.bookingId}`} className="rm-strong">
              #{s.booking?.code}
            </Link>
          </Space>
          <div className="rm-muted rm-text-xs">
            {dateTime(s.createdAt)} · {fromNow(s.createdAt)}
          </div>
          {s.note && <div className="rm-text-sm">“{s.note}”</div>}
        </div>
      ),
    },
    {
      title: 'Raised by',
      key: 'u',
      render: (_, s) => (
        <div>
          <div className="rm-strong">
            {s.raisedBy?.name} <Tag bordered={false}>{ROLE_LABEL[s.raisedBy?.role]}</Tag>
          </div>
          {s.raisedBy?.phone && (
            <a href={`tel:+91${s.raisedBy.phone}`}>
              <TbPhone /> +91 {s.raisedBy.phone}
            </a>
          )}
          {s.raisedBy?.emergencyContactPhone && (
            <div className="rm-muted rm-text-xs">
              Emergency: {s.raisedBy.emergencyContactName} · <a href={`tel:+91${s.raisedBy.emergencyContactPhone}`}>+91 {s.raisedBy.emergencyContactPhone}</a>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Location',
      key: 'l',
      responsive: ['md'],
      render: (_, s) => {
        const lat = s.latitude ?? s.booking?.latitude;
        const lng = s.longitude ?? s.booking?.longitude;
        return lat ? (
          <a href={`https://www.google.com/maps?q=${lat},${lng}`} target="_blank" rel="noreferrer">
            <TbMapPin /> Open map
          </a>
        ) : (
          '—'
        );
      },
    },
    {
      title: '',
      key: 'act',
      align: 'right',
      render: (_, s) =>
        s.status === 'OPEN' ? (
          <Button type="primary" icon={<TbCheck />} onClick={() => setTarget(s)}>
            Resolve
          </Button>
        ) : (
          <span className="rm-muted rm-text-xs">{s.resolutionNote}</span>
        ),
    },
  ];

  return (
    <div className="rm-page">
      <PageHeader icon={<TbAlertOctagon />} title="SOS alerts" subtitle="Call the person immediately. Use the emergency contact if they don’t answer. Dial 112 if needed." />
      <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
        <div className="rm-toolbar">
          <Segmented
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            options={[
              { value: 'OPEN', label: 'Open' },
              { value: 'RESOLVED', label: 'Resolved' },
              { value: 'ALL', label: 'All' },
            ]}
          />
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data?.items ?? []}
          loading={isFetching}
          rowClassName={(s) => (s.status === 'OPEN' ? 'rm-row-alert' : '')}
          pagination={{ current: page, pageSize: 15, total: data?.total ?? 0, onChange: setPage, hideOnSinglePage: true }}
          locale={{ emptyText: 'No SOS alerts' }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
      <Modal
        open={!!target}
        title={`Resolve SOS · #${target?.booking?.code}`}
        okText="Mark resolved"
        onCancel={() => setTarget(null)}
        okButtonProps={{ htmlType: 'submit', form: 'rm-sos-form', loading: isLoading }}
        destroyOnHidden
      >
        <Form
          id="rm-sos-form"
          layout="vertical"
          onFinish={async ({ resolutionNote }) => {
            try {
              await resolve({ id: target.id, resolutionNote: resolutionNote.trim() }).unwrap();
              message.success('SOS resolved');
              setTarget(null);
            } catch (e) {
              message.error(apiError(e));
            }
          }}
        >
          <Form.Item name="resolutionNote" label="What was done?" rules={[{ required: true, whitespace: true, message: 'Add a note' }, { min: 5, max: 500, message: '5–500 characters' }]}>
            <Input.TextArea rows={3} maxLength={500} showCount placeholder="E.g. Called customer, issue was a dispute on price. Resolved." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
