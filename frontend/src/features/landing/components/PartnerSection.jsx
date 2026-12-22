import { Button } from 'antd';
import { TbBellRinging, TbCash, TbLanguage, TbUsersGroup } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import Reveal, { SectionTitle } from './Reveal';

const POINTS = [
  { icon: <TbBellRinging />, title: 'Jobs near you', text: 'Loud voice alert in Hindi for every nearby request. One big button to accept.' },
  { icon: <TbCash />, title: 'Visit fee always paid', text: 'Even if the customer declines the repair, you earn the visit & inspection fee.' },
  { icon: <TbLanguage />, title: 'Simple, in Hindi', text: 'The partner app works in Hindi and English, built for on-road use.' },
  { icon: <TbUsersGroup />, title: 'Garage owners welcome', text: 'Add your team, assign jobs and track everyone live on one map.' },
];

export default function PartnerSection() {
  return (
    <section className="rm-section rm-section--tint" id="partners">
      <div className="rm-container rm-partner">
        <div>
          <SectionTitle align="left" eyebrow="For mechanics & garages" title="More jobs. Fair pay. Zero marketing cost." subtitle="Join thousands of partners earning on RoadMitra." />
          <div className="rm-partner__grid">
            {POINTS.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.06} className="rm-feature">
                <span className="rm-feature__icon rm-tone-teal">{p.icon}</span>
                <div>
                  <h4>{p.title}</h4>
                  <p>{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="rm-partner__ctas">
            <Link to="/register?role=MECHANIC">
              <Button type="primary" size="large">
                Join as mechanic
              </Button>
            </Link>
            <Link to="/register?role=GARAGE_OWNER">
              <Button size="large">Register garage</Button>
            </Link>
          </div>
        </div>
        <Reveal className="rm-partner__media">
          <img src="/images/partner-fleet.jpg" alt="RoadMitra partner mechanics team" loading="lazy" />
        </Reveal>
      </div>
    </section>
  );
}
