import { Alert, App, Button, Card, Col, Form, Input, Row, Segmented, Space, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { TbAlertTriangle, TbArrowRight, TbBolt, TbCalendarEvent, TbCrown, TbInfoCircle, TbSend } from 'react-icons/tb';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/hooks';
import InfoTip from '@/components/common/InfoTip';
import PageHeader from '@/components/common/PageHeader';
import PageTour from '@/components/common/PageTour';
import SectionCard from '@/components/common/SectionCard';
import StatusTag from '@/components/common/StatusTag';
import { VEHICLE_LABEL } from '@/config/constants';
import { useActiveBookingQuery, useCreateBookingMutation, useNearbyMechanicsQuery, useServicesQuery } from '@/features/bookings/api/bookingApi';
import { usePricingPolicyQuery, usePublicPricingQuery } from '@/features/landing/api/publicApi';
import { useCustomerDashboardQuery } from '@/features/memberships/api/membershipApi';
import { apiError, dateTime, firstName, money } from '@/utils/format';
import { rules } from '@/utils/validators';
import LocationPicker from '../components/LocationPicker';
import NearbyMechanics from '../components/NearbyMechanics';
import ServicePicker from '../components/ServicePicker';
import SlotPicker from '../components/SlotPicker';
import VehiclePicker from '../components/VehiclePicker';

const TOUR = [
  { target: '[data-tour="mode"]', title: 'Emergency or scheduled', description: 'Stuck on the road? Choose Emergency. Want a service at home? Choose Doorstep.' },
  { target: '[data-tour="vehicle"]', title: 'Pick your vehicle', description: 'Prices and mechanics change by vehicle type.' },
  { target: '[data-tour="location"]', title: 'Your location', description: 'We use GPS. You can also search an address or tap on the map.' },
  { target: '[data-tour="nearby"]', title: 'Verified mechanics nearby', description: 'The search widens automatically until someone is found.' },
  { target: '[data-tour="submit"]', title: 'Send request', description: 'Nothing is charged now. Repairs start only after you approve the digital estimate.' },
];

export default function CustomerHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [mode, setMode] = useState('EMERGENCY');
  const [vehicleType, setVehicleType] = useState('BIKE');
  const [loc, setLoc] = useState(null);
  const serviceItemId = Form.useWatch('serviceItemId', form);
  const preferredMechanicId = Form.useWatch('preferredMechanicId', form);

  const { data: active } = useActiveBookingQuery();
  const { data: dash } = useCustomerDashboardQuery();
  const { data: policy } = usePricingPolicyQuery();
  const { data: pricing = [] } = usePublicPricingQuery();
  const { data: services = [], isFetching: loadingServices } = useServicesQuery({ vehicleType, category: mode });
  const { data: nearby = [], isFetching: loadingNearby } = useNearbyMechanicsQuery(
    loc ? { lat: loc.lat.toFixed(6), lng: loc.lng.toFixed(6), vehicleType } : undefined,
    { skip: !loc || mode !== 'EMERGENCY', pollingInterval: 45000 },
  );
  const [createBooking, { isLoading }] = useCreateBookingMutation();

  useEffect(() => {
    form.setFieldsValue({ serviceItemId: undefined, preferredMechanicId: undefined, scheduledAt: undefined });
  }, [mode, vehicleType, form]);

  const config = pricing.find((p) => p.vehicleType === vehicleType);
  const membership = dash?.activeMemberships?.find((m) => m.vehicleType === vehicleType);
  const pendingDues = dash?.pendingDues ?? user?.pendingDues ?? 0;
  const service = services.find((s) => s.id === serviceItemId);
  const chosen = nearby.find((m) => m.mechanicId === preferredMechanicId) ?? nearby[0];
  const radius = nearby[0]?.searchRadiusKm;

  const estimate = useMemo(() => {
    if (!config) return null;
    const visit = mode === 'DOORSTEP' ? 0 : (chosen?.pricing?.visitFee ?? config.visitFee);
    const fee = config.platformFee;
    const svc = service?.basePrice ?? 0;
    let discount = 0;
    if (membership && membership.visitsUsed < membership.visitsTotal && mode === 'EMERGENCY') discount = visit + fee;
    if (membership && mode === 'DOORSTEP') discount = Math.round((svc * membership.serviceDiscountPercent) / 100);
    return { visit, fee, svc, discount, dues: pendingDues, total: Math.max(0, visit + fee + svc + pendingDues - discount) };
  }, [config, mode, chosen, service, membership, pendingDues]);

  const submit = async (v) => {
    if (!loc) {
      message.warning('Set your location first');
      return;
    }
    try {
      const b = await createBooking({
        type: mode,
        vehicleType,
        vehicleNumber: v.vehicleNumber?.replace(/[\s-]/g, '').toUpperCase() || undefined,
        vehicleModel: v.vehicleModel?.trim() || undefined,
        issueDescription: v.issueDescription.trim(),
        latitude: Number(loc.lat.toFixed(6)),
        longitude: Number(loc.lng.toFixed(6)),
        address: v.landmark?.trim() ? `${v.landmark.trim()}, ${loc.address}`.slice(0, 300) : loc.address.slice(0, 300),
        serviceItemId: v.serviceItemId || undefined,
        scheduledAt: mode === 'DOORSTEP' ? v.scheduledAt : undefined,
        preferredMechanicId: mode === 'EMERGENCY' ? v.preferredMechanicId || undefined : undefined,
      }).unwrap();
      message.success(mode === 'DOORSTEP' ? 'Service scheduled!' : 'Request sent to nearby mechanics');
      navigate(`/app/bookings/${b.id}`);
    } catch (e) {
      message.error(apiError(e));
    }
  };

  if (active)
    return (
      <div className="rm-page">
        <PageHeader title={`Hi ${firstName(user?.name)} 👋`} subtitle="You have a booking in progress." />
        <Card className="rm-card rm-active-booking">
          <div className="rm-active-booking__row">
            <div>
              <Space size={8} wrap>
                <Typography.Title level={4} className="rm-m-0">
                  #{active.code}
                </Typography.Title>
                <StatusTag status={active.status} />
              </Space>
              <Typography.Paragraph type="secondary" className="rm-mt-8 rm-mb-0">
                {VEHICLE_LABEL[active.vehicleType]} · {active.serviceItem?.name ?? active.issueDescription}
                {active.scheduledAt && ` · ${dateTime(active.scheduledAt)}`}
              </Typography.Paragraph>
            </div>
            <Button type="primary" size="large" onClick={() => navigate(`/app/bookings/${active.id}`)} icon={<TbArrowRight />} iconPosition="end">
              Open booking
            </Button>
          </div>
        </Card>
        <Alert className="rm-mt-16" type="info" showIcon message="One booking at a time" description="To keep things fair for mechanics, finish or cancel your current booking before creating a new one." />
      </div>
    );

  return (
    <div className="rm-page">
      <PageTour id="customer-home" steps={TOUR} />
      <PageHeader
        title={`Hi ${firstName(user?.name)} 👋`}
        subtitle="Book verified help on the road or a service at your doorstep."
        extra={
          <div data-tour="mode">
            <Segmented
              size="large"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'EMERGENCY', label: <span className="rm-seg"><TbBolt /> Emergency</span> },
                { value: 'DOORSTEP', label: <span className="rm-seg"><TbCalendarEvent /> Doorstep</span> },
              ]}
            />
          </div>
        }
      />

      {pendingDues > 0 && (
        <Alert
          type="warning"
          showIcon
          icon={<TbAlertTriangle />}
          className="rm-mb-16"
          message={`${money(pendingDues)} pending from an earlier cancellation`}
          description="It will be added to this booking’s bill."
        />
      )}

      <Form form={form} layout="vertical" onFinish={submit} requiredMark={false} scrollToFirstError>
        <Row gutter={[20, 20]}>
          <Col xs={24} lg={15}>
            <Space direction="vertical" size={20} className="rm-w-100">
              <SectionCard title="1. Vehicle" data-tour="vehicle">
                <VehiclePicker value={vehicleType} onChange={setVehicleType} />
                {membership ? (
                  <Alert
                    className="rm-mt-16"
                    type="success"
                    showIcon
                    icon={<TbCrown />}
                    message={`${membership.plan?.name ?? 'RSA'} active`}
                    description={
                      mode === 'EMERGENCY'
                        ? `${membership.visitsTotal - membership.visitsUsed} free emergency visit(s) left — visit and convenience fee are on us.`
                        : `${membership.serviceDiscountPercent}% off doorstep packages.`
                    }
                  />
                ) : (
                  <Link to="/app/membership" className="rm-upsell">
                    <TbCrown /> Get RSA membership: free emergency visits all year <TbArrowRight />
                  </Link>
                )}
              </SectionCard>

              <SectionCard title={mode === 'EMERGENCY' ? '2. What happened?' : '2. Choose a package'} extra={<InfoTip title={mode === 'EMERGENCY' ? 'Prices shown are standard rate ranges. The mechanic confirms after inspection.' : 'Fixed package price. Extra parts only with your approval.'} />}>
                <Form.Item name="serviceItemId" rules={mode === 'DOORSTEP' ? [{ required: true, message: 'Choose a service package' }] : []} className="rm-mb-0">
                  <ServicePicker services={services} loading={loadingServices} allowNone={mode === 'EMERGENCY'} />
                </Form.Item>
                {service?.inclusions?.length > 0 && (
                  <ul className="rm-inclusions">
                    {service.inclusions.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                )}
              </SectionCard>

              <SectionCard title="3. Location" data-tour="location">
                <LocationPicker
                  value={loc}
                  onChange={setLoc}
                  radiusKm={mode === 'EMERGENCY' ? radius : undefined}
                  pins={
                    mode === 'EMERGENCY'
                      ? nearby.map((m) => ({ id: m.mechanicId, lat: m.latitude, lng: m.longitude, kind: 'mechanic', label: `${m.name} · ${m.distanceKm} km` }))
                      : []
                  }
                />
                <Form.Item name="landmark" label="Landmark / flat no. (optional)" className="rm-mt-16 rm-mb-0" rules={[{ max: 100 }]}>
                  <Input maxLength={100} placeholder="E.g. Near HP petrol pump, gate 2" />
                </Form.Item>
              </SectionCard>

              {mode === 'DOORSTEP' && (
                <SectionCard title="4. Pick a slot" extra={<InfoTip title="Slots between 8 AM and 7 PM, at least 1 hour ahead." />}>
                  <Form.Item name="scheduledAt" rules={[{ required: true, message: 'Choose a date & time slot' }]} className="rm-mb-0">
                    <SlotPicker />
                  </Form.Item>
                </SectionCard>
              )}

              {mode === 'EMERGENCY' && (
                <SectionCard
                  title="4. Mechanics near you"
                  data-tour="nearby"
                  extra={radius ? <span className="rm-muted rm-text-sm">within {radius} km</span> : null}
                >
                  {loc ? (
                    <Form.Item name="preferredMechanicId" className="rm-mb-0">
                      <NearbyMechanics list={nearby} loading={loadingNearby && !nearby.length} />
                    </Form.Item>
                  ) : (
                    <Typography.Text type="secondary">Set your location to see mechanics nearby.</Typography.Text>
                  )}
                </SectionCard>
              )}
            </Space>
          </Col>

          <Col xs={24} lg={9}>
            <Space direction="vertical" size={20} className="rm-w-100 rm-sticky-col">
              <SectionCard title="Details">
                <Form.Item name="issueDescription" label="Describe the problem" rules={[{ required: true, whitespace: true, message: 'Tell the mechanic what’s wrong' }, { min: 5, message: 'At least 5 characters' }, { max: 1000 }]}>
                  <Input.TextArea rows={3} maxLength={1000} showCount placeholder={mode === 'EMERGENCY' ? 'E.g. Rear tyre punctured, bike won’t move' : 'E.g. Regular service, chain noise'} />
                </Form.Item>
                <Row gutter={12}>
                  <Col xs={24} sm={12} lg={24} xl={12}>
                    <Form.Item
                      name="vehicleNumber"
                      label="Vehicle number"
                      rules={mode === 'DOORSTEP' ? rules.requiredVehicleNumber : rules.vehicleNumber}
                      normalize={(v) => v?.toUpperCase()}
                    >
                      <Input maxLength={13} placeholder="MH12AB1234" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={24} xl={12}>
                    <Form.Item name="vehicleModel" label="Model (optional)" rules={[{ min: 2, max: 80, message: '2–80 characters' }]}>
                      <Input maxLength={80} placeholder="Honda Activa" />
                    </Form.Item>
                  </Col>
                </Row>
              </SectionCard>

              {estimate && (
                <SectionCard title="Price estimate" extra={<InfoTip title="2-step pricing: visit & inspection first, then a digital estimate you approve before any repair." />}>
                  <div className="rm-bill">
                    {mode === 'EMERGENCY' && (
                      <div className="rm-bill__line">
                        <span className="rm-muted">Visit & inspection</span>
                        <span>{money(estimate.visit)}</span>
                      </div>
                    )}
                    {estimate.svc > 0 && (
                      <div className="rm-bill__line">
                        <span className="rm-muted">{service.name}</span>
                        <span>{mode === 'DOORSTEP' ? money(estimate.svc) : `from ${money(estimate.svc)}`}</span>
                      </div>
                    )}
                    <div className="rm-bill__line">
                      <span className="rm-muted">Convenience fee</span>
                      <span>{money(estimate.fee)}</span>
                    </div>
                    {estimate.dues > 0 && (
                      <div className="rm-bill__line">
                        <span className="rm-muted">Previous dues</span>
                        <span>{money(estimate.dues)}</span>
                      </div>
                    )}
                    {estimate.discount > 0 && (
                      <div className="rm-bill__line">
                        <span className="rm-muted">Membership benefit</span>
                        <span className="rm-text-success">− {money(estimate.discount)}</span>
                      </div>
                    )}
                    <div className="rm-bill__line rm-bill__line--strong">
                      <span>Estimated to start</span>
                      <span className="rm-bill__total">{money(estimate.total)}</span>
                    </div>
                  </div>
                  <Typography.Paragraph type="secondary" className="rm-text-xs rm-mt-8 rm-mb-0">
                    <TbInfoCircle /> Free cancellation {mode === 'DOORSTEP' ? 'until 2 hours before the slot' : `within ${policy?.freeCancelMinutes ?? 2} min of acceptance`}. After that {money(config?.cancellationFee)} is charged to compensate the mechanic’s travel.
                    {policy?.isNightNow && ' Night hours: only police-verified mechanics are assigned.'}
                  </Typography.Paragraph>
                </SectionCard>
              )}

              <Button type="primary" size="large" htmlType="submit" block loading={isLoading} icon={<TbSend />} data-tour="submit" className="rm-cta-btn">
                {mode === 'EMERGENCY' ? 'Find mechanic now' : 'Schedule service'}
              </Button>
            </Space>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
