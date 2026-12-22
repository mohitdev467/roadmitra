import { Alert, App, Avatar, Button, Card, Col, Form, Input, InputNumber, Progress, Row, Segmented, Select, Tabs, Tag } from 'antd';
import { useEffect } from 'react';
import { TbId, TbLock, TbShieldCheck, TbUser } from 'react-icons/tb';
import { useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAuth } from '@/app/hooks';
import FileUpload from '@/components/common/FileUpload';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import { KYC_COLOR, ROLE_LABEL, SKILLS, VEHICLES } from '@/config/constants';
import { palette } from '@/config/theme';
import { useChangePasswordMutation, useUpdateProfileMutation } from '@/features/auth/api/authApi';
import { setUser } from '@/features/auth/authSlice';
import { useMyMechanicProfileQuery, useUpdateMechanicProfileMutation } from '@/features/mechanic/api/mechanicApi';
import { apiError, fileUrl, initials } from '@/utils/format';
import { clean, digitsOnly, passwordStrength, rules } from '@/utils/validators';

const IMAGE_ONLY = 'image/jpeg,image/png,image/webp';

function AccountTab() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const [update, { isLoading }] = useUpdateProfileMutation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const avatar = Form.useWatch('avatarUrl', form);

  return (
    <Row gutter={[20, 20]}>
      <Col xs={24} lg={8}>
        <Card className="rm-card rm-profile-card">
          <Avatar size={88} src={fileUrl(avatar ?? user.avatarUrl)} className="rm-avatar">
            {initials(user.name)}
          </Avatar>
          <h3>{user.name}</h3>
          <Tag color="green">{ROLE_LABEL[user.role]}</Tag>
          <span className="rm-muted rm-text-sm">{user.email}</span>
          {user.isEmailVerified ? <Tag color="green">Email verified</Tag> : <Tag color="gold">Email not verified</Tag>}
        </Card>
      </Col>
      <Col xs={24} lg={16}>
        <SectionCard title="Personal details" icon={<TbUser />}>
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{
              name: user.name,
              phone: user.phone,
              avatarUrl: user.avatarUrl ?? undefined,
              emergencyContactName: user.emergencyContactName ?? undefined,
              emergencyContactPhone: user.emergencyContactPhone ?? undefined,
            }}
            onFinish={async (v) => {
              try {
                const body = clean(v);
                body.emergencyContactName = body.emergencyContactName ?? null;
                body.emergencyContactPhone = body.emergencyContactPhone ?? null;
                const res = await update(body).unwrap();
                dispatch(setUser({ ...user, ...res }));
                message.success('Profile updated');
              } catch (e) {
                message.error(apiError(e));
              }
            }}
          >
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item name="name" label="Full name" rules={rules.name}>
                  <Input maxLength={120} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="phone" label="Mobile" rules={rules.phone} getValueFromEvent={digitsOnly}>
                  <Input addonBefore="+91" maxLength={10} inputMode="numeric" />
                </Form.Item>
              </Col>
              <Col xs={24}>
                <Form.Item name="avatarUrl" label="Profile photo">
                  <FileUpload label="Upload photo" accept={IMAGE_ONLY} />
                </Form.Item>
              </Col>
              {user.role === 'CUSTOMER' && (
                <>
                  <Col xs={24}>
                    <Alert type="info" showIcon className="rm-mb-16" message="Emergency contact" description="Our safety team calls this person if you press SOS during a booking." />
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="emergencyContactName"
                      label="Contact name"
                      dependencies={['emergencyContactPhone']}
                      rules={[
                        { pattern: rules.name[1].pattern, message: rules.name[1].message },
                        ({ getFieldValue }) => ({
                          validator: (_, v) => (!getFieldValue('emergencyContactPhone') || v ? Promise.resolve() : Promise.reject(new Error('Add the contact’s name'))),
                        }),
                      ]}
                    >
                      <Input maxLength={120} placeholder="E.g. Priya Sharma" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="emergencyContactPhone"
                      label="Contact mobile"
                      getValueFromEvent={digitsOnly}
                      dependencies={['emergencyContactName']}
                      rules={[
                        ...rules.optionalPhone,
                        ({ getFieldValue }) => ({
                          validator: (_, v) => (!getFieldValue('emergencyContactName') || v ? Promise.resolve() : Promise.reject(new Error('Add the contact’s mobile'))),
                        }),
                      ]}
                    >
                      <Input addonBefore="+91" maxLength={10} inputMode="numeric" />
                    </Form.Item>
                  </Col>
                </>
              )}
            </Row>
            <Button type="primary" htmlType="submit" loading={isLoading}>
              Save changes
            </Button>
          </Form>
        </SectionCard>
      </Col>
    </Row>
  );
}

