import { Alert, App, Button, Card, Col, Drawer, Empty, Form, Input, Row, Select, Space, Switch, Tag, Typography } from 'antd';
import { useState } from 'react';
import { TbBuildingStore, TbEdit, TbMapPin, TbPhone, TbPlus, TbRosetteDiscountCheck } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import { VEHICLE_LABEL, VEHICLES } from '@/config/constants';
import LocationPicker from '@/features/customer/components/LocationPicker';
import { apiError, money } from '@/utils/format';
import { clean, digitsOnly, rules } from '@/utils/validators';
import { useCreateGarageMutation, useMyGaragesQuery, useUpdateGarageMutation } from '../api/ownerApi';

function GarageForm({ garage, onDone }) {
  const [create, { isLoading: creating }] = useCreateGarageMutation();
  const [update, { isLoading: updating }] = useUpdateGarageMutation();
  const [loc, setLoc] = useState(garage ? { lat: garage.latitude, lng: garage.longitude, address: garage.address } : null);
  const { message } = App.useApp();
  const [form] = Form.useForm();

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={garage ? { ...garage, gstNumber: garage.gstNumber ?? undefined, description: garage.description ?? undefined } : { vehicleTypes: ['BIKE'] }}
      onFinish={async (v) => {
        if (!loc) {
          message.warning('Pin the garage location on the map');
          return;
        }
        const body = { ...clean(v), latitude: Number(loc.lat.toFixed(6)), longitude: Number(loc.lng.toFixed(6)) };
        if (body.gstNumber) body.gstNumber = body.gstNumber.toUpperCase();
        delete body.id;
        try {
          if (garage) await update({ id: garage.id, name: body.name, description: body.description, phone: body.phone, address: body.address, city: body.city, latitude: body.latitude, longitude: body.longitude, vehicleTypes: body.vehicleTypes, gstNumber: body.gstNumber }).unwrap();
          else await create(body).unwrap();
          message.success(garage ? 'Garage updated' : 'Garage added. Our team will verify it shortly.');
          onDone();
        } catch (e) {
          message.error(apiError(e));
        }
      }}
    >
      <Form.Item name="name" label="Garage name" rules={[...rules.minText(2, 'Garage name'), { max: 150 }]}>
        <Input maxLength={150} placeholder="Sharma Auto Works" />
      </Form.Item>
      <Row gutter={12}>
        <Col xs={24} sm={12}>
          <Form.Item name="phone" label="Garage phone" rules={rules.phone} getValueFromEvent={digitsOnly}>
            <Input addonBefore="+91" maxLength={10} inputMode="numeric" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="city" label="City" rules={[...rules.minText(2, 'City'), { max: 80 }]}>
            <Input maxLength={80} placeholder="Pune" />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item label="Location" required>
        <LocationPicker
          value={loc}
          mapHeight={220}
          onChange={(l) => {
            setLoc(l);
            if (l.address && !l.address.startsWith('Locating')) form.setFieldValue('address', l.address.slice(0, 300));
          }}
        />
      </Form.Item>
      <Form.Item name="address" label="Full address" rules={[...rules.minText(5, 'Address'), { max: 300 }]}>
        <Input.TextArea rows={2} maxLength={300} />
      </Form.Item>
      <Form.Item name="vehicleTypes" label="Vehicles serviced" rules={[{ required: true, message: 'Select at least one' }]}>
        <Select mode="multiple" options={VEHICLES.map((v) => ({ value: v.value, label: v.label }))} />
      </Form.Item>
      <Form.Item name="gstNumber" label="GSTIN (optional)" rules={rules.gst} normalize={(v) => v?.toUpperCase()}>
        <Input maxLength={15} placeholder="27ABCDE1234F1Z5" />
      </Form.Item>
      <Form.Item name="description" label="About the garage" rules={[{ max: 1000 }]}>
        <Input.TextArea rows={3} maxLength={1000} showCount />
      </Form.Item>
      <Button type="primary" htmlType="submit" block size="large" loading={creating || updating}>
        {garage ? 'Save garage' : 'Add garage'}
      </Button>
    </Form>
  );
}

export default function OwnerGarages() {
  const { data: garages = [], isLoading } = useMyGaragesQuery();
  const [update] = useUpdateGarageMutation();
  const [editing, setEditing] = useState(undefined);
  const { message } = App.useApp();

  return (
    <div className="rm-page">
      <PageHeader
        icon={<TbBuildingStore />}
        title="My garages"
        subtitle="Add branches so nearby jobs reach your team."
        extra={
          <Button type="primary" icon={<TbPlus />} onClick={() => setEditing(null)}>
            Add garage
          </Button>
        }
      />
      {!isLoading && garages.length === 0 ? (
        <Card className="rm-card">
          <Empty description="No garages yet" />
        </Card>
      ) : (
        <Row gutter={[20, 20]} className="rm-equal-row">
          {garages.map((g) => (
            <Col xs={24} md={12} xl={8} key={g.id}>
              <Card className="rm-card rm-garage-card">
                <div className="rm-garage-card__head">
                  <span className="rm-cell-icon rm-tone-violet">
                    <TbBuildingStore />
                  </span>
                  <div className="rm-garage-card__title">
                    <strong>{g.name}</strong>
                    <span className="rm-muted rm-text-xs">{g.city}</span>
                  </div>
                  {g.isVerified ? (
                    <Tag color="green" icon={<TbRosetteDiscountCheck />}>
                      Verified
                    </Tag>
                  ) : (
                    <Tag color="gold">Pending</Tag>
                  )}
                </div>
                <div className="rm-garage-card__body">
                  <span>
                    <TbMapPin /> {g.address}
                  </span>
                  <span>
                    <TbPhone /> +91 {g.phone}
                  </span>
                  <Space size={[4, 4]} wrap>
                    {g.vehicleTypes.map((v) => (
                      <Tag key={v} bordered={false}>
                        {VEHICLE_LABEL[v]}
                      </Tag>
                    ))}
                  </Space>
                  {g.walletBalance < 0 && <Alert type="warning" showIcon message={`Dues ${money(-g.walletBalance)}`} />}
                </div>
                <div className="rm-garage-card__foot">
                  <span className="rm-switch-label">
                    <Switch
                      size="small"
                      checked={g.isActive}
                      onChange={async (isActive) => {
                        try {
                          await update({ id: g.id, isActive }).unwrap();
                          message.success(isActive ? 'Garage active' : 'Garage paused');
                        } catch (e) {
                          message.error(apiError(e));
                        }
                      }}
                    />
                    {g.isActive ? 'Accepting jobs' : 'Paused'}
                  </span>
                  <Button icon={<TbEdit />} onClick={() => setEditing(g)}>
                    Edit
                  </Button>
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      )}
      <Drawer open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? `Edit ${editing.name}` : 'Add garage'} width={520} destroyOnHidden>
        <Typography.Paragraph type="secondary">Set the exact location — jobs are matched by distance from here.</Typography.Paragraph>
        {editing !== undefined && <GarageForm garage={editing} onDone={() => setEditing(undefined)} />}
      </Drawer>
    </div>
  );
}
