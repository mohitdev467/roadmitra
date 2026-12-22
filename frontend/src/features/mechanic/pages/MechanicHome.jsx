import { Alert, App, Button, Card, Col, Empty, Row, Space, Tag, Typography } from 'antd';
import { TbArrowRight, TbBolt, TbCalendarEvent, TbCash, TbCircleCheck, TbMapPin, TbStarFilled, TbTool, TbWallet } from 'react-icons/tb';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import PageTour from '@/components/common/PageTour';
import SectionCard from '@/components/common/SectionCard';
import { ServiceIcon, VehicleIcon } from '@/components/common/ServiceIcon';
import StatCard from '@/components/common/StatCard';
import StatusTag from '@/components/common/StatusTag';
import TrendChart from '@/components/common/TrendChart';
import { VEHICLE_LABEL } from '@/config/constants';
import { useAcceptBookingMutation, useActiveBookingQuery, useOpenRequestsQuery } from '@/features/bookings/api/bookingApi';
import { apiError, dateTime, fromNow, money } from '@/utils/format';
import { useMechanicDashboardQuery, useMyMechanicProfileQuery } from '../api/mechanicApi';
import { OnlineToggle } from '../components/OnlineToggle';
import { useMechanicLang } from '../hooks/useMechanicLang';

const TOUR = [
  { target: '[data-tour="online"]', title: 'Go online', description: 'Turn on to receive nearby jobs. A voice alert plays for each new order.' },
  { target: '[data-tour="requests"]', title: 'Nearby requests', description: 'Tap the big button to accept. First to accept gets the job.' },
  { target: '[data-tour="wallet"]', title: 'Wallet', description: 'Cash jobs deduct the platform share. Keep dues under the limit to keep receiving jobs.' },
];

function RequestCard({ r, t, disabled }) {
  const [accept, { isLoading }] = useAcceptBookingMutation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const doorstep = r.type === 'DOORSTEP';

  return (
    <Card className={`rm-request ${doorstep ? 'rm-request--doorstep' : ''}`}>
      <div className="rm-request__top">
        <span className="rm-request__icon">{r.serviceItem ? <ServiceIcon name={r.serviceItem.icon} /> : <VehicleIcon type={r.vehicleType} />}</span>
        <div className="rm-request__info">
          <Space size={6} wrap>
            <Tag color={doorstep ? 'purple' : 'red'} icon={doorstep ? <TbCalendarEvent /> : <TbBolt />}>
              {doorstep ? t.scheduled : t.emergency}
            </Tag>
            <Tag bordered={false}>{VEHICLE_LABEL[r.vehicleType]}</Tag>
          </Space>
          <strong className="rm-request__title">{r.serviceItem?.name ?? r.issueDescription}</strong>
          {r.serviceItem && <span className="rm-muted rm-text-sm rm-ellipsis-2">{r.issueDescription}</span>}
        </div>
        <div className="rm-request__distance">
          <strong>{r.distanceKm}</strong>
          <span>{t.away}</span>
        </div>
      </div>
      <div className="rm-request__meta">
        <span>
          <TbMapPin /> {r.address}
        </span>
        <span>{doorstep ? dateTime(r.scheduledAt) : fromNow(r.createdAt)}</span>
      </div>
      <div className="rm-request__actions">
        <Button size="large" onClick={() => navigate(`/mechanic/bookings/${r.id}`)}>
          {t.details}
        </Button>
        <Button
          type="primary"
          size="large"
          className="rm-accept-btn"
          icon={<TbCircleCheck />}
          disabled={disabled}
          loading={isLoading}
          onClick={async () => {
            try {
              await accept(r.id).unwrap();
              message.success('Job accepted');
              navigate(`/mechanic/bookings/${r.id}`);
            } catch (e) {
              message.error(apiError(e));
            }
          }}
        >
          {t.accept}
        </Button>
      </div>
    </Card>
  );
}