function SecurityTab() {
  const [change, { isLoading }] = useChangePasswordMutation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const pwd = Form.useWatch('newPassword', form);
  const score = passwordStrength(pwd);

  return (
    <Row>
      <Col xs={24} lg={14}>
        <SectionCard title="Change password" icon={<TbLock />}>
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            onFinish={async ({ currentPassword, newPassword }) => {
              try {
                await change({ currentPassword, newPassword }).unwrap();
                form.resetFields();
                message.success('Password changed. A confirmation email was sent.');
              } catch (e) {
                message.error(apiError(e));
              }
            }}
          >
            <Form.Item name="currentPassword" label="Current password" rules={[{ required: true, message: 'Enter your current password' }]}>
              <Input.Password autoComplete="current-password" />
            </Form.Item>
            <Form.Item
              name="newPassword"
              label="New password"
              dependencies={['currentPassword']}
              rules={[
                ...rules.password,
                ({ getFieldValue }) => ({
                  validator: (_, v) => (!v || v !== getFieldValue('currentPassword') ? Promise.resolve() : Promise.reject(new Error('Must be different from the current password'))),
                }),
              ]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
            {pwd && <Progress percent={score} showInfo={false} size="small" strokeColor={score < 60 ? palette.danger : score < 100 ? palette.amber : palette.teal} className="rm-mb-16" />}
            <Form.Item name="confirm" label="Confirm new password" dependencies={['newPassword']} rules={rules.confirmPassword('newPassword')}>
              <Input.Password autoComplete="new-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={isLoading}>
              Update password
            </Button>
          </Form>
        </SectionCard>
      </Col>
    </Row>
  );
}

function KycTab() {
  const { data: p } = useMyMechanicProfileQuery();
  const [update, { isLoading }] = useUpdateMechanicProfileMutation();
  const { message } = App.useApp();
  const [form] = Form.useForm();

  useEffect(() => {
    if (p)
      form.setFieldsValue({
        vehicleTypes: p.vehicleTypes,
        skills: p.skills ?? [],
        experienceYears: p.experienceYears,
        bio: p.bio ?? undefined,
        aadhaarLast4: p.aadhaarLast4 ?? undefined,
        drivingLicenseNo: p.drivingLicenseNo ?? undefined,
        aadhaarDocUrl: p.aadhaarDocUrl ?? undefined,
        licenseDocUrl: p.licenseDocUrl ?? undefined,
        policeCertUrl: p.policeCertUrl ?? undefined,
        preferredLanguage: p.preferredLanguage ?? 'hi',
      });
  }, [p, form]);

  if (!p) return null;
  const locked = p.kycStatus === 'APPROVED';

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      onFinish={async (v) => {
        try {
          const body = clean(v);
          if (body.drivingLicenseNo) body.drivingLicenseNo = body.drivingLicenseNo.toUpperCase();
          await update(body).unwrap();
          message.success(locked ? 'Work profile saved' : 'Saved. Our team reviews documents within 24 hours.');
        } catch (e) {
          message.error(apiError(e));
        }
      }}
    >
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={12}>
          <SectionCard title="Work profile" icon={<TbUser />}>
            <Form.Item name="preferredLanguage" label="App language">
              <Segmented
                options={[
                  { value: 'hi', label: 'हिन्दी' },
                  { value: 'en', label: 'English' },
                ]}
              />
            </Form.Item>
            <Form.Item name="vehicleTypes" label="Vehicles you repair" rules={[{ required: true, message: 'Select at least one' }]}>
              <Select mode="multiple" options={VEHICLES.map((v) => ({ value: v.value, label: v.label }))} />
            </Form.Item>
            <Form.Item name="skills" label="Skills">
              <Select mode="multiple" options={SKILLS.map((s) => ({ value: s, label: s }))} maxCount={12} />
            </Form.Item>
            <Form.Item name="experienceYears" label="Experience (years)" rules={[{ required: true, message: 'Enter experience' }, { type: 'number', min: 0, max: 60 }]}>
              <InputNumber min={0} max={60} precision={0} className="rm-w-100" />
            </Form.Item>
            <Form.Item name="bio" label="About you" rules={[{ max: 500 }]}>
              <Input.TextArea rows={3} maxLength={500} showCount placeholder="E.g. 8 years with Honda service centre, expert in scooters" />
            </Form.Item>
          </SectionCard>
        </Col>
        <Col xs={24} lg={12}>
          <SectionCard
            title="KYC & verification"
            icon={<TbId />}
            extra={
              <span className="rm-tag-row">
                <Tag color={KYC_COLOR[p.kycStatus]}>{p.kycStatus}</Tag>
                {p.policeVerified && (
                  <Tag color="blue" icon={<TbShieldCheck />}>
                    Police verified
                  </Tag>
                )}
              </span>
            }
          >
            {p.kycStatus === 'REJECTED' && <Alert type="error" showIcon className="rm-mb-16" message="Rejected" description={p.kycNote} />}
            {locked && <Alert type="success" showIcon className="rm-mb-16" message="KYC approved. Contact support to change identity documents." />}
            <Row gutter={12}>
              <Col xs={24} sm={10}>
                <Form.Item
                  name="aadhaarLast4"
                  label="Aadhaar (last 4)"
                  getValueFromEvent={digitsOnly}
                  rules={[{ required: !locked, message: 'Required' }, { pattern: /^\d{4}$/, message: '4 digits' }]}
                >
                  <Input maxLength={4} inputMode="numeric" disabled={locked} placeholder="1234" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={14}>
                <Form.Item name="drivingLicenseNo" label="Driving licence no." rules={[{ required: !locked, message: 'Required' }, ...rules.drivingLicense]} normalize={(v) => v?.toUpperCase()}>
                  <Input maxLength={20} disabled={locked} placeholder="MH12 20190012345" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="aadhaarDocUrl" label="Aadhaar card (photo / PDF)" rules={[{ required: !locked, message: 'Upload Aadhaar' }]}>
              <FileUpload label="Upload Aadhaar" disabled={locked} />
            </Form.Item>
            <Form.Item name="licenseDocUrl" label="Driving licence" rules={[{ required: !locked, message: 'Upload licence' }]}>
              <FileUpload label="Upload licence" disabled={locked} />
            </Form.Item>
            <Form.Item name="policeCertUrl" label="Police verification certificate" extra="Required for night-time jobs and the ‘Police verified’ badge customers trust." className="rm-mb-0">
              <FileUpload label="Upload certificate" disabled={p.policeVerified} />
            </Form.Item>
          </SectionCard>
        </Col>
      </Row>
      <div className="rm-form-footer">
        <Button type="primary" size="large" htmlType="submit" loading={isLoading}>
          Save work profile
        </Button>
      </div>
    </Form>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'account';

  const items = [
    { key: 'account', label: 'Account', children: <AccountTab /> },
    ...(user.role === 'MECHANIC' ? [{ key: 'kyc', label: 'Work & KYC', children: <KycTab /> }] : []),
    { key: 'security', label: 'Security', children: <SecurityTab /> },
  ];

  return (
    <div className="rm-page">
      <PageHeader icon={<TbUser />} title="Profile" subtitle="Manage your account, security and verification." />
      <Tabs activeKey={tab} onChange={(k) => setParams({ tab: k }, { replace: true })} items={items} className="rm-tabs" destroyOnHidden />
    </div>
  );
}
