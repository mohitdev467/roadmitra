import { Segmented } from 'antd';
import { useState } from 'react';
import { TbBan, TbFileInvoice, TbLock, TbMoon, TbPhoneOff, TbReceipt2, TbScale, TbX } from 'react-icons/tb';
import { VehicleIcon } from '@/components/common/ServiceIcon';
import { VEHICLES } from '@/config/constants';
import { usePricingPolicyQuery, usePublicPricingQuery } from '../api/publicApi';
import Reveal, { SectionTitle } from './Reveal';
import { money } from '@/utils/format';

/**
 * Transparent pricing + the rules that close common loopholes
 * (overcharging, cash bypass, fake bookings, no-shows).
 */
export default function PricingSection() {
  const { data: pricing = [] } = usePublicPricingQuery();
  const { data: policy } = usePricingPolicyQuery();
  const [vehicle, setVehicle] = useState('BIKE');
  const c = pricing.find((p) => p.vehicleType === vehicle);
  const free = policy?.freeCancelMinutes ?? 2;
  const billAbove = policy?.partBillRequiredAbove ?? 500;

  const RULES = [
    { icon: <TbScale />, title: 'Standard rate card', text: 'Every common job has a max price. Quotes above it are flagged in red before you approve.' },
    { icon: <TbReceipt2 />, title: 'Shop bill for parts', text: `Parts above ${money(billAbove)} need a photo of the shop bill, visible in your app.` },
    { icon: <TbFileInvoice />, title: '2-step pricing', text: 'Visit fee first, repair estimate second. Decline the estimate and pay only the visit.' },
    { icon: <TbPhoneOff />, title: 'Numbers stay private', text: 'Phone numbers are masked after the job and chat hides UPI IDs — no off-app deals.' },
    { icon: <TbBan />, title: 'Fair cancellations', text: `Free within ${free} min of acceptance. After that a small fee goes to the mechanic who travelled.` },
    { icon: <TbMoon />, title: 'Safe night service', text: `Between ${policy?.nightWindow?.from ?? '22:00'} and ${policy?.nightWindow?.to ?? '06:00'} only police-verified partners are assigned.` },
  ];

  return (
    <section className="rm-section" id="pricing">
      <div className="rm-container">
        <SectionTitle eyebrow="Transparent pricing" title="Know the price before anyone moves" subtitle="No hidden charges. No cash surprises. Every rupee shows up on your digital bill." />
        <div className="rm-pricing">
          <Reveal className="rm-price-card">
            <div className="rm-price-card__head">
              <Segmented
                block
                value={vehicle}
                onChange={setVehicle}
                options={VEHICLES.map((v) => ({
                  value: v.value,
                  label: (
                    <span className="rm-seg">
                      <VehicleIcon type={v.value} size={16} /> {v.short}
                    </span>
                  ),
                }))}
              />
            </div>
            {c ? (
              <>
                <div className="rm-price-card__hero">
                  <span>Visit & inspection</span>
                  <strong>{money(c.visitFee)}</strong>
                  <small>includes first {c.freeKm} km · then {money(c.perKmCharge)}/km</small>
                </div>
                <ul className="rm-price-card__list">
                  <li>
                    <span>Convenience fee</span>
                    <b>{money(c.platformFee)}</b>
                  </li>
                  <li>
                    <span>Repair / parts</span>
                    <b>As per approved estimate</b>
                  </li>
                  <li>
                    <span>Night surcharge (10 PM – 6 AM)</span>
                    <b>+{c.nightSurchargePercent}% on visit</b>
                  </li>
                  <li>
                    <span>Late cancellation</span>
                    <b>{money(c.cancellationFee)}</b>
                  </li>
                  <li className="rm-price-card__member">
                    <span>RSA members</span>
                    <b>Visit + fee FREE</b>
                  </li>
                </ul>
                <div className="rm-price-card__note">
                  <TbLock /> Pay only after the work, inside the app.
                </div>
              </>
            ) : (
              <div className="rm-center-pad rm-muted">Loading prices…</div>
            )}
          </Reveal>

          <div className="rm-rules">
            {RULES.map((r, i) => (
              <Reveal key={r.title} delay={i * 0.06} className="rm-rule">
                <span className="rm-rule__icon">{r.icon}</span>
                <div>
                  <h4>{r.title}</h4>
                  <p>{r.text}</p>
                </div>
              </Reveal>
            ))}
            <Reveal delay={0.4} className="rm-rule rm-rule--warn">
              <span className="rm-rule__icon">
                <TbX />
              </span>
              <div>
                <h4>Never pay a mechanic’s personal UPI</h4>
                <p>Payments outside the app aren’t covered by our guarantee. Report any such request in chat.</p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
