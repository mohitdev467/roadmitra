import { Button } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { TbArrowRight, TbChevronLeft, TbChevronRight, TbClock, TbShieldCheck, TbStarFilled } from 'react-icons/tb';
import { Link } from 'react-router-dom';

const SLIDES = [
  {
    image: '/images/hero-slide-emergency.jpg',
    eyebrow: '24×7 Roadside help',
    title: (
      <>
        Stuck on the road? <span>Help arrives in 15 minutes.</span>
      </>
    ),
    text: 'Tyre puncture, dead battery or engine trouble — a verified mechanic comes to your exact location.',
    cta: { to: '/register', label: 'Get help now' },
    alt: { href: '#pricing', label: 'See prices' },
  },
  {
    image: '/images/hero-slide-doorstep.jpg',
    eyebrow: 'Doorstep servicing',
    title: (
      <>
        Service at home. <span>Fixed price, no surprises.</span>
      </>
    ),
    text: 'General service, oil change and battery check at your doorstep. Pick a slot, we bring the workshop.',
    cta: { to: '/register', label: 'Book a slot' },
    alt: { href: '#services', label: 'View packages' },
  },
  {
    image: '/images/hero-slide-safety.jpg',
    eyebrow: 'Safety first',
    title: (
      <>
        Police-verified mechanics. <span>Live tracking. SOS.</span>
      </>
    ),
    text: 'Share your trip with family, verify the mechanic with an OTP and reach our safety team with one tap.',
    cta: { to: '/register', label: 'Ride safe' },
    alt: { href: '#safety', label: 'How we keep you safe' },
  },
];

const INTERVAL = 6500;

export default function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const go = useCallback((d) => setIndex((i) => (i + d + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    if (paused) return undefined;
    const t = window.setTimeout(() => go(1), INTERVAL);
    return () => window.clearTimeout(t);
  }, [index, paused, go]);

  const s = SLIDES[index];

  return (
    <section className="rm-hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel">
      <AnimatePresence mode="sync">
        <motion.div
          key={s.image}
          className="rm-hero__bg"
          style={{ backgroundImage: `url(${s.image})` }}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 0.9 }, scale: { duration: 7, ease: 'linear' } }}
        />
      </AnimatePresence>
      <div className="rm-hero__overlay" />

      <div className="rm-container rm-hero__inner">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            className="rm-hero__copy"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="rm-hero__eyebrow">{s.eyebrow}</span>
            <h1>{s.title}</h1>
            <p>{s.text}</p>
            <div className="rm-hero__ctas">
              <Link to={s.cta.to}>
                <Button type="primary" size="large" icon={<TbArrowRight />} iconPosition="end">
                  {s.cta.label}
                </Button>
              </Link>
              <a href={s.alt.href}>
                <Button size="large" ghost>
                  {s.alt.label}
                </Button>
              </a>
            </div>
          </motion.div>
        </AnimatePresence>

        <motion.div className="rm-hero__trust" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <span>
            <TbStarFilled /> 4.8 avg rating
          </span>
          <span>
            <TbShieldCheck /> KYC verified partners
          </span>
          <span>
            <TbClock /> ~15 min arrival
          </span>
        </motion.div>
      </div>

      <div className="rm-hero__controls">
        <button type="button" onClick={() => go(-1)} aria-label="Previous slide">
          <TbChevronLeft />
        </button>
        <div className="rm-hero__dots">
          {SLIDES.map((sl, i) => (
            <button type="button" key={sl.image} className={i === index ? 'is-active' : ''} onClick={() => setIndex(i)} aria-label={`Slide ${i + 1}`}>
              {i === index && !paused && <motion.span key={index} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: INTERVAL / 1000, ease: 'linear' }} />}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => go(1)} aria-label="Next slide">
          <TbChevronRight />
        </button>
      </div>
    </section>
  );
}
