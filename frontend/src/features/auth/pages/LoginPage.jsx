import { Alert, Button, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { TbLock, TbMail } from 'react-icons/tb';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/app/hooks';
import Seo from '@/components/common/Seo';
import { DEMO_ACCOUNTS, ROLE_HOME } from '@/config/constants';
import { apiError } from '@/utils/format';
import { rules } from '@/utils/validators';
import { useLoginMutation } from '../api/authApi';
import { setCredentials } from '../authSlice';
import AuthLayout from './AuthLayout';

export default function LoginPage() {
  const [form] = Form.useForm();
  const [login, { isLoading }] = useLoginMutation();
  const [error, setError] = useState(null);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const from = useLocation().state?.from;

  const onFinish = async (values) => {
    setError(null);
    try {
      const res = await login({ email: values.email.trim().toLowerCase(), password: values.password }).unwrap();
      dispatch(setCredentials(res));
      const home = ROLE_HOME[res.user.role];
      navigate(from && from.startsWith(home) ? from : home, { replace: true });
    } catch (err) {
      setError(apiError(err, 'Unable to sign in'));
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to book a mechanic or manage your work.">
      <Seo title="Sign in" description="Sign in to your RoadMitra account." path="/login" />
      {error && <Alert type="error" message={error} showIcon className="rm-form-alert" />}
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} requiredMark={false} validateTrigger="onBlur">
        <Form.Item name="email" label="Email" rules={rules.email}>
          <Input prefix={<TbMail />} placeholder="you@example.com" autoComplete="email" inputMode="email" />
        </Form.Item>
        <Form.Item
          name="password"
          label={
            <div className="rm-label-row">
              <span>Password</span>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
          }
          rules={[{ required: true, message: 'Enter your password' }]}
        >
          <Input.Password prefix={<TbLock />} placeholder="••••••••" autoComplete="current-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={isLoading}>
          Sign in
        </Button>
      </Form>
      <Typography.Paragraph className="rm-auth__switch">
        New to RoadMitra? <Link to="/register">Create an account</Link>
      </Typography.Paragraph>

      {import.meta.env.DEV && (
        <div className="rm-demo-box">
          <Typography.Text strong>Demo accounts (dev only)</Typography.Text>
          <div className="rm-demo-box__list">
            {DEMO_ACCOUNTS.map((a) => (
              <Button key={a.email} size="small" onClick={() => form.setFieldsValue({ email: a.email, password: a.password })}>
                {a.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
