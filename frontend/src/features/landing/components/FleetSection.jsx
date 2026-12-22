import { Alert, Button, Col, Form, Input, InputNumber, Result, Row, Select } from 'antd';
import { useState } from 'react';
import { TbChartBar, TbFileInvoice, TbHeadset, TbTruckDelivery } from 'react-icons/tb';
import { VEHICLES } from '@/config/constants';
import { apiError } from '@/utils/format';
import { clean, digitsOnly, rules } from '@/utils/validators';
import { useCreateLeadMutation } from '../api/publicApi';
import Reveal, { SectionTitle } from './Reveal';

const PERKS = [
  { icon: <TbTruckDelivery />, text: 'Priority dispatch for your vehicles' },
  { icon: <TbFileInvoice />, text: 'One monthly GST invoice' },
  { icon: <TbChartBar />, text: 'Breakdown & spend reports' },
  { icon: <TbHeadset />, text: 'Dedicated account manager' },
];

export default function FleetSection() {
  const [createLead, { isLoading }] = useCreateLeadMutation();
  const [done, setDone] = useState(null);
  const [error, setError] = useState(null);
  const [form] = Form.useForm();

  return (
    <section className="rm-section" id="fleet">
      <div className="rm-container rm-fleet">
        <div className="rm-fleet__intro">
          <SectionTitle align="left" eyebrow="For businesses" title="Keep your fleet moving" subtitle="Delivery, logistics, cab and school fleets — 5 vehicles or 5,000." />
          <ul className="rm-fleet__perks">
            {PERKS.map((p) => (
              <li key={p.text}>
                <span className="rm-feature__icon">{p.icon}</span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <Reveal className="rm-fleet__form">
          {done ? (
            <Result status="success" title="Thanks! We’ll be in touch." subTitle={done} extra={<Button onClick={() => setDone(null)}>Send another enquiry</Button>} />
          ) : (
            <Form
              form={form}
              layout="vertical"
              requiredMark={false}
              validateTrigger="onBlur"
              onFinish={async (v) => {
                setError(null);
                try {
                  const res = await createLead({ ...clean(v), email: v.email.trim().toLowerCase() }).unwrap();
                  setDone(res.message);
                  form.resetFields();
                } catch (e) {
                  setError(apiError(e));
                }
              }}
            >
              <h3>Get a fleet quote</h3>
              {error && <Alert type="error" showIcon message={error} className="rm-mb-16" />}
              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item name="name" label="Your name" rules={rules.name}>
                    <Input maxLength={120} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="company" label="Company" rules={[...rules.minText(2, 'Company'), { max: 150 }]}>
                    <Input maxLength={150} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="email" label="Work email" rules={rules.email}>
                    <Input inputMode="email" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="phone" label="Mobile" rules={rules.phone} getValueFromEvent={digitsOnly}>
                    <Input addonBefore="+91" maxLength={10} inputMode="numeric" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="city" label="City" rules={[...rules.minText(2, 'City'), { max: 80 }]}>
                    <Input maxLength={80} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="fleetSize" label="Fleet size" rules={[{ required: true, message: 'Enter fleet size' }, { type: 'number', min: 5, max: 100000, message: 'Fleet plans start at 5 vehicles' }]}>
                    <InputNumber min={1} max={100000} precision={0} className="rm-w-100" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="vehicleTypes" label="Vehicle types" rules={[{ required: true, message: 'Select at least one' }]}>
                    <Select mode="multiple" options={VEHICLES.map((v) => ({ value: v.value, label: v.label }))} />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item name="message" label="Anything else? (optional)" rules={[{ max: 1000 }]}>
                    <Input.TextArea rows={2} maxLength={1000} />
                  </Form.Item>
                </Col>
              </Row>
              <Button type="primary" htmlType="submit" size="large" block loading={isLoading}>
                Request callback
              </Button>
            </Form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
