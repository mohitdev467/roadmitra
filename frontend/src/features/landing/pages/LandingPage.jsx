import { Button } from 'antd';
import { animate, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { TbArrowRight, TbPhoneCall } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import Seo from '@/components/common/Seo';
import { SUPPORT_PHONE } from '@/config/constants';
import FleetSection from '../components/FleetSection';
import HeroSlider from '../components/HeroSlider';
import HowItWorks from '../components/HowItWorks';
import MembershipSection from '../components/MembershipSection';
import PartnerSection from '../components/PartnerSection';
import PricingSection from '../components/PricingSection';
import PublicFooter from '../components/PublicFooter';
import PublicHeader from '../components/PublicHeader';
import Reveal from '../components/Reveal';
import SafetySection from '../components/SafetySection';
import ServicesSection from '../components/ServicesSection';
import TestimonialsFaq from '../components/TestimonialsFaq';

const STATS = [
  { value: 15, suffix: ' min', label: 'Average arrival' },
  { value: 2500, suffix: '+', label: 'Verified mechanics' },
  { value: 40, suffix: '+', label: 'Cities' },
  { value: 4.8, suffix: '★', label: 'Customer rating', decimals: 1 },
];

function Counter({ value, suffix, decimals = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return undefined;
    const c = animate(0, value, { duration: 1.6, ease: 'easeOut', onUpdate: setN });
    return () => c.stop();
  }, [inView, value]);
  return (
    <strong ref={ref}>
      {n.toLocaleString('en-IN', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}
      {suffix}
    </strong>
  );
}

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'AutoRepair',
  name: 'RoadMitra',
  description: 'On-demand roadside assistance and doorstep vehicle service in India.',
  areaServed: 'IN',
  telephone: SUPPORT_PHONE,
  priceRange: '₹₹',
  openingHours: 'Mo-Su 00:00-23:59',
};

export default function LandingPage() {
  return (
    <div className="rm-landing">
      <Seo
        title="RoadMitra — Roadside assistance & doorstep vehicle service in minutes"
        description="Tyre puncture, battery jumpstart, oil change and doorstep servicing for bikes, cars, autos and trucks. Verified mechanics, transparent prices, live tracking."
        path="/"
        image="/images/hero-slide-emergency.jpg"
      />
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(JSON_LD)}</script>
      </Helmet>
      <PublicHeader transparent />
      <main>
        <HeroSlider />

        <section className="rm-stats-strip">
          <div className="rm-container rm-stats-strip__grid">
            {STATS.map((s) => (
              <div key={s.label} className="rm-stats-strip__item">
                <Counter {...s} />
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </section>

        <ServicesSection />
        <HowItWorks />
        <PricingSection />
        <MembershipSection />
        <SafetySection />
        <PartnerSection />
        <FleetSection />
        <TestimonialsFaq />

        <section className="rm-cta">
          <Reveal className="rm-container rm-cta__inner">
            <div>
              <h2>Breakdown right now?</h2>
              <p>Create a free account in 30 seconds and get a verified mechanic to your location.</p>
            </div>
            <div className="rm-cta__actions">
              <Link to="/register">
                <Button size="large" className="rm-btn-light" icon={<TbArrowRight />} iconPosition="end">
                  Get help now
                </Button>
              </Link>
              <a href={`tel:${SUPPORT_PHONE}`}>
                <Button size="large" ghost icon={<TbPhoneCall />}>
                  {SUPPORT_PHONE}
                </Button>
              </a>
            </div>
          </Reveal>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
