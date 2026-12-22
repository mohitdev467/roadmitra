import { Button, Result, Spin } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAuth } from '@/app/hooks';
import Seo from '@/components/common/Seo';
import { ROLE_HOME } from '@/config/constants';
import { apiError } from '@/utils/format';
import { useVerifyEmailMutation } from '../api/authApi';
import { setUser } from '../authSlice';
import AuthLayout from './AuthLayout';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [verify] = useVerifyEmailMutation();
  const [state, setState] = useState({ status: 'loading' });
  const started = useRef(false);
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token) {
      setState({ status: 'error', message: 'Verification link is incomplete.' });
      return;
    }
    verify({ token })
      .unwrap()
      .then(() => setState({ status: 'success' }))
      .catch((e) => setState({ status: 'error', message: apiError(e, 'This link is invalid or has expired.') }));
  }, [token, verify]);

  useEffect(() => {
    if (state.status === 'success' && user && !user.isEmailVerified) dispatch(setUser({ ...user, isEmailVerified: true }));
  }, [state.status, user, dispatch]);

  return (
    <AuthLayout title="Email verification" subtitle="Securing your RoadMitra account.">
      <Seo title="Verify email" noIndex />
      {state.status === 'loading' && (
        <div className="rm-center-pad">
          <Spin size="large" />
        </div>
      )}
      {state.status === 'success' && (
        <Result
          status="success"
          title="Email verified"
          subTitle="Thanks! A welcome email is on its way."
          extra={
            <Button type="primary" onClick={() => navigate(user ? ROLE_HOME[user.role] : '/login')}>
              {user ? 'Go to dashboard' : 'Sign in'}
            </Button>
          }
        />
      )}
      {state.status === 'error' && (
        <Result
          status="warning"
          title="Could not verify"
          subTitle={`${state.message} Sign in and use “Resend link” on the banner to get a fresh email.`}
          extra={<Button onClick={() => navigate(user ? ROLE_HOME[user.role] : '/login')}>Continue</Button>}
        />
      )}
    </AuthLayout>
  );
}
