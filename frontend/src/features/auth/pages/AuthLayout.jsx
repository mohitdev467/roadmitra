import { Typography } from 'antd';
import { motion } from 'framer-motion';
import { TbCircleCheckFilled } from 'react-icons/tb';
import Logo from '@/components/common/Logo';

const POINTS = ['KYC & police verified mechanics', 'Live tracking with OTP-secured visits', 'Standard rate card — no hidden charges'];

export default function AuthLayout({ title, subtitle, children, image = '/images/hero-slide-emergency.jpg' }) {
  return (
    <div className="rm-auth">
      <aside className="rm-auth__art" style={{ backgroundImage: `url(${image})` }}>
        <div className="rm-auth__art-overlay" />
        <div className="rm-auth__art-content">
          <Logo light />
          <div>
            <h2>Help on the road, in minutes.</h2>
            <ul>
              {POINTS.map((t) => (
                <li key={t}>
                  <TbCircleCheckFilled /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
      <main className="rm-auth__form">
        <motion.div className="rm-auth__card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div className="rm-auth__mobile-logo">
            <Logo />
          </div>
          <div className="rm-auth__heading">
            <Typography.Title level={2}>{title}</Typography.Title>
            {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
          </div>
          {children}
        </motion.div>
      </main>
    </div>
  );
}
