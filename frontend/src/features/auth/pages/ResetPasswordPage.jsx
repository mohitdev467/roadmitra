import { Alert, Button, Form, Input, Progress, Result } from 'antd';
import { useState } from 'react';
import { TbLock } from 'react-icons/tb';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Seo from '@/components/common/Seo';
import { palette } from '@/config/theme';
import { apiError } from '@/utils/format';
import { passwordStrength, rules } from '@/utils/validators';
import { useResetPasswordMutation } from '../api/authApi';
import AuthLayout from './AuthLayout';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const [reset, { isLoading }] = useResetPasswordMutation();
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);
  const [form] = Form.useForm();
  const password = Form.useWatch('password', form);
  const score = passwordStrength(password);

  if (!token || token.length < 20)
    return (
      <AuthLayout title="Invalid link" subtitle="This password reset link is incomplete.">
        <Result status="warning" title="Link is invalid or expired" extra={<Link to="/forgot-password">Request a new link</Link>} />
      </AuthLayout>
    );

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password you haven’t used before.">
      <Seo title="Reset password" noIndex />
      {done ? (
        <Result
          status="success"
          title="Password updated"
          subTitle="All other sessions were signed out. A confirmation email has been sent to you."
          extra={
            <Button type="primary" onClick={() => navigate('/login', { replace: true })}>
              Sign in now
            </Button>
          }
        />
      ) : (
        <>
          {error && (
            <Alert
              type="error"
              showIcon
              className="rm-form-alert"
              message={error}
              action={<Link to="/forgot-password">New link</Link>}
            />
          )}
          <Form
            form={form}
            layout="vertical"
            size="large"
            requiredMark={false}
            onFinish={async ({ password: pwd }) => {
              setError(null);
              try {
                await reset({ token, password: pwd }).unwrap();
                setDone(true);
              } catch (err) {
                setError(apiError(err, 'This link is invalid or has expired.'));
              }
            }}
          >
            <Form.Item name="password" label="New password" rules={rules.password}>
              <Input.Password prefix={<TbLock />} autoComplete="new-password" />
            </Form.Item>
            {password && (
              <div className="rm-strength">
                <Progress percent={score} showInfo={false} size="small" strokeColor={score < 60 ? palette.danger : score < 100 ? palette.amber : palette.teal} />
                <span>{score < 100 ? 'Use upper & lower case, a number and a symbol' : 'Strong password'}</span>
              </div>
            )}
            <Form.Item name="confirmPassword" label="Confirm new password" dependencies={['password']} rules={rules.confirmPassword()}>
              <Input.Password prefix={<TbLock />} autoComplete="new-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={isLoading}>
              Update password
            </Button>
          </Form>
        </>
      )}
    </AuthLayout>
  );
}
