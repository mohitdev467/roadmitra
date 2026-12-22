import { TbCreditCard, TbFileInvoice, TbKey, TbMapPinPin } from 'react-icons/tb';
import Reveal, { SectionTitle } from './Reveal';

const STEPS = [
  { icon: <TbMapPinPin />, title: 'Share location', text: 'Pick your vehicle and problem. We ring the nearest verified mechanics, widening the search automatically.' },
  { icon: <TbKey />, title: 'Verify with OTP', text: 'Track the mechanic live. Share your 4-digit OTP only when they reach you — no fake visits.' },
  { icon: <TbFileInvoice />, title: 'Approve the estimate', text: 'Get a digital estimate with standard-rate checks and shop bills for parts. Nothing starts without your OK.' },
  { icon: <TbCreditCard />, title: 'Pay in-app & rate', text: 'UPI, cards or cash with a digital receipt. Your rating keeps every partner honest.' },
];

export default function HowItWorks() {
  return (
    <section className="rm-section rm-section--tint">
      <div className="rm-container">
        <SectionTitle eyebrow="How it works" title="From breakdown to back on the road" subtitle="Four simple steps, fully tracked." />
        <div className="rm-steps-grid">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1} className="rm-step-card">
              <span className="rm-step-card__num">{i + 1}</span>
              <span className="rm-step-card__icon">{s.icon}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
