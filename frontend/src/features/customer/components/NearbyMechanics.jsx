import { Avatar, Empty, Skeleton, Tag, Tooltip } from 'antd';
import { TbCheck, TbClock, TbRoute, TbShieldCheck, TbStarFilled } from 'react-icons/tb';
import { fileUrl, initials, money } from '@/utils/format';

/**
 * Nearby verified mechanics. The API widens the radius automatically
 * (5 → 8 → 13 → 20 km) until someone is found. Picking one is optional:
 * without a pick, the request rings the nearest mechanics in waves.
 */
export default function NearbyMechanics({ list = [], loading, value, onChange }) {
  if (loading) return <Skeleton active avatar paragraph={{ rows: 2 }} />;
  if (!list.length)
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description="No mechanic online within 20 km right now. You can still send the request — we automatically widen search up to 50 km (Highway Mode) for 12 minutes, with 1033 NHAI helpline fallback."
      />
    );

  return (
    <div className="rm-mech-list">
      <button type="button" className={`rm-mech-card rm-mech-card--auto ${!value ? 'rm-mech-card--active' : ''}`} onClick={() => onChange?.(undefined)}>
        <span className="rm-mech-card__auto-icon">
          <TbRoute />
        </span>
        <div className="rm-mech-card__body">
          <strong>Fastest available (recommended)</strong>
          <span className="rm-muted rm-text-xs">We ring the {Math.min(5, list.length)} nearest mechanics first</span>
        </div>
        {!value && <TbCheck className="rm-mech-card__tick" />}
      </button>
      {list.map((m) => {
        const active = value === m.mechanicId;
        return (
          <button type="button" key={m.mechanicId} className={`rm-mech-card ${active ? 'rm-mech-card--active' : ''}`} onClick={() => onChange?.(active ? undefined : m.mechanicId)}>
            <Avatar size={44} src={fileUrl(m.avatarUrl)} className="rm-avatar">
              {initials(m.name)}
            </Avatar>
            <div className="rm-mech-card__body">
              <div className="rm-mech-card__name">
                <strong>{m.name}</strong>
                {m.policeVerified && (
                  <Tooltip title="Police verified">
                    <TbShieldCheck className="rm-text-teal" />
                  </Tooltip>
                )}
              </div>
              <div className="rm-mech-card__meta">
                <span>
                  <TbStarFilled className="rm-star" /> {Number(m.rating ?? 0).toFixed(1)}
                </span>
                <span>{m.totalJobs} jobs</span>
                <span>
                  <TbClock /> ~{m.etaMinutes} min
                </span>
                <span>{m.distanceKm} km</span>
              </div>
              {m.garage && (
                <Tag bordered={false} className="rm-mini-tag">
                  {m.garage.name}
                </Tag>
              )}
            </div>
            <div className="rm-mech-card__price">
              <span className="rm-muted rm-text-xs">Visit</span>
              <strong>{money(m.pricing?.visitFee)}</strong>
            </div>
            {active && <TbCheck className="rm-mech-card__tick" />}
          </button>
        );
      })}
    </div>
  );
}
