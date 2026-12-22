import { Alert, Button, Form, Input, Result, Typography } from 'antd';
import { useState } from 'react';
import { TbArrowLeft, TbMail } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import Seo from '@/components/common/Seo';
import { apiError } from '@/utils/format';
import { rules } from '@/utils/validators';
import { useForgotPasswordMutation } from '../api/authApi';
import DevOutbox from '../components/DevOutbox';
import AuthLayout from './AuthLayout';

export default function ForgotPasswordPage() {
  const [forgot, { isLoading }] = useForgotPasswordMutation();
  const [sentTo, setSentTo] = useState(null);
  const [error, setError] = useState(null);

  const onFinish = async ({ email }) => {
    setError(null);
    const normalised = email.trim().toLowerCase();
    try {
      await forgot({ email: normalised }).unwrap();
      setSentTo(normalised);
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <AuthLayout title="Forgot password?" subtitle="We’ll email you a secure link to set a new password.">
      <Seo title="Forgot password" noIndex />
      {sentTo ? (
        <>
          <Result
            status="success"
            title="Check your inbox"
            subTitle={`If an account exists for ${sentTo}, a reset link is on its way. The link is valid for 30 minutes and can be used once.`}
            extra={
              <Button onClick={() => setSentTo(null)} type="link">
                Didn’t get it? Send again
              </Button>
            }
          />
          <DevOutbox email={sentTo} match="reset" />
        </>
      ) : (
        <>
          {error && <Alert type="error" message={error} showIcon className="rm-form-alert" />}
          <Form layout="vertical" size="large" onFinish={onFinish} requiredMark={false} validateTrigger="onBlur">
            <Form.Item name="email" label="Registered email" rules={rules.email}>
              <Input prefix={<TbMail />} placeholder="you@example.com" autoComplete="email" inputMode="email" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={isLoading}>
              Send reset link
            </Button>
          </Form>
        </>
      )}
      <Typography.Paragraph className="rm-auth__switch">
        <Link to="/login">
          <TbArrowLeft /> Back to sign in
        </Link>
      </Typography.Paragraph>
    </AuthLayout>
  );
}
