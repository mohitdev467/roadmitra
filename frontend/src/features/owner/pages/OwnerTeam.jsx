import { App, Avatar, Button, Card, Col, Drawer, Empty, Form, Input, InputNumber, Popconfirm, Row, Select, Table, Tag } from 'antd';
import { useState } from 'react';
import { TbStarFilled, TbTrash, TbUserPlus, TbUsers } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import { KYC_COLOR, SKILLS, VEHICLE_LABEL, VEHICLES } from '@/config/constants';
import { apiError, fileUrl, initials } from '@/utils/format';
import { clean, digitsOnly, rules } from '@/utils/validators';
import { useAddMechanicMutation, useGarageTeamQuery, useMyGaragesQuery, useRemoveMechanicMutation } from '../api/ownerApi';

export default function OwnerTeam() {
  const { data: garages = [] } = useMyGaragesQuery();
  const [garageId, setGarageId] = useState();
  const selected = garageId ?? garages[0]?.id;
  const { data: team = [], isFetching } = useGarageTeamQuery(selected, { skip: !selected });
  const [add, { isLoading }] = useAddMechanicMutation();
  const [remove] = useRemoveMechanicMutation();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const { message } = App.useApp();

  const columns = [
    {
      title: 'Mechanic',
      key: 'name',
      render: (_, m) => (
        <div className="rm-cell-main">
          <Avatar src={fileUrl(m.user?.avatarUrl)} className="rm-avatar">
            {initials(m.user?.name)}
          </Avatar>
          <div>
            <div className="rm-strong">{m.user?.name}</div>
            <div className="rm-muted rm-text-xs">{m.user?.email}</div>
          </div>
        </div>
      ),
    },
    { title: 'Vehicles', key: 'v', responsive: ['md'], render: (_, m) => m.vehicleTypes.map((v) => <Tag key={v} bordered={false}>{VEHICLE_LABEL[v]}</Tag>) },
    {
      title: 'Status',
      key: 's',
      render: (_, m) => (m.isOnline ? <Tag color={m.isAvailable ? 'green' : 'orange'}>{m.isAvailable ? 'Online' : 'On a job'}</Tag> : <Tag>Offline</Tag>),
    },
    { title: 'KYC', key: 'k', responsive: ['sm'], render: (_, m) => <Tag color={KYC_COLOR[m.kycStatus]}>{m.kycStatus}</Tag> },
    {
      title: 'Rating',
      key: 'r',
      responsive: ['lg'],
      render: (_, m) => (
        <span>
          <TbStarFilled className="rm-star" /> {Number(m.rating).toFixed(1)} · {m.totalJobs} jobs
        </span>
      ),
    },
    {
      title: '',
      key: 'a',
      align: 'right',
      render: (_, m) => (
        <Popconfirm
          title="Remove from garage?"
          description="They become an independent mechanic."
          okButtonProps={{ danger: true }}
          onConfirm={async () => {
            try {
              await remove({ garageId: selected, mechanicUserId: m.userId }).unwrap();
              message.success('Removed');
            } catch (e) {
              message.error(apiError(e));
            }
          }}
        >
          <Button type="text" danger icon={<TbTrash />} aria-label="Remove" />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div className="rm-page">
      <PageHeader
        icon={<TbUsers />}
        title="Team"
        subtitle="Mechanics working under your garages. Their jobs settle to your garage wallet."
        extra={
          <Button type="primary" icon={<TbUserPlus />} onClick={() => setOpen(true)} disabled={!selected}>
            Add mechanic
          </Button>
        }
      />
      {garages.length === 0 ? (
        <Card className="rm-card">
          <Empty description="Add a garage first" />
        </Card>
      ) : (
        <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
          <div className="rm-toolbar">
            <Select value={selected} onChange={setGarageId} options={garages.map((g) => ({ value: g.id, label: g.name }))} className="rm-toolbar__select rm-toolbar__select--wide" />
          </div>
          <Table rowKey="id" columns={columns} dataSource={team} loading={isFetching} pagination={false} locale={{ emptyText: 'No mechanics yet' }} scroll={{ x: 'max-content' }} />
        </Card>
      )}
      <Drawer open={open} onClose={() => setOpen(false)} title="Add mechanic" width={480} destroyOnHidden>
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ vehicleTypes: ['BIKE'], experienceYears: 1 }}
          onFinish={async ({ confirmPassword, ...v }) => {
            try {
              await add({ garageId: selected, ...clean(v), email: v.email.trim().toLowerCase() }).unwrap();
              message.success('Mechanic added. Ask them to sign in and upload KYC documents.');
              form.resetFields();
              setOpen(false);
            } catch (e) {
              message.error(apiError(e));
            }
          }}
        >
          <Form.Item name="name" label="Full name" rules={rules.name}>
            <Input maxLength={120} />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="email" label="Email" rules={rules.email}>
                <Input inputMode="email" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="phone" label="Mobile" rules={rules.phone} getValueFromEvent={digitsOnly}>
                <Input maxLength={10} inputMode="numeric" addonBefore="+91" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="password" label="Temporary password" rules={rules.password}>
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="confirmPassword" label="Confirm" dependencies={['password']} rules={rules.confirmPassword()}>
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="vehicleTypes" label="Vehicles" rules={[{ required: true, message: 'Select at least one' }]}>
            <Select mode="multiple" options={VEHICLES.map((v) => ({ value: v.value, label: v.label }))} />
          </Form.Item>
          <Form.Item name="skills" label="Skills">
            <Select mode="multiple" options={SKILLS.map((s) => ({ value: s, label: s }))} />
          </Form.Item>
          <Form.Item name="experienceYears" label="Experience (years)" rules={[{ type: 'number', min: 0, max: 60 }]}>
            <InputNumber min={0} max={60} precision={0} className="rm-w-100" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={isLoading}>
            Add to team
          </Button>
        </Form>
      </Drawer>
    </div>
  );
}
