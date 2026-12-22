import { Segmented, Skeleton } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { TbBolt, TbCalendarEvent, TbCheck, TbClock } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import { ServiceIcon } from '@/components/common/ServiceIcon';
import { VEHICLES } from '@/config/constants';
import { useServicesQuery } from '@/features/bookings/api/bookingApi';
import { money } from '@/utils/format';
import { SectionTitle } from './Reveal';

export default function ServicesSection() {
  const [vehicle, setVehicle] = useState('BIKE');
  const [category, setCategory] = useState('EMERGENCY');
  const { data = [], isLoading } = useServicesQuery({ vehicleType: vehicle, category });

  return (
    <section className="rm-section" id="services">
      <div className="rm-container">
        <SectionTitle
          eyebrow="Services"
          title="Emergency help or doorstep service"
          subtitle="Standard rate card for every job. Mechanics can’t overcharge — anything above our rate is flagged to you before work starts."
        />
        <div className="rm-services__filters">
          <Segmented
            size="large"
            value={category}
            onChange={setCategory}
            options={[
              { value: 'EMERGENCY', label: <span className="rm-seg"><TbBolt /> On-spot emergency</span> },
              { value: 'DOORSTEP', label: <span className="rm-seg"><TbCalendarEvent /> Doorstep service</span> },
            ]}
          />
          <Segmented size="large" value={vehicle} onChange={setVehicle} options={VEHICLES.map((v) => ({ value: v.value, label: v.short }))} />
        </div>

        {isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={`${vehicle}-${category}`} className="rm-services__grid" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              {data.map((s, i) => (
                <motion.article key={s.id} className="rm-svc" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <span className={`rm-svc__icon ${category === 'DOORSTEP' ? 'rm-tone-violet' : 'rm-tone-orange'}`}>
                    <ServiceIcon name={s.icon} size={26} />
                  </span>
                  <h3>{s.name}</h3>
                  <p>{s.description ?? (s.inclusions ?? []).slice(0, 2).join(' · ')}</p>
                  {s.inclusions?.length > 0 && category === 'DOORSTEP' && (
                    <ul>
                      {s.inclusions.slice(0, 4).map((x) => (
                        <li key={x}>
                          <TbCheck /> {x}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="rm-svc__foot">
                    <strong>{category === 'DOORSTEP' ? money(s.basePrice) : `${money(s.basePrice)} – ${money(s.maxPrice ?? Math.round(s.basePrice * 1.5))}`}</strong>
                    <span>
                      <TbClock /> {s.estimatedMinutes} min
                    </span>
                  </div>
                </motion.article>
              ))}
            </motion.div>
          </AnimatePresence>
        )}
        <div className="rm-center rm-mt-24">
          <Link to="/register" className="rm-link-cta">
            Book now — pay after the job →
          </Link>
        </div>
      </div>
    </section>
  );
}
