import { motion } from 'framer-motion';

/** Fades content up when it scrolls into view (once). */
export default function Reveal({ children, delay = 0, y = 24, className, as = 'div' }) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  );
}

export function SectionTitle({ eyebrow, title, subtitle, align = 'center', light }) {
  return (
    <Reveal className={`rm-sec-title rm-sec-title--${align} ${light ? 'rm-sec-title--light' : ''}`}>
      {eyebrow && <span className="rm-eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </Reveal>
  );
}
