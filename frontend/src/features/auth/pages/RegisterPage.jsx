import { Alert, Button, Checkbox, Col, Form, Input, Progress, Row, Select, Typography } from 'antd';
import { useState } from 'react';
import { TbBuildingStore, TbLock, TbMail, TbPhone, TbTool, TbUser } from 'react-icons/tb';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '@/app/hooks';
import InfoTip from '@/components/common/InfoTip';
import Seo from '@/components/common/Seo';
import { ROLE_HOME, VEHICLES } from '@/config/constants';
import { palette } from '@/config/theme';
import { apiError } from '@/utils/format';
import { clean, digitsOnly, passwordStrength, rules } from '@/utils/validators';
import { useRegisterMutation } from '../api/authApi';
import { setCredentials } from '../authSlice';
import AuthLayout from './AuthLayout';

const ROLES = [
  { value: 'CUSTOMER', label: 'I need help', icon: <TbUser />, hint: 'Book mechanics for your vehicle' },
  { value: 'MECHANIC', label: 'I’m a Mechanic', icon: <TbTool />, hint: 'Receive nearby jobs and earn' },
  { value: 'GARAGE_OWNER', label: 'I own a Garage', icon: <TbBuildingStore />, hint: 'Manage your team and jobs' },
];

export default function RegisterPage() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(ROLES.find((r) => r.value === params.get('role'))?.value ?? 'CUSTOMER');
  const [error, setError] = useState(null);
  const [register, { isLoading }] = useRegisterMutation();
  const [form] = Form.useForm();
  const password = Form.useWatch('password', form);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const onFinish = async ({ confirmPassword, ...values }) => {
    setError(null);
    try {
      const body = { ...clean(values), email: values.email.trim().toLowerCase(), password: values.password, role, acceptTerms: !!values.acceptTerms };
      if (role === 'MECHANIC') body.acceptPartnerAgreement = !!values.acceptPartnerAgreement;
      else delete body.acceptPartnerAgreement;
      const res = await register(body).unwrap();
      dispatch(setCredentials(res));
      navigate(ROLE_HOME[res.user.role], { replace: true });
    } catch (err) {
      setError(apiError(err, 'Unable to create account'));
    }
  };

  const score = passwordStrength(password);

  return (
    <AuthLayout
      title="Create your account"
      subtitle="One account. Choose how you want to use RoadMitra."
      image={role === 'CUSTOMER' ? '/images/hero-slide-emergency.jpg' : '/images/partner-fleet.jpg'}
    >
      <Seo
        title="Create account"
        description="Sign up on RoadMitra to book verified roadside mechanics, or join as a mechanic or garage partner."
        path="/register"
      />
      <div className="rm-role-picker" role="radiogroup" aria-label="Account type">
        {ROLES.map((r) => (
          <button
            type="button"
            key={r.value}
            role="radio"
            aria-checked={role === r.value}
            title={r.hint}
            className={`rm-role-option ${role === r.value ? 'rm-role-option--active' : ''}`}
            onClick={() => setRole(r.value)}
          >
            <span className="rm-role-option__icon">{r.icon}</span>
            <span>{r.label}</span>
          </button>
        ))}
      </div>

      {error && <Alert type="error" message={error} showIcon className="rm-form-alert" />}

      <Form form={form} layout="vertical" size="large" onFinish={onFinish} requiredMark={false} validateTrigger="onBlur">
        <Form.Item name="name" label="Full name" rules={rules.name}>
          <Input prefix={<TbUser />} placeholder="Rahul Sharma" autoComplete="name" maxLength={120} />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="email" label="Email" rules={rules.email}>
              <Input prefix={<TbMail />} placeholder="you@example.com" autoComplete="email" inputMode="email" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="phone"
              label={
                <span className="rm-label-inline">
                  Mobile number <InfoTip title="Used for booking updates. It is masked from partners once a job is over." />
                </span>
              }
              rules={rules.phone}
              getValueFromEvent={digitsOnly}
            >
              <Input prefix={<TbPhone />} addonBefore="+91" maxLength={10} placeholder="9876543210" autoComplete="tel-national" inputMode="numeric" />
            </Form.Item>
          </Col>
        </Row>

        {role === 'MECHANIC' && (
          <Form.Item name="vehicleTypes" label="Vehicles you can repair" rules={[{ required: true, message: 'Select at least one vehicle type' }]}>
            <Select mode="multiple" placeholder="Select vehicle types" options={VEHICLES.map((v) => ({ value: v.value, label: v.label }))} />
          </Form.Item>
        )}

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="password" label="Password" rules={rules.password} validateTrigger={['onBlur', 'onChange']}>
              <Input.Password prefix={<TbLock />} placeholder="Create a password" autoComplete="new-password" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="confirmPassword" label="Confirm password" dependencies={['password']} rules={rules.confirmPassword()}>
              <Input.Password prefix={<TbLock />} placeholder="Repeat password" autoComplete="new-password" />
            </Form.Item>
          </Col>
        </Row>
        {password && (
          <div className="rm-strength">
            <Progress
              percent={score}
              showInfo={false}
              size="small"
              strokeColor={score < 60 ? palette.danger : score < 100 ? palette.amber : palette.teal}
            />
            <span>{score < 60 ? 'Weak' : score < 100 ? 'Almost there' : 'Strong password'}</span>
          </div>
        )}

        <Form.Item name="acceptTerms" valuePropName="checked" rules={rules.mustAccept('Please accept the Terms and Privacy Policy')}>
          <Checkbox>
            I agree to the{' '}
            <Link to="/legal/terms" target="_blank">
              Terms of Service
            </Link>
            ,{' '}
            <Link to="/legal/privacy" target="_blank">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link to="/legal/refund-policy" target="_blank">
              Cancellation &amp; Refund Policy
            </Link>
          </Checkbox>
        </Form.Item>
        {role === 'MECHANIC' && (
          <Form.Item name="acceptPartnerAgreement" valuePropName="checked" rules={rules.mustAccept('Please accept the Partner Agreement')}>
            <Checkbox>
              I accept the{' '}
              <Link to="/legal/partner-agreement" target="_blank">
                Partner Agreement
              </Link>{' '}
              (in-app payments, standard rates, wallet dues limit)
            </Checkbox>
          </Form.Item>
        )}

        <Button type="primary" htmlType="submit" block loading={isLoading}>
          Create account
        </Button>
      </Form>

      {role !== 'CUSTOMER' && (
        <Alert
          className="rm-form-alert rm-form-alert--after"
          type="info"
          showIcon
          message={
            role === 'MECHANIC'
              ? 'After sign up, upload your Aadhaar, licence and police verification in Profile. You can go online once approved.'
              : 'After sign up, add your garage and mechanic team from the dashboard.'
          }
        />
      )}

      <Typography.Paragraph className="rm-auth__switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </Typography.Paragraph>
    </AuthLayout>
  );
}
