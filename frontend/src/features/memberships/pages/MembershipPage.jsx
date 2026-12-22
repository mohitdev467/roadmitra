import { App, Button, Card, Col, Empty, Form, Input, Modal, Progress, Row, Segmented, Skeleton, Tag, Typography } from 'antd';
import { useState } from 'react';
import { TbCheck, TbCrown, TbShieldCheck } from 'react-icons/tb';
import { useAuth } from '@/app/hooks';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import { VehicleIcon } from '@/components/common/ServiceIcon';
import { VEHICLE_LABEL, VEHICLES } from '@/config/constants';
import { useVerifyPaymentMutation } from '@/features/bookings/api/bookingApi';
import { useMembershipPlansQuery } from '@/features/landing/api/publicApi';
import { openCheckout } from '@/services/payments/checkout';
import { apiError, dateOnly, moneyWhole } from '@/utils/format';
import { rules } from '@/utils/validators';
import { useMembershipOrderMutation, useMyMembershipsQuery } from '../api/membershipApi';

const STATUS_COLOR = { ACTIVE: 'green', PENDING: 'gold', EXPIRED: 'default', CANCELLED: 'default' };

export default function MembershipPage() {
  const { user } = useAuth();
  const [vehicle, setVehicle] = useState('ALL');
  const { data: plans = [], isLoading } = useMembershipPlansQuery();
  const { data: mine = [] } = useMyMembershipsQuery();
  const [order, { isLoading: ordering }] = useMembershipOrderMutation();
  const [verify, { isLoading: verifying }] = useVerifyPaymentMutation();
  const [buying, setBuying] = useState(null);
  const { modal, message } = App.useApp();

  const active = mine.filter((m) => m.status === 'ACTIVE');
  const shown = plans.filter((p) => vehicle === 'ALL' || p.vehicleType === vehicle);

  const purchase = async ({ vehicleNumber }) => {
    try {
      const o = await order({ planId: buying.id, vehicleNumber: vehicleNumber?.replace(/[\s-]/g, '').toUpperCase() || undefined }).unwrap();
      setBuying(null);
      const res = await openCheckout({ order: o, modal, title: buying.name, prefill: { name: user?.name, email: user?.email, contact: user?.phone } });
      await verify({ orderId: o.orderId, ...res }).unwrap();
      message.success('Membership activated! Your benefits apply automatically.');
    } catch (e) {
      if (e?.message !== 'cancelled') message.error(apiError(e, e?.message));
    }
  };

  return (
    <div className="rm-page">
      <PageHeader icon={<TbCrown />} title="RSA Membership" subtitle="One yearly plan. Free emergency visits, no convenience fee, discounts on doorstep service." />

      <div className="rm-membership-hero" style={{ backgroundImage: 'url(/images/membership.jpg)' }}>
        <div className="rm-membership-hero__content">
          <Tag color="lime">Road-Side Assistance</Tag>
          <h2>Never pay for a breakdown visit again</h2>
          <p>Bike from ₹299/year · Car from ₹799/year. Benefits apply automatically when you book.</p>
        </div>
      </div>

      {active.length > 0 && (
        <SectionCard title="Your active plans" icon={<TbShieldCheck />} className="rm-mb-20">
          <Row gutter={[16, 16]}>
            {active.map((m) => (
              <Col xs={24} md={12} key={m.id}>
                <div className="rm-my-plan">
                  <div className="rm-my-plan__head">
                    <span className="rm-cell-icon">
                      <VehicleIcon type={m.vehicleType} />
                    </span>
                    <div>
                      <strong>{m.plan?.name}</strong>
                      <div className="rm-muted rm-text-xs">
                        {VEHICLE_LABEL[m.vehicleType]} {m.vehicleNumber ? `· ${m.vehicleNumber}` : ''} · valid till {dateOnly(m.endsAt)}
                      </div>
                    </div>
                  </div>
                  <div className="rm-my-plan__usage">
                    <span>
                      Free visits used: {m.visitsUsed}/{m.visitsTotal}
                    </span>
                    <Progress percent={Math.round((m.visitsUsed / Math.max(1, m.visitsTotal)) * 100)} showInfo={false} size="small" />
                  </div>
                </div>
              </Col>
            ))}
          </Row>
        </SectionCard>
      )}

      <div className="rm-section-head">
        <Typography.Title level={4} className="rm-m-0">
          Choose a plan
        </Typography.Title>
        <Segmented value={vehicle} onChange={setVehicle} options={[{ value: 'ALL', label: 'All' }, ...VEHICLES.map((v) => ({ value: v.value, label: v.short }))]} />
      </div>

      {isLoading ? (
        <Skeleton active />
      ) : shown.length === 0 ? (
        <Empty description="No plans for this vehicle yet" />
      ) : (
        <Row gutter={[20, 20]} className="rm-equal-row">
          {shown.map((p) => {
            const owned = active.some((m) => m.vehicleType === p.vehicleType);
            return (
              <Col xs={24} sm={12} xl={6} key={p.id}>
                <Card className={`rm-plan ${p.isPopular ? 'rm-plan--popular' : ''}`}>
                  {p.isPopular && <span className="rm-plan__badge">Most popular</span>}
                  <span className="rm-plan__icon">
                    <VehicleIcon type={p.vehicleType} size={26} />
                  </span>
                  <h3>{p.name}</h3>
                  <div className="rm-plan__price">
                    {moneyWhole(p.price)}
                    <span>/{p.validityDays >= 360 ? 'year' : `${p.validityDays} days`}</span>
                  </div>
                  <ul className="rm-plan__perks">
                    <li>
                      <TbCheck /> {p.freeVisits} free emergency visits
                    </li>
                    {p.serviceDiscountPercent > 0 && (
                      <li>
                        <TbCheck /> {p.serviceDiscountPercent}% off doorstep packages
                      </li>
                    )}
                    {(p.perks ?? []).map((perk) => (
                      <li key={perk}>
                        <TbCheck /> {perk}
                      </li>
                    ))}
                  </ul>
                  <Button type={p.isPopular ? 'primary' : 'default'} block size="large" disabled={owned} onClick={() => setBuying(p)}>
                    {owned ? 'Already active' : 'Buy plan'}
                  </Button>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      <Modal
        open={!!buying}
        title={buying ? `Buy ${buying.name} · ${moneyWhole(buying.price)}` : ''}
        onCancel={() => setBuying(null)}
        okText="Continue to payment"
        okButtonProps={{ htmlType: 'submit', form: 'rm-plan-form', loading: ordering || verifying }}
        destroyOnHidden
      >
        <Form id="rm-plan-form" layout="vertical" onFinish={purchase}>
          <Typography.Paragraph type="secondary">
            Covers one {VEHICLE_LABEL[buying?.vehicleType]?.toLowerCase()}. Add the number so the mechanic can verify it on arrival.
          </Typography.Paragraph>
          <Form.Item name="vehicleNumber" label="Vehicle number" rules={rules.requiredVehicleNumber} normalize={(v) => v?.toUpperCase()}>
            <Input maxLength={13} placeholder="MH12AB1234" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
