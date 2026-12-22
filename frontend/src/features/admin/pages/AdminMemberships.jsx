import { App, Button, Card, Col, Drawer, Form, Input, InputNumber, Row, Select, Switch, Table, Tabs, Tag } from 'antd';
import { useState } from 'react';
import { TbCrown, TbEdit, TbPlus, TbSearch } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import { VEHICLE_LABEL, VEHICLES } from '@/config/constants';
import { useDebounce } from '@/hooks/useDebounce';
import { apiError, dateOnly, moneyWhole } from '@/utils/format';
import { useAllPlansQuery, useCreatePlanMutation, useMembershipsQuery, useUpdatePlanMutation } from '../api/adminApi';

function PlanForm({ plan, onDone }) {
  const [create, { isLoading: c }] = useCreatePlanMutation();
  const [update, { isLoading: u }] = useUpdatePlanMutation();
  const { message } = App.useApp();
  return (
    <Form
      layout="vertical"
      requiredMark={false}
      initialValues={plan ? { ...plan, perks: plan.perks ?? [] } : { vehicleType: 'BIKE', validityDays: 365, freeVisits: 3, serviceDiscountPercent: 10, isActive: true, isPopular: false, perks: [] }}
      onFinish={async (v) => {
        const body = { ...v, name: v.name.trim(), perks: (v.perks ?? []).map((p) => p.trim()).filter((p) => p.length >= 2) };
        try {
          if (plan) await update({ id: plan.id, ...body }).unwrap();
          else await create(body).unwrap();
          message.success('Plan saved');
          onDone();
        } catch (e) {
          message.error(apiError(e));
        }
      }}
    >
      <Form.Item name="name" label="Plan name" rules={[{ required: true, whitespace: true }, { min: 3, max: 80 }]}>
        <Input maxLength={80} placeholder="Bike RSA Shield" />
      </Form.Item>
      <Row gutter={12}>
        <Col span={12}>
          <Form.Item name="vehicleType" label="Vehicle" rules={[{ required: true }]}>
            <Select options={VEHICLES.map((v) => ({ value: v.value, label: v.label }))} disabled={!!plan} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="price" label="Price" rules={[{ required: true }, { type: 'number', min: 1, max: 100000 }]}>
            <InputNumber prefix="₹" min={1} precision={0} className="rm-w-100" />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item name="validityDays" label="Validity (days)" rules={[{ required: true }, { type: 'number', min: 30, max: 730 }]}>
            <InputNumber min={30} max={730} precision={0} className="rm-w-100" />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item name="freeVisits" label="Free visits" rules={[{ required: true }, { type: 'number', min: 1, max: 20 }]}>
            <InputNumber min={1} max={20} precision={0} className="rm-w-100" />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item name="serviceDiscountPercent" label="Doorstep %" rules={[{ required: true }, { type: 'number', min: 0, max: 50 }]}>
            <InputNumber min={0} max={50} className="rm-w-100" />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item name="perks" label="Perks" extra="Press Enter after each perk">
        <Select mode="tags" maxCount={10} placeholder="E.g. Free towing up to 10 km" />
      </Form.Item>
      <Row>
        <Col span={12}>
          <Form.Item name="isPopular" label="Highlight as popular" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="isActive" label="On sale" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Col>
      </Row>
      <Button type="primary" htmlType="submit" block size="large" loading={c || u}>
        Save plan
      </Button>
    </Form>
  );
}

function Purchases() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim(), 400);
  const { data, isFetching } = useMembershipsQuery({ page, limit: 15, search: q || undefined });
  const columns = [
    { title: 'Customer', key: 'u', render: (_, m) => <div><div className="rm-strong">{m.user?.name}</div><div className="rm-muted rm-text-xs">{m.user?.email}</div></div> },
    { title: 'Plan', key: 'p', render: (_, m) => `${m.plan?.name} · ${VEHICLE_LABEL[m.vehicleType]}` },
    { title: 'Vehicle no.', dataIndex: 'vehicleNumber', key: 'v', responsive: ['md'], render: (v) => v ?? '—' },
    { title: 'Visits', key: 'vi', render: (_, m) => `${m.visitsUsed}/${m.visitsTotal}` },
    { title: 'Paid', dataIndex: 'amountPaid', key: 'a', responsive: ['sm'], render: moneyWhole },
    { title: 'Valid till', dataIndex: 'endsAt', key: 'e', responsive: ['md'], render: dateOnly },
    { title: 'Status', dataIndex: 'status', key: 's', render: (s) => <Tag color={s === 'ACTIVE' ? 'green' : 'default'}>{s}</Tag> },
  ];
  return (
    <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
      <div className="rm-toolbar">
        <Input allowClear prefix={<TbSearch />} placeholder="Search customer or vehicle no." value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="rm-toolbar__search" />
      </div>
      <Table rowKey="id" columns={columns} dataSource={data?.items ?? []} loading={isFetching} pagination={{ current: page, pageSize: 15, total: data?.total ?? 0, onChange: setPage, hideOnSinglePage: true }} scroll={{ x: 'max-content' }} />
    </Card>
  );
}

export default function AdminMemberships() {
  const { data: plans = [], isFetching } = useAllPlansQuery();
  const [editing, setEditing] = useState(undefined);

  const columns = [
    { title: 'Plan', key: 'n', render: (_, p) => <div><div className="rm-strong">{p.name} {p.isPopular && <Tag color="green">Popular</Tag>}</div><div className="rm-muted rm-text-xs">{VEHICLE_LABEL[p.vehicleType]}</div></div> },
    { title: 'Price', dataIndex: 'price', key: 'p', render: moneyWhole },
    { title: 'Benefits', key: 'b', responsive: ['md'], render: (_, p) => `${p.freeVisits} visits · ${p.serviceDiscountPercent}% doorstep · ${p.validityDays} days` },
    { title: 'Status', dataIndex: 'isActive', key: 's', render: (a) => (a ? <Tag color="green">On sale</Tag> : <Tag>Hidden</Tag>) },
    { title: '', key: 'a', align: 'right', render: (_, p) => <Button type="text" icon={<TbEdit />} onClick={() => setEditing(p)} aria-label="Edit" /> },
  ];

  return (
    <div className="rm-page">
      <PageHeader
        icon={<TbCrown />}
        title="RSA memberships"
        subtitle="Yearly plans: recurring revenue and loyal customers."
        extra={
          <Button type="primary" icon={<TbPlus />} onClick={() => setEditing(null)}>
            New plan
          </Button>
        }
      />
      <Tabs
        className="rm-tabs"
        items={[
          {
            key: 'plans',
            label: 'Plans',
            children: (
              <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
                <Table rowKey="id" columns={columns} dataSource={plans} loading={isFetching} pagination={false} scroll={{ x: 'max-content' }} />
              </Card>
            ),
          },
          { key: 'purchases', label: 'Purchases', children: <Purchases /> },
        ]}
      />
      <Drawer open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Edit plan' : 'New plan'} width={520} destroyOnHidden>
        {editing !== undefined && <PlanForm plan={editing} onDone={() => setEditing(undefined)} />}
      </Drawer>
    </div>
  );
}