export default function MechanicHome() {
  const { t } = useMechanicLang();
  const { data: profile } = useMyMechanicProfileQuery();
  const { data: dash } = useMechanicDashboardQuery();
  const { data: active } = useActiveBookingQuery();
  const canWork = profile?.isOnline && profile?.kycStatus === 'APPROVED' && !profile?.walletBlocked && !active;
  const { data: requests = [], isFetching } = useOpenRequestsQuery(undefined, { skip: !canWork, pollingInterval: canWork ? 30000 : 0 });
  const navigate = useNavigate();

  return (
    <div className="rm-page">
      <PageTour id="mechanic-home" steps={TOUR} />
      <PageHeader
        icon={<TbTool />}
        title={profile?.isOnline ? t.online : t.offline}
        subtitle={profile?.isOnline ? t.newRequests : t.goOnline}
        extra={
          <div data-tour="online">
            <OnlineToggle />
          </div>
        }
      />

      <Space direction="vertical" size={12} className="rm-w-100 rm-mb-20">
        {profile?.kycStatus === 'PENDING' && (
          <Alert
            type="warning"
            showIcon
            message="KYC under review"
            description="Upload Aadhaar, driving licence and police verification in Profile. You can receive jobs once approved."
            action={<Link to="/mechanic/profile?tab=kyc">Upload documents</Link>}
          />
        )}
        {profile?.kycStatus === 'REJECTED' && (
          <Alert type="error" showIcon message="KYC rejected" description={profile.kycNote ?? 'Please re-upload clear documents.'} action={<Link to="/mechanic/profile?tab=kyc">Fix now</Link>} />
        )}
        {profile?.walletBlocked && (
          <Alert
            type="error"
            showIcon
            icon={<TbWallet />}
            message={`Dues above ${money(profile.duesLimit)} — new jobs paused`}
            description={
              profile.garage
                ? `${profile.garage.name} settles your dues. Ask your garage owner to clear them.`
                : 'Clear your platform dues from the wallet to start receiving jobs again.'
            }
            action={!profile.garage && <Link to="/mechanic/wallet">Pay dues</Link>}
          />
        )}
        {dash && !dash.policeVerified && profile?.kycStatus === 'APPROVED' && (
          <Alert type="info" showIcon message="Night jobs (10 PM – 6 AM) need police verification" description="Upload your police verification certificate in Profile to unlock night requests." />
        )}
      </Space>

      {active && (
        <Card className="rm-card rm-active-booking rm-mb-20">
          <div className="rm-active-booking__row">
            <div>
              <Typography.Text type="secondary">{t.activeJob}</Typography.Text>
              <Space size={8} wrap className="rm-w-100">
                <Typography.Title level={4} className="rm-m-0">
                  #{active.code}
                </Typography.Title>
                <StatusTag status={active.status} />
              </Space>
              <div className="rm-muted rm-text-sm">{active.address}</div>
            </div>
            <Button type="primary" size="large" icon={<TbArrowRight />} iconPosition="end" onClick={() => navigate(`/mechanic/bookings/${active.id}`)}>
              {t.continueJob}
            </Button>
          </div>
        </Card>
      )}

      <Row gutter={[16, 16]} className="rm-mb-20 rm-equal-row">
        <Col xs={12} lg={6}>
          <StatCard title="Today’s earning" value={money(dash?.today?.partnerEarnings)} icon={<TbCash />} tone="teal" />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard title="Total jobs" value={dash?.totalJobs ?? 0} icon={<TbTool />} tone="orange" />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard title="Rating" value={<span>{Number(dash?.rating ?? 0).toFixed(1)} <TbStarFilled className="rm-star" /></span>} icon={<TbStarFilled />} tone="amber" footer={`${dash?.ratingCount ?? 0} reviews`} />
        </Col>
        <Col xs={12} lg={6} data-tour="wallet">
          <StatCard
            title="Wallet"
            value={<span className={dash?.walletBalance < 0 ? 'rm-text-danger' : ''}>{money(dash?.walletBalance)}</span>}
            icon={<TbWallet />}
            tone={dash?.walletBlocked ? 'rose' : 'violet'}
            footer={`Dues limit ${money(dash?.duesLimit)}`}
            onClick={() => navigate('/mechanic/wallet')}
          />
        </Col>
      </Row>

      <Row gutter={[20, 20]}>
        <Col xs={24} xl={14}>
          <SectionCard title={t.newRequests} icon={<TbBolt />} data-tour="requests" extra={canWork && isFetching ? <span className="rm-muted rm-text-sm">Refreshing…</span> : null}>
            {!profile?.isOnline ? (
              <Empty description={t.goOnline} />
            ) : active ? (
              <Empty description={t.finishActive} />
            ) : !canWork ? (
              <Empty description="Complete the steps above to receive jobs" />
            ) : requests.length === 0 ? (
              <Empty
                description={
                  <div className="rm-empty-requests">
                    <p>{t.noRequests}</p>
                    <div className="rm-empty-requests__vehicles">
                      <span>{t.youRepair}:</span>
                      {(profile?.vehicleTypes ?? []).map((v) => (
                        <Tag key={v} color="green" bordered={false}>
                          {VEHICLE_LABEL[v]}
                        </Tag>
                      ))}
                    </div>
                    <Link to="/mechanic/profile?tab=kyc">{t.changeVehicles} →</Link>
                  </div>
                }
              />
            ) : (
              <div className="rm-request-list">
                {requests.map((r) => (
                  <RequestCard key={r.id} r={r} t={t} disabled={!canWork} />
                ))}
              </div>
            )}
          </SectionCard>
        </Col>
        <Col xs={24} xl={10}>
          <SectionCard title="Last 14 days">
            <TrendChart data={dash?.trend ?? []} />
          </SectionCard>
        </Col>
      </Row>
    </div>
  );
}
