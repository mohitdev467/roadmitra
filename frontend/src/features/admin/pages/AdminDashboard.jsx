import { Col, Row } from 'antd';
import {
  TbAlertOctagon,
  TbBriefcase,
  TbBuildingStore,
  TbCash,
  TbClipboardList,
  TbCrown,
  TbMap2,
  TbReceiptTax,
  TbTool,
  TbUsers,
  TbWallet,
} from 'react-icons/tb';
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
import { useAdminDashboardQuery, useAdminLiveQuery } from '../api/adminApi';

const TOUR = [
  { target: '[data-tour="alerts"]', title: 'Needs attention', description: 'Open SOS alerts, partner dues and pending KYC. Click a card to act.' },
  { target: '[data-tour="revenue"]', title: 'Revenue', description: 'Commission + convenience fee from paid jobs, and RSA membership sales.' },
  { target: '[data-tour="map"]', title: 'Live fleet', description: 'Every online mechanic, updated in real time.' },
];

export default function AdminDashboard() {
  const { data } = useAdminDashboardQuery(undefined, { pollingInterval: 60000 });
  const { data: live = [] } = useAdminLiveQuery(undefined, { pollingInterval: 30000 });
  const navigate = useNavigate();
  const count = (role) => data?.usersByRole?.find((r) => r.role === role)?.count ?? 0;
  const type = (t) => data?.byType?.find((r) => r.type === t)?.count ?? 0;

  return (
    <div className="rm-page">
      <PageTour id="admin-dashboard" steps={TOUR} />
      <PageHeader icon={<TbClipboardList />} title="Platform overview" subtitle="Bookings, partners, safety and revenue in one place." />

      <Row gutter={[16, 16]} className="rm-mb-20 rm-equal-row" data-tour="alerts">
        <Col xs={12} lg={6}>
          <StatCard title="Open SOS" value={data?.safety?.openSos ?? 0} icon={<TbAlertOctagon />} tone={data?.safety?.openSos ? 'rose' : 'teal'} onClick={() => navigate('/admin/sos')} />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard
            title="Partner dues"
            value={money(data?.partnerDues?.total)}
            icon={<TbWallet />}
            tone="amber"
            footer={`${data?.partnerDues?.blocked ?? 0} blocked above ${money(data?.partnerDues?.limit)}`}
            onClick={() => navigate('/admin/dues')}
          />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard title="Pending KYC" value={data?.mechanics?.pendingKyc ?? 0} icon={<TbTool />} tone="violet" footer={`${data?.garages?.pendingVerification ?? 0} garages to verify`} onClick={() => navigate('/admin/mechanics')} />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard title="New fleet leads" value={data?.leads?.new ?? 0} icon={<TbBriefcase />} tone="navy" onClick={() => navigate('/admin/leads')} />
        </Col>
      </Row>

      <Row gutter={[16, 16]} className="rm-mb-20 rm-equal-row" data-tour="revenue">
        <Col xs={12} lg={6}>
          <StatCard title="GMV (paid)" value={money(data?.totals?.gmv)} icon={<TbCash />} tone="teal" footer={`${data?.totals?.totalBookings ?? 0} bookings`} />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard title="Platform revenue" value={money(data?.totals?.commission)} icon={<TbReceiptTax />} tone="orange" info="Commission + convenience fee from paid jobs" />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard
            title="RSA memberships"
            value={money(data?.memberships?.revenue)}
            icon={<TbCrown />}
            tone="violet"
            footer={`${data?.memberships?.active ?? 0} active`}
            onClick={() => navigate('/admin/memberships')}
          />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard
            title="Users"
            value={count('CUSTOMER')}
            icon={<TbUsers />}
            tone="navy"
            footer={`${count('MECHANIC')} mechanics · ${count('GARAGE_OWNER')} owners`}
            onClick={() => navigate('/admin/users')}
          />
        </Col>
      </Row>

      <Row gutter={[20, 20]}>
        <Col xs={24} xl={15}>
          <SectionCard title="Last 14 days" extra={<span className="rm-muted rm-text-sm">Emergency {type('EMERGENCY')} · Doorstep {type('DOORSTEP')}</span>}>
            <TrendChart data={data?.trend ?? []} />
          </SectionCard>
        </Col>
        <Col xs={24} xl={9}>
          <SectionCard title="Bookings by status">
            <StatusBreakdown statuses={data?.statuses ?? []} />
          </SectionCard>
        </Col>
        <Col xs={24}>
          <SectionCard
            title="Live fleet"
            icon={<TbMap2 />}
            data-tour="map"
            extra={
              <span className="rm-muted rm-text-sm">
                <TbBuildingStore /> {data?.garages?.total ?? 0} garages · {data?.mechanics?.online ?? 0}/{data?.mechanics?.total ?? 0} mechanics online
              </span>
            }
          >
            <MapView
              center={live[0] ? { lat: live[0].latitude, lng: live[0].longitude } : DEFAULT_CENTER}
              pins={live.map((m) => ({ id: m.userId, lat: m.latitude, lng: m.longitude, kind: m.isAvailable ? 'mechanic' : 'busy', label: m.user?.name }))}
              height={380}
            />
          </SectionCard>
        </Col>
      </Row>
    </div>
  );
}
