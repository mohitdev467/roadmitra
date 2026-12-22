import { Col, Empty, Row } from 'antd';
import { TbBuildingStore, TbCash, TbClipboardList, TbMap2, TbStarFilled, TbUsers, TbWallet } from 'react-icons/tb';
import { useNavigate } from 'react-router-dom';
import MapView from '@/components/common/MapView';
import PageHeader from '@/components/common/PageHeader';
import PageTour from '@/components/common/PageTour';
import SectionCard from '@/components/common/SectionCard';
import StatCard from '@/components/common/StatCard';
import StatusBreakdown from '@/components/common/StatusBreakdown';
import TrendChart from '@/components/common/TrendChart';
import { DEFAULT_CENTER } from '@/config/constants';
import { money } from '@/utils/format';
import { useMyGaragesQuery, useOwnerDashboardQuery, useOwnerLiveQuery } from '../api/ownerApi';

const TOUR = [
  { target: '[data-tour="stats"]', title: 'Your business at a glance', description: 'Revenue, team status and wallet for all your garages.' },
  { target: '[data-tour="map"]', title: 'Live team map', description: 'See where your online mechanics are right now.' },
];

export default function OwnerDashboard() {
  const { data } = useOwnerDashboardQuery();
  const { data: garages = [] } = useMyGaragesQuery();
  const { data: live = [] } = useOwnerLiveQuery(undefined, { pollingInterval: 30000 });
  const navigate = useNavigate();

  const center = garages[0] ? { lat: garages[0].latitude, lng: garages[0].longitude } : DEFAULT_CENTER;
  const pins = [
    ...garages.map((g) => ({ id: `g-${g.id}`, lat: g.latitude, lng: g.longitude, kind: 'garage', label: g.name })),
    ...live.map((m) => ({ id: m.userId, lat: m.latitude, lng: m.longitude, kind: m.isAvailable ? 'mechanic' : 'busy', label: `${m.user?.name} · ${m.isAvailable ? 'Free' : 'On a job'}` })),
  ];

  return (
    <div className="rm-page">
      <PageTour id="owner-dashboard" steps={TOUR} />
      <PageHeader icon={<TbBuildingStore />} title="Garage dashboard" subtitle="Track your garages, team and earnings." />
      {data?.garages === 0 && (
        <SectionCard className="rm-mb-20">
          <Empty description="Add your first garage to start receiving nearby jobs">
            <a onClick={() => navigate('/owner/garages')}>Add garage →</a>
          </Empty>
        </SectionCard>
      )}
      <Row gutter={[16, 16]} className="rm-mb-20 rm-equal-row" data-tour="stats">
        <Col xs={12} lg={6}>
          <StatCard title="Partner earnings" value={money(data?.totals?.partnerEarnings)} icon={<TbCash />} tone="teal" />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard title="Jobs" value={data?.totals?.totalBookings ?? 0} icon={<TbClipboardList />} tone="orange" onClick={() => navigate('/owner/bookings')} />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard
            title="Team online"
            value={`${data?.team?.online ?? 0}/${data?.team?.total ?? 0}`}
            icon={<TbUsers />}
            tone="violet"
            footer={`${data?.team?.busy ?? 0} on a job`}
            onClick={() => navigate('/owner/team')}
          />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard
            title="Wallet"
            value={<span className={data?.walletBalance < 0 ? 'rm-text-danger' : ''}>{money(data?.walletBalance)}</span>}
            icon={<TbWallet />}
            tone="navy"
            footer={<span><TbStarFilled className="rm-star" /> {Number(data?.totals?.avgRating ?? 0).toFixed(1)} avg rating</span>}
            onClick={() => navigate('/owner/wallet')}
          />
        </Col>
      </Row>
      <Row gutter={[20, 20]}>
        <Col xs={24} xl={14}>
          <SectionCard title="Live team map" icon={<TbMap2 />} data-tour="map">
            <MapView center={center} pins={pins} height={360} />
          </SectionCard>
        </Col>
        <Col xs={24} xl={10}>
          <SectionCard title="Bookings by status">
            <StatusBreakdown statuses={data?.statuses ?? []} />
          </SectionCard>
        </Col>
        <Col xs={24}>
          <SectionCard title="Last 14 days revenue">
            <TrendChart data={data?.trend ?? []} />
          </SectionCard>
        </Col>
      </Row>
    </div>
  );
}
