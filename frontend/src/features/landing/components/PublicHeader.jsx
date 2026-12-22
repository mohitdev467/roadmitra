import { Button, Drawer } from 'antd';
import { useEffect, useState } from 'react';
import { TbMenu2 } from 'react-icons/tb';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/hooks';
import Logo from '@/components/common/Logo';
import { ROLE_HOME } from '@/config/constants';

const NAV = [
  { href: '#services', label: 'Services' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#membership', label: 'Membership' },
  { href: '#safety', label: 'Safety' },
  { href: '#partners', label: 'For Mechanics' },
  { href: '#fleet', label: 'For Fleets' },
];

export default function PublicHeader({ transparent = false }) {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(!transparent);
  const [open, setOpen] = useState(false);
  const onHome = useLocation().pathname === '/';

  useEffect(() => {
    if (!transparent) return undefined;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [transparent]);

  const links = NAV.map((n) => (
    <a key={n.href} href={onHome ? n.href : `/${n.href}`} onClick={() => setOpen(false)}>
      {n.label}
    </a>
  ));

  const actions = user ? (
    <Link to={ROLE_HOME[user.role]}>
      <Button type="primary">Open dashboard</Button>
    </Link>
  ) : (
    <>
      <Link to="/login">
        <Button type="text" className="rm-pub-header__login">
          Sign in
        </Button>
      </Link>
      <Link to="/register">
        <Button type="primary">Get help now</Button>
      </Link>
    </>
  );

  return (
    <header className={`rm-pub-header ${scrolled ? 'rm-pub-header--solid' : ''}`}>
      <div className="rm-container rm-pub-header__inner">
        <Logo light={!scrolled} />
        <nav className="rm-pub-header__nav">{links}</nav>
        <div className="rm-pub-header__actions">{actions}</div>
        <Button className="rm-pub-header__burger" type="text" icon={<TbMenu2 size={24} />} onClick={() => setOpen(true)} aria-label="Open menu" />
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} placement="right" width={280} title={<Logo />} className="rm-pub-drawer">
        <nav className="rm-pub-drawer__nav">{links}</nav>
        <div className="rm-pub-drawer__actions">{actions}</div>
      </Drawer>
    </header>
  );
}
