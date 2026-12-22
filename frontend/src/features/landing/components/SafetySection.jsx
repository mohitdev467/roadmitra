import { TbId, TbKey, TbMapPinShare, TbMessageCircleOff, TbRosetteDiscountCheck, TbSos } from 'react-icons/tb';
import Reveal, { SectionTitle } from './Reveal';

const ITEMS = [
  { icon: <TbId />, title: 'Aadhaar & licence KYC', text: 'Every partner’s identity is checked before their first job.' },
  { icon: <TbRosetteDiscountCheck />, title: 'Police verification', text: 'Verified partners get a badge — and only they work at night.' },
  { icon: <TbKey />, title: 'OTP on arrival', text: 'The job starts only when the right mechanic is in front of you.' },
  { icon: <TbMapPinShare />, title: 'Share live trip', text: 'Send a tracking link to family. No app needed to follow along.' },
  { icon: <TbSos />, title: 'One-tap SOS', text: 'Our safety team gets your live location and calls you instantly.' },
  { icon: <TbMessageCircleOff />, title: 'Private chat', text: 'Talk in-app. Your number stays hidden once the job is over.' },
];

export default function SafetySection() {
  return (
    <section className="rm-section" id="safety">
      <div className="rm-container rm-safety">
        <Reveal className="rm-safety__media">
          <img src="/images/hero-slide-safety.jpg" alt="Verified RoadMitra mechanic helping a rider" loading="lazy" />
          <div className="rm-safety__badge">
            <TbSos /> Safety team on call 24×7
          </div>
        </Reveal>
        <div>
          <SectionTitle align="left" eyebrow="Safety" title="Built for riders travelling alone, at any hour" subtitle="Six layers of protection on every booking." />
          <div className="rm-safety__grid">
            {ITEMS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.06} className="rm-feature">
                <span className="rm-feature__icon">{s.icon}</span>
                <div>
                  <h4>{s.title}</h4>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
