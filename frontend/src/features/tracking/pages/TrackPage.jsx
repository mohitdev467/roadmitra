import { Avatar, Card, Result, Skeleton, Space, Tag, Timeline } from 'antd';
import { TbRosetteDiscountCheck, TbShieldCheck, TbStarFilled } from 'react-icons/tb';
import { Link, useParams } from 'react-router-dom';
import Logo from '@/components/common/Logo';
import MapView from '@/components/common/MapView';
import Seo from '@/components/common/Seo';
import StatusTag from '@/components/common/StatusTag';
import { STATUS_META, VEHICLE_LABEL } from '@/config/constants';
import { useTrackPublicQuery } from '@/features/bookings/api/bookingApi';
import { dateTime, fileUrl, fromNow, initials } from '@/utils/format';

/** Public live-trip page for family members. Never shows phone numbers. */
export default function TrackPage() {
  const { token } = useParams();
  const { data: t, isLoading, error } = useTrackPublicQuery(token, { pollingInterval: 15000 });

  return (
    <div className="rm-track">
      <Seo title="Live trip" noIndex />
      <header className="rm-track__header">
        <Logo />
        <span className="rm-muted rm-text-sm">Live trip sharing</span>
      </header>
      <main className="rm-track__main">
        {isLoading ? (
          <Skeleton active paragraph={{ rows: 8 }} />
        ) : error || !t ? (
          <Result status="404" title="Link not found" subTitle="This tracking link is invalid or has expired." extra={<Link to="/">Go to RoadMitra</Link>} />
        ) : (
          <Space direction="vertical" size={16} className="rm-w-100">
            <Card className="rm-card">
              <Space size={8} wrap>
                <strong className="rm-text-lg">#{t.code}</strong>
                <StatusTag status={t.status} />
                <Tag bordered={false}>{VEHICLE_LABEL[t.vehicleType]}</Tag>
              </Space>
              <p className="rm-muted rm-mb-0 rm-mt-8">{t.live ? STATUS_META[t.status]?.hint : 'This trip has ended. Live location is no longer shared.'}</p>
            </Card>

            {t.live && t.destination && (
              <MapView
                center={t.destination}
                height={360}
                pins={[
                  { id: 'd', ...t.destination, kind: 'customer', label: 'Service location' },
                  ...(t.mechanicLocation ? [{ id: 'm', lat: t.mechanicLocation.lat, lng: t.mechanicLocation.lng, kind: 'mechanic', label: t.mechanic?.name }] : []),
                ]}
                route={t.mechanicLocation ? [t.mechanicLocation, t.destination] : undefined}
              />
            )}
            {t.mechanicLocation?.at && <span className="rm-muted rm-text-xs">Mechanic location updated {fromNow(t.mechanicLocation.at)}</span>}

            {t.mechanic && (
              <Card className="rm-card rm-party">
                <div className="rm-party__row">
                  <Avatar size={56} src={fileUrl(t.mechanic.avatarUrl)} className="rm-avatar">
                    {initials(t.mechanic.name)}
                  </Avatar>
                  <div className="rm-party__info">
                    <span className="rm-muted rm-text-xs">Mechanic</span>
                    <strong>{t.mechanic.name}</strong>
                    <div className="rm-party__meta">
                      <span>
                        <TbStarFilled className="rm-star" /> {Number(t.mechanic.rating ?? 0).toFixed(1)}
                      </span>
                      <span>{t.mechanic.totalJobs} jobs</span>
                      {t.mechanic.garage && <span>{t.mechanic.garage}</span>}
                    </div>
                  </div>
                </div>
                <div className="rm-party__badges">
                  {t.mechanic.kycVerified && (
                    <Tag color="green" icon={<TbShieldCheck />}>
                      KYC verified
                    </Tag>
                  )}
                  {t.mechanic.policeVerified && (
                    <Tag color="blue" icon={<TbRosetteDiscountCheck />}>
                      Police verified
                    </Tag>
                  )}
                </div>
              </Card>
            )}

            <Card className="rm-card" title="Timeline">
              <Timeline
                items={[...t.timeline].reverse().map((e, i) => ({
                  color: i === 0 ? 'green' : 'gray',
                  children: (
                    <>
                      <strong>{STATUS_META[e.status]?.label ?? e.status}</strong>
                      <div className="rm-muted rm-text-xs">{dateTime(e.at)}</div>
                    </>
                  ),
                }))}
              />
            </Card>
          </Space>
        )}
      </main>
    </div>
  );
}
