import { Empty, Skeleton, Tooltip } from 'antd';
import { TbCheck, TbClock } from 'react-icons/tb';
import { ServiceIcon } from '@/components/common/ServiceIcon';
import { money } from '@/utils/format';

/** Grid of service cards (value = serviceItemId). Emergency cards show a price range; doorstep cards a fixed package price. */
export default function ServicePicker({ services = [], loading, value, onChange, allowNone }) {
  if (loading) return <Skeleton active paragraph={{ rows: 3 }} />;
  if (!services.length) return <Empty description="No services for this vehicle yet" />;
  return (
    <div className="rm-service-grid">
      {allowNone && (
        <button type="button" className={`rm-service-card ${!value ? 'rm-service-card--active' : ''}`} onClick={() => onChange?.(undefined)}>
          <span className="rm-service-card__icon rm-tone-navy">
            <ServiceIcon name="tool" />
          </span>
          <span className="rm-service-card__name">Not sure / Other</span>
          <span className="rm-service-card__price">Inspect first</span>
        </button>
      )}
      {services.map((s) => {
        const active = value === s.id;
        const price = s.category === 'DOORSTEP' ? money(s.basePrice) : `${money(s.basePrice)} – ${money(s.maxPrice ?? Math.round(s.basePrice * 1.5))}`;
        return (
          <Tooltip key={s.id} title={s.inclusions?.length ? s.inclusions.join(' · ') : s.description}>
            <button type="button" className={`rm-service-card ${active ? 'rm-service-card--active' : ''}`} onClick={() => onChange?.(active && allowNone ? undefined : s.id)}>
              {active && (
                <span className="rm-service-card__check">
                  <TbCheck />
                </span>
              )}
              <span className="rm-service-card__icon">
                <ServiceIcon name={s.icon} />
              </span>
              <span className="rm-service-card__name">{s.name}</span>
              <span className="rm-service-card__price">{price}</span>
              <span className="rm-service-card__meta">
                <TbClock /> ~{s.estimatedMinutes} min
              </span>
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}
