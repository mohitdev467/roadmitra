import { Button } from 'antd';
import { TbCheck, TbCrown } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import { VehicleIcon } from '@/components/common/ServiceIcon';
import { moneyWhole } from '@/utils/format';
import { useMembershipPlansQuery } from '../api/publicApi';
import Reveal, { SectionTitle } from './Reveal';

export default function MembershipSection() {
  const { data: plans = [] } = useMembershipPlansQuery();

  return (
    <section className="rm-section rm-section--dark" id="membership">
      <div className="rm-container">
        <div className="rm-membership">
          <Reveal className="rm-membership__intro">
            <SectionTitle
              light
              align="left"
              eyebrow="RSA Membership"
              title="One plan. A whole year of peace of mind."
              subtitle="Free emergency visits, zero convenience fee and discounts on doorstep service. Benefits apply automatically."
            />
            <img src="/images/membership.jpg" alt="RoadMitra RSA membership card" loading="lazy" className="rm-membership__img" />
          </Reveal>
          <div className="rm-membership__plans">
            {plans.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.08} className={`rm-plan rm-plan--dark ${p.isPopular ? 'rm-plan--popular' : ''}`}>
                {p.isPopular && <span className="rm-plan__badge">Most popular</span>}
                <span className="rm-plan__icon">
                  <VehicleIcon type={p.vehicleType} size={24} />
                </span>
                <h3>{p.name}</h3>
                <div className="rm-plan__price">
                  {moneyWhole(p.price)}
                  <span>/year</span>
                </div>
                <ul className="rm-plan__perks">
                  <li>
                    <TbCheck /> {p.freeVisits} free emergency visits
                  </li>
                  {p.serviceDiscountPercent > 0 && (
                    <li>
                      <TbCheck /> {p.serviceDiscountPercent}% off doorstep service
                    </li>
                  )}
                  {(p.perks ?? []).slice(0, 2).map((x) => (
                    <li key={x}>
                      <TbCheck /> {x}
                    </li>
                  ))}
                </ul>
                <Link to="/register">
                  <Button type={p.isPopular ? 'primary' : 'default'} block icon={<TbCrown />}>
                    Get {p.name.split(' ')[0]} plan
                  </Button>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
