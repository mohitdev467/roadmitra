import { TbBrandFacebook, TbBrandInstagram, TbBrandLinkedin, TbBrandX, TbMail, TbPhone } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import Logo from '@/components/common/Logo';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '@/config/constants';

export default function PublicFooter() {
  return (
    <footer className="rm-footer">
      <div className="rm-container rm-footer__grid">
        <div className="rm-footer__brand">
          <Logo light />
          <p>Verified mechanics at your location in minutes — for bikes, cars, autos and trucks across India.</p>
          <div className="rm-footer__social">
            <a href="https://x.com" aria-label="X" target="_blank" rel="noreferrer">
              <TbBrandX />
            </a>
            <a href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noreferrer">
              <TbBrandInstagram />
            </a>
            <a href="https://facebook.com" aria-label="Facebook" target="_blank" rel="noreferrer">
              <TbBrandFacebook />
            </a>
            <a href="https://linkedin.com" aria-label="LinkedIn" target="_blank" rel="noreferrer">
              <TbBrandLinkedin />
            </a>
          </div>
        </div>
        <div>
          <h4>Services</h4>
          <a href="/#services">Tyre puncture</a>
          <a href="/#services">Battery jumpstart</a>
          <a href="/#services">Doorstep servicing</a>
          <a href="/#services">Oil change</a>
        </div>
        <div>
          <h4>Company</h4>
          <a href="/#membership">RSA membership</a>
          <a href="/#partners">Become a partner</a>
          <a href="/#fleet">Fleet solutions</a>
          <Link to="/register">Create account</Link>
        </div>
        <div>
          <h4>Legal</h4>
          <Link to="/legal/terms">Terms of service</Link>
          <Link to="/legal/privacy">Privacy policy</Link>
          <Link to="/legal/refund-policy">Cancellation & refunds</Link>
          <Link to="/legal/partner-agreement">Partner agreement</Link>
        </div>
        <div>
          <h4>Support</h4>
          <a href={`tel:${SUPPORT_PHONE}`}>
            <TbPhone /> {SUPPORT_PHONE}
          </a>
          <a href={`mailto:${SUPPORT_EMAIL}`}>
            <TbMail /> {SUPPORT_EMAIL}
          </a>
          <span className="rm-footer__muted">24×7 for emergencies</span>
        </div>
      </div>
      <div className="rm-container rm-footer__bottom">
        <span>© {new Date().getFullYear()} RoadMitra Technologies Pvt. Ltd.</span>
        <span className="rm-footer__india">
          Made in India
          <svg className="rm-footer__flag" viewBox="0 0 24 16" width="22" height="15" aria-hidden="true">
            <rect width="24" height="5.33" fill="#FF9933" rx="1.5" />
            <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
            <rect y="10.67" width="24" height="5.33" fill="#138808" rx="1.5" />
            <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.7" />
            <circle cx="12" cy="8" r="0.5" fill="#000080" />
          </svg>
        </span>
      </div>
    </footer>
  );
}
