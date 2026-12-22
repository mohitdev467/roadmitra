import { App, Button, Card, Col, Form, InputNumber, Row, Typography } from 'antd';
import { TbReceiptTax } from 'react-icons/tb';
import InfoTip from '@/components/common/InfoTip';
import PageHeader from '@/components/common/PageHeader';
import { VehicleIcon } from '@/components/common/ServiceIcon';
import { VEHICLES } from '@/config/constants';
import { apiError, money } from '@/utils/format';
import { usePricingQuery, useUpsertPricingMutation } from '../api/adminApi';

const FIELDS = [
  { name: 'visitFee', label: 'Visit & inspection fee', prefix: '₹', max: 5000, tip: 'Charged even if the customer declines the estimate.' },
  { name: 'freeKm', label: 'Free distance (km)', max: 50, tip: 'Visit fee covers this distance.' },
  { name: 'perKmCharge', label: 'Per km after free distance', prefix: '₹', max: 500 },
  { name: 'nightSurchargePercent', label: 'Night surcharge %', max: 100, tip: '10 PM – 6 AM on the visit fee.' },
  { name: 'commissionPercent', label: 'Commission %', max: 50, tip: 'Platform share of visit + estimate.' },
  { name: 'platformFee', label: 'Convenience fee', prefix: '₹', max: 500, tip: 'Paid by customer; waived for RSA members.' },
  { name: 'cancellationFee', label: 'Late cancellation fee', prefix: '₹', max: 1000, tip: 'Charged when the customer cancels after the free window. Goes to the mechanic.' },
];

function PricingCard({ vehicle, config }) {
  const [save, { isLoading }] = useUpsertPricingMutation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const v = Form.useWatch([], form) ?? config ?? {};
  const sample = (Number(v.visitFee) || 0) + (Number(v.platformFee) || 0);

  return (
    <Card className="rm-card rm-pricing-card">
      <div className="rm-pricing-card__head">
        <span className="rm-cell-icon">
          <VehicleIcon type={vehicle.value} />
        </span>
        <Typography.Title level={5} className="rm-m-0">
          {vehicle.label}
        </Typography.Title>
      </div>
      <Form
        form={form}
        layout="vertical"
        size="small"
        initialValues={config ?? { visitFee: 99, freeKm: 3, perKmCharge: 10, nightSurchargePercent: 25, commissionPercent: 15, platformFee: 19, cancellationFee: 49 }}
        onFinish={async (values) => {
          try {
            await save({ vehicleType: vehicle.value, ...values }).unwrap();
            message.success(`${vehicle.short} pricing saved`);
          } catch (e) {
            message.error(apiError(e));
          }
        }}
      >
        <Row gutter={10}>
          {FIELDS.map((f) => (
            <Col span={12} key={f.name}>
              <Form.Item
                name={f.name}
                label={
                  <span className="rm-label-inline">
                    {f.label} {f.tip && <InfoTip title={f.tip} />}
                  </span>
                }
                rules={[{ required: true, message: 'Required' }, { type: 'number', min: 0, max: f.max, message: `0 – ${f.max}` }]}
              >
                <InputNumber min={0} max={f.max} prefix={f.prefix} className="rm-w-100" />
              </Form.Item>
            </Col>
          ))}
        </Row>
        <div className="rm-pricing-card__foot">
          <span className="rm-muted rm-text-xs">Customer pays from {money(sample)} to call a mechanic</span>
          <Button type="primary" htmlType="submit" loading={isLoading}>
            Save
          </Button>
        </div>
      </Form>
    </Card>
  );
}

export default function AdminPricing() {
  const { data = [], isLoading } = usePricingQuery();
  return (
    <div className="rm-page">
      <PageHeader icon={<TbReceiptTax />} title="Pricing" subtitle="Visit fee, distance charge, commission and cancellation fee per vehicle type." />
      {!isLoading && (
        <Row gutter={[20, 20]} className="rm-equal-row">
          {VEHICLES.map((v) => (
            <Col xs={24} lg={12} key={v.value}>
              <PricingCard vehicle={v} config={data.find((p) => p.vehicleType === v.value)} />
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
