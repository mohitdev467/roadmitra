import { App as AntApp, ConfigProvider } from 'antd';
import enGB from 'antd/locale/en_GB';
import { useEffect } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Provider } from 'react-redux';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { theme } from '@/config/theme';
import AssistantWidget from '@/features/assistant/components/AssistantWidget';
import { useRefreshMutation } from '@/features/auth/api/authApi';
import { loggedOut, setCredentials } from '@/features/auth/authSlice';
import { useAppDispatch } from './hooks';
import AppRoutes from './router';
import { store } from './store';

// Refresh tokens rotate on use, so the boot refresh must run exactly once (StrictMode mounts effects twice).
let sessionRestoreStarted = false;

/** Restores the session on page load using the httpOnly refresh cookie. */
function SessionBootstrap() {
  const dispatch = useAppDispatch();
  const [refresh] = useRefreshMutation();

  useEffect(() => {
    if (sessionRestoreStarted) return;
    sessionRestoreStarted = true;
    refresh()
      .unwrap()
      .then((res) => dispatch(setCredentials(res)))
      .catch(() => dispatch(loggedOut()));
  }, [dispatch, refresh]);

  return null;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0 });
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <Provider store={store}>
      <HelmetProvider>
        <ConfigProvider theme={theme} locale={enGB}>
          <AntApp notification={{ maxCount: 4 }}>
            <BrowserRouter>
              <SessionBootstrap />
              <ScrollToTop />
              <AppRoutes />
              <AssistantWidget />
            </BrowserRouter>
          </AntApp>
        </ConfigProvider>
      </HelmetProvider>
    </Provider>
  );
}
