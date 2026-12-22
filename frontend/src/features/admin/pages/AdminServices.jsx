import { App, Button, Card, Col, Drawer, Form, Input, InputNumber, Row, Segmented, Select, Switch, Table, Tag } from 'antd';
import { useState } from 'react';
import { TbEdit, TbPlus, TbTool } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import { ServiceIcon } from '@/components/common/ServiceIcon';
import { SERVICE_CATEGORIES, SERVICE_ICON_KEYS, VEHICLE_LABEL, VEHICLES } from '@/config/constants';
import { apiError, money } from '@/utils/format';
import { useAllServicesQuery, useCreateServiceMutation, useUpdateServiceMutation } from '../api/adminApi';

function ServiceForm({ item, onDone }) {
  const [create, { isLoading: c }] = useCreateServiceMutation();
  const [update, { isLoading: u }] = useUpdateServiceMutation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const category = Form.useWatch('category', form);

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={
        item
          ? { ...item, maxPrice: item.maxPrice ?? undefined, description: item.description ?? undefined, inclusions: item.inclusions ?? [] }
          : { vehicleType: 'BIKE', category: 'EMERGENCY', icon: 'tool', estimatedMinutes: 30, isActive: true, inclusions: [] }
      }
      onFinish={async (v) => {
        const body = {
          name: v.name.trim(),
          description: v.description?.trim() || undefined,
          vehicleType: v.vehicleType,
          category: v.category,
          basePrice: v.basePrice,
          maxPrice: v.category === 'EMERGENCY' ? v.maxPrice : undefined,
          estimatedMinutes: v.estimatedMinutes,
          icon: v.icon,
          inclusions: (v.inclusions ?? []).map((s) => s.trim()).filter(Boolean),
          isActive: v.isActive,
        };
        try {
          if (item) await update({ id: item.id, ...body }).unwrap();
          else await create(body).unwrap();
          message.success(item ? 'Service updated' : 'Service added');
          onDone();
        } catch (e) {
          message.error(apiError(e));
        }
      }}
    >
      <Form.Item name="name" label="Name" rules={[{ required: true, whitespace: true, message: 'Enter a name' }, { min: 2, max: 120 }]}>
        <Input maxLength={120} />
      </Form.Item>
      <Row gutter={12}>
        <Col span={12}>
          <Form.Item name="vehicleType" label="Vehicle" rules={[{ required: true }]}>
            <Select options={VEHICLES.map((v) => ({ value: v.value, label: v.label }))} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="category" label="Category" rules={[{ required: true }]}>
            <Select options={SERVICE_CATEGORIES} />
          </Form.Item>
        </Col>
      </Row>
      <Row gutter={12}>
        <Col span={12}>
          <Form.Item name="basePrice" label={category === 'DOORSTEP' ? 'Package price' : 'Standard price (from)'} rules={[{ required: true, message: 'Enter price' }, { type: 'number', min: 0, max: 200000 }]}>
            <InputNumber prefix="₹" min={0} precision={0} className="rm-w-100" />
          </Form.Item>
        </Col>
        <Col span={12}>
          {category === 'EMERGENCY' && (
            <Form.Item
              name="maxPrice"
              label="Standard max"
              tooltip="Estimates above this are flagged to the customer. Empty = 1.5× base."
              dependencies={['basePrice']}
              rules={[
                ({ getFieldValue }) => ({
                  validator: (_, v) => (v == null || v >= (getFieldValue('basePrice') ?? 0) ? Promise.resolve() : Promise.reject(new Error('Must be ≥ base price'))),
                }),
              ]}
            >
              <InputNumber prefix="₹" min={0} precision={0} className="rm-w-100" />
            </Form.Item>
          )}
        </Col>
      </Row>
      <Row gutter={12}>
        <Col span={12}>
          <Form.Item name="estimatedMinutes" label="Duration (min)" rules={[{ required: true }, { type: 'number', min: 5, max: 600 }]}>
            <InputNumber min={5} max={600} precision={0} className="rm-w-100" />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="icon" label="Icon">
            <Select
              options={SERVICE_ICON_KEYS.map((k) => ({
                value: k,
                label: (
                  <span className="rm-seg">
                    <ServiceIcon name={k} size={16} /> {k}
                  </span>
                ),
              }))}
            />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item name="inclusions" label="What’s included" extra="Press Enter after each item">
        <Select mode="tags" tokenSeparators={[',']} placeholder="E.g. Engine oil, Chain lubrication" maxCount={12} />
      </Form.Item>
      <Form.Item name="description" label="Description" rules={[{ max: 500 }]}>
        <Input.TextArea rows={2} maxLength={500} />
      </Form.Item>
      <Form.Item name="isActive" label="Visible to customers" valuePropName="checked">
        <Switch />
      </Form.Item>
      <Button type="primary" htmlType="submit" block size="large" loading={c || u}>
        Save
      </Button>
    </Form>
  );
}

export default function AdminServices() {
  const { data = [], isFetching } = useAllServicesQuery();
  const [vehicle, setVehicle] = useState('ALL');
  const [editing, setEditing] = useState(undefined);
  const rows = data.filter((s) => vehicle === 'ALL' || s.vehicleType === vehicle);

  const columns = [
    {
      title: 'Service',
      key: 'n',
      render: (_, s) => (
        <div className="rm-cell-main">
          <span className="rm-cell-icon">
            <ServiceIcon name={s.icon} />
          </span>
          <div>
            <div className="rm-strong">{s.name}</div>
            <div className="rm-muted rm-text-xs">
              {VEHICLE_LABEL[s.vehicleType]} · ~{s.estimatedMinutes} min
            </div>
          </div>
        </div>
      ),
    },
    { title: 'Category', dataIndex: 'category', key: 'c', render: (c) => <Tag color={c === 'DOORSTEP' ? 'purple' : 'red'}>{c === 'DOORSTEP' ? 'Doorstep' : 'Emergency'}</Tag> },
    {
      title: 'Price',
      key: 'p',
      render: (_, s) => (s.category === 'DOORSTEP' ? money(s.basePrice) : `${money(s.basePrice)} – ${money(s.maxPrice ?? Math.round(s.basePrice * 1.5))}`),
    },
    { title: 'Status', dataIndex: 'isActive', key: 's', responsive: ['md'], render: (a) => (a ? <Tag color="green">Active</Tag> : <Tag>Hidden</Tag>) },
    { title: '', key: 'a', align: 'right', render: (_, s) => <Button type="text" icon={<TbEdit />} onClick={() => setEditing(s)} aria-label="Edit" /> },
  ];

  return (
    <div className="rm-page">
      <PageHeader
        icon={<TbTool />}
        title="Services & rate card"
        subtitle="Standard rates protect customers from overcharging. Quotes above the max are flagged."
        extra={
          <Button type="primary" icon={<TbPlus />} onClick={() => setEditing(null)}>
            Add service
          </Button>
        }
      />
      <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
        <div className="rm-toolbar">
          <Segmented value={vehicle} onChange={setVehicle} options={[{ value: 'ALL', label: 'All' }, ...VEHICLES.map((v) => ({ value: v.value, label: v.short }))]} />
        </div>
        <Table rowKey="id" columns={columns} dataSource={rows} loading={isFetching} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 'max-content' }} />
      </Card>
      <Drawer open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Edit service' : 'Add service'} width={520} destroyOnHidden>
        {editing !== undefined && <ServiceForm item={editing} onDone={() => setEditing(undefined)} />}
      </Drawer>
    </div>
  );
}
