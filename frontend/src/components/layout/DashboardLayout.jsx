import { Alert, App, Avatar, Button, Drawer, Dropdown, Grid, Layout, Menu, Tag, Tooltip } from 'antd';
import { Suspense, useState } from 'react';
import { TbHelpCircle, TbLayoutSidebarLeftCollapse, TbLayoutSidebarLeftExpand, TbLogout, TbMenu2, TbUser } from 'react-icons/tb';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAuth } from '@/app/hooks';
import FullPageLoader from '@/components/common/FullPageLoader';
import Logo from '@/components/common/Logo';
import { START_TOUR_EVENT } from '@/components/common/PageTour';
import { ROLE_COLOR, ROLE_HOME, ROLE_LABEL, SUPPORT_PHONE } from '@/config/constants';
import { useLogoutMutation, useResendVerificationMutation } from '@/features/auth/api/authApi';
import { loggedOut } from '@/features/auth/authSlice';
import { LanguageToggle, OnlineToggle } from '@/features/mechanic/components/OnlineToggle';
import RealtimeBridge from '@/features/realtime/RealtimeBridge';
import { baseApi } from '@/services/http/baseApi';
import { disconnectSocket } from '@/services/socket';
import { apiError, fileUrl, firstName, initials } from '@/utils/format';
import { MENUS } from './menus';

const { Sider, Header, Content } = Layout;

function SideMenu({ menu, selected, onNavigate }) {
  return (
    <Menu
      theme="dark"
      mode="inline"
      selectedKeys={[selected]}
      items={menu.map((m) => ({ key: m.key, icon: m.icon, label: <span data-tour={m.tour}>{m.label}</span> }))}
      onClick={({ key }) => onNavigate(key)}
    />
  );
}

function HelpBox() {
  return (
    <div className="rm-sider__help">
      <strong>Need help?</strong>
      <p>Take a guided tour of this page or call {SUPPORT_PHONE}.</p>
      <Button block icon={<TbHelpCircle />} onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))}>
        Take a tour
      </Button>
    </div>
  );
}

function VerifyEmailBanner() {
  const { user } = useAuth();
  const [resend, { isLoading, isSuccess }] = useResendVerificationMutation();
  const { message } = App.useApp();
  const [hidden, setHidden] = useState(false);
  if (!user || user.isEmailVerified || hidden) return null;
  return (
    <Alert
      className="rm-banner"
      type="warning"
      showIcon
      closable
      onClose={() => setHidden(true)}
      message={`Please verify your email (${user.email}) to secure your account and receive receipts.`}
      action={
        <Button
          size="small"
          loading={isLoading}
          disabled={isSuccess}
          onClick={() =>
            resend()
              .unwrap()
              .then((r) => message.success(r.message ?? 'Verification email sent'))
              .catch((e) => message.error(apiError(e)))
          }
        >
          {isSuccess ? 'Email sent' : 'Resend link'}
        </Button>
      }
    />
  );
}

export default function DashboardLayout() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const screens = Grid.useBreakpoint();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [logout] = useLogoutMutation();

  if (!user) return null;
  const menu = MENUS[user.role];
  const home = ROLE_HOME[user.role];
  const isMobile = !screens.lg;

  const selected =
    [...menu].sort((a, b) => b.key.length - a.key.length).find((m) => location.pathname === m.key || location.pathname.startsWith(`${m.key}/`))?.key ??
    home;

  const go = (key) => {
    setDrawer(false);
    navigate(key);
  };

  const doLogout = async () => {
    await logout()
      .unwrap()
      .catch(() => undefined);
    disconnectSocket();
    dispatch(loggedOut());
    dispatch(baseApi.util.resetApiState());
    navigate('/login', { replace: true });
  };

  return (
    <Layout className="rm-shell">
      <RealtimeBridge />
      {!isMobile && (
        <Sider width={256} collapsedWidth={84} collapsed={collapsed} trigger={null} className="rm-sider">
          <div className="rm-sider__brand">
            <Logo to={home} compact={collapsed} light />
          </div>
          <SideMenu menu={menu} selected={selected} onNavigate={go} />
          {!collapsed && <HelpBox />}
        </Sider>
      )}
      <Drawer
        open={isMobile && drawer}
        onClose={() => setDrawer(false)}
        placement="left"
        width={280}
        className="rm-mobile-drawer"
        closable={false}
        styles={{ body: { padding: 0 } }}
      >
        <div className="rm-sider__brand">
          <Logo to={home} light />
        </div>
        <SideMenu menu={menu} selected={selected} onNavigate={go} />
        <HelpBox />
      </Drawer>

      <Layout>
        <Header className="rm-header">
          <div className="rm-header__left">
            {isMobile ? (
              <>
                <Button type="text" icon={<TbMenu2 size={22} />} onClick={() => setDrawer(true)} aria-label="Open menu" />
                <Logo to={home} compact />
              </>
            ) : (
              <Button
                type="text"
                icon={collapsed ? <TbLayoutSidebarLeftExpand size={20} /> : <TbLayoutSidebarLeftCollapse size={20} />}
                onClick={() => setCollapsed(!collapsed)}
                aria-label="Toggle sidebar"
              />
            )}
            {screens.sm && (
              <Tag color={ROLE_COLOR[user.role]} bordered={false} className={`rm-role-tag rm-role-tag--${user.role}`}>
                {ROLE_LABEL[user.role]}
              </Tag>
            )}
          </div>

          <div className="rm-header__right">
            {user.role === 'MECHANIC' && (
              <>
                {screens.md && <LanguageToggle />}
                <OnlineToggle compact={!screens.sm} />
              </>
            )}
            {screens.sm && (
              <Tooltip title="Take a guided tour">
                <Button shape="circle" icon={<TbHelpCircle size={18} />} onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))} />
              </Tooltip>
            )}
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  { key: 'profile', icon: <TbUser />, label: 'My Profile', onClick: () => navigate(`${home}/profile`) },
                  ...(user.role === 'MECHANIC' && !screens.md
                    ? [{ key: 'lang', label: <LanguageToggle />, disabled: true }]
                    : []),
                  { type: 'divider' },
                  { key: 'logout', icon: <TbLogout />, label: 'Logout', onClick: doLogout },
                ],
              }}
            >
              <button type="button" className="rm-user-chip" data-tour="user-menu">
                <Avatar src={fileUrl(user.avatarUrl)} className="rm-avatar">
                  {initials(user.name)}
                </Avatar>
                {screens.md && <span>{firstName(user.name)}</span>}
              </button>
            </Dropdown>
          </div>
        </Header>
        <Content className="rm-content">
          <VerifyEmailBanner />
          <Suspense fallback={<FullPageLoader />}>
            <Outlet />
          </Suspense>
        </Content>
      </Layout>
    </Layout>
  );
}
