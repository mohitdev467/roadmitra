import { App, Avatar, Button, Card, Checkbox, Descriptions, Drawer, Form, Input, Segmented, Space, Table, Tag } from 'antd';
import { useState } from 'react';
import { TbCheck, TbExternalLink, TbId, TbSearch, TbShieldCheck, TbStarFilled, TbX } from 'react-icons/tb';
import PageHeader from '@/components/common/PageHeader';
import { KYC_COLOR, VEHICLE_LABEL } from '@/config/constants';
import { useDebounce } from '@/hooks/useDebounce';
import { apiError, dateOnly, fileUrl, initials, money } from '@/utils/format';
import { useAdminMechanicsQuery, useSetKycMutation } from '../api/adminApi';

const Doc = ({ url, label }) =>
  url ? (
    <Button size="small" icon={<TbExternalLink />} href={fileUrl(url)} target="_blank">
      {label}
    </Button>
  ) : (
    <Tag>Missing {label.toLowerCase()}</Tag>
  );

function KycDrawer({ m, onClose }) {
  const [setKyc, { isLoading }] = useSetKycMutation();
  const [form] = Form.useForm();
  const decision = Form.useWatch('kycStatus', form);
  const { message } = App.useApp();
  if (!m) return null;

  return (
    <Drawer open={!!m} onClose={onClose} title={`KYC · ${m.user?.name}`} width={520} destroyOnHidden>
      <Descriptions column={1} size="small" className="rm-desc rm-mb-16">
        <Descriptions.Item label="Email">{m.user?.email}</Descriptions.Item>
        <Descriptions.Item label="Phone">+91 {m.user?.phone}</Descriptions.Item>
        <Descriptions.Item label="Vehicles">{m.vehicleTypes.map((v) => VEHICLE_LABEL[v]).join(', ')}</Descriptions.Item>
        <Descriptions.Item label="Experience">{m.experienceYears} years</Descriptions.Item>
        <Descriptions.Item label="Aadhaar (last 4)">{m.aadhaarLast4 ?? '—'}</Descriptions.Item>
        <Descriptions.Item label="Driving licence">{m.drivingLicenseNo ?? '—'}</Descriptions.Item>
        <Descriptions.Item label="Garage">{m.garage?.name ?? 'Independent'}</Descriptions.Item>
        <Descriptions.Item label="Agreement">{m.agreementAcceptedAt ? `Accepted ${dateOnly(m.agreementAcceptedAt)}` : 'Not accepted'}</Descriptions.Item>
      </Descriptions>
      <Space wrap className="rm-mb-20">
        <Doc url={m.aadhaarDocUrl} label="Aadhaar" />
        <Doc url={m.licenseDocUrl} label="Licence" />
        <Doc url={m.policeCertUrl} label="Police cert" />
      </Space>
      <Form
        form={form}
        layout="vertical"
        initialValues={{ kycStatus: m.kycStatus === 'PENDING' ? 'APPROVED' : m.kycStatus, policeVerified: m.policeVerified, kycNote: m.kycNote ?? undefined }}
        onFinish={async (v) => {
          try {
            await setKyc({ id: m.id, kycStatus: v.kycStatus, policeVerified: v.policeVerified, kycNote: v.kycStatus === 'REJECTED' ? v.kycNote.trim() : undefined }).unwrap();
            message.success('KYC updated. The mechanic has been notified.');
            onClose();
          } catch (e) {
            message.error(apiError(e));
          }
        }}
      >
        <Form.Item name="kycStatus" label="Decision">
          <Segmented
            block
            options={[
              { value: 'APPROVED', label: <span className="rm-seg"><TbCheck /> Approve</span> },
              { value: 'REJECTED', label: <span className="rm-seg"><TbX /> Reject</span> },
              { value: 'PENDING', label: 'Pending' },
            ]}
          />
        </Form.Item>
        <Form.Item name="policeVerified" valuePropName="checked">
          <Checkbox disabled={!m.policeCertUrl}>Police verification checked (enables night jobs & badge)</Checkbox>
        </Form.Item>
        {decision === 'REJECTED' && (
          <Form.Item name="kycNote" label="Reason shown to the mechanic" rules={[{ required: true, whitespace: true, message: 'Explain what to fix' }, { min: 5, max: 300, message: '5–300 characters' }]}>
            <Input.TextArea rows={3} maxLength={300} showCount placeholder="E.g. Licence photo is blurry. Please upload a clear photo." />
          </Form.Item>
        )}
        <Button type="primary" htmlType="submit" block size="large" loading={isLoading} disabled={decision === 'APPROVED' && (!m.aadhaarDocUrl || !m.licenseDocUrl)}>
          Save decision
        </Button>
        {decision === 'APPROVED' && (!m.aadhaarDocUrl || !m.licenseDocUrl) && <div className="rm-muted rm-text-xs rm-mt-8">Aadhaar and licence are required to approve.</div>}
      </Form>
    </Drawer>
  );
}

export default function AdminMechanics() {
  const [kycStatus, setKycStatus] = useState('PENDING');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim(), 400);
  const { data, isFetching } = useAdminMechanicsQuery({ page, limit: 15, kycStatus: kycStatus === 'ALL' ? undefined : kycStatus, search: q || undefined });
  const [review, setReview] = useState(null);

  const columns = [
    {
      title: 'Mechanic',
      key: 'm',
      render: (_, m) => (
        <div className="rm-cell-main">
          <Avatar src={fileUrl(m.user?.avatarUrl)} className="rm-avatar">
            {initials(m.user?.name)}
          </Avatar>
          <div>
            <div className="rm-strong">
              {m.user?.name} {m.policeVerified && <TbShieldCheck className="rm-text-teal" title="Police verified" />}
            </div>
            <div className="rm-muted rm-text-xs">{m.garage?.name ?? 'Independent'}</div>
          </div>
        </div>
      ),
    },
    { title: 'KYC', dataIndex: 'kycStatus', key: 'k', render: (k) => <Tag color={KYC_COLOR[k]}>{k}</Tag> },
    { title: 'Online', key: 'o', responsive: ['md'], render: (_, m) => (m.isOnline ? <Tag color="green">Online</Tag> : <Tag>Offline</Tag>) },
    {
      title: 'Rating',
      key: 'r',
      responsive: ['lg'],
      render: (_, m) => (
        <span>
          <TbStarFilled className="rm-star" /> {Number(m.rating).toFixed(1)} · {m.totalJobs} jobs
        </span>
      ),
    },
    {
      title: 'Wallet',
      dataIndex: 'walletBalance',
      key: 'w',
      responsive: ['lg'],
      render: (w, m) => (m.garageId ? <span className="rm-muted">Garage</span> : <span className={w < 0 ? 'rm-text-danger' : ''}>{money(w)}</span>),
    },
    {
      title: '',
      key: 'a',
      align: 'right',
      render: (_, m) => (
        <Button icon={<TbId />} onClick={() => setReview(m)}>
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="rm-page">
      <PageHeader icon={<TbShieldCheck />} title="Mechanics & KYC" subtitle="Approve only after checking Aadhaar and licence. Police verification unlocks night jobs." />
      <Card className="rm-card" classNames={{ body: 'rm-card__body--flush' }}>
        <div className="rm-toolbar">
          <Input allowClear prefix={<TbSearch />} placeholder="Search name, email or phone" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="rm-toolbar__search" />
          <Segmented
            value={kycStatus}
            onChange={(v) => {
              setKycStatus(v);
              setPage(1);
            }}
            options={['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((v) => ({ value: v, label: v[0] + v.slice(1).toLowerCase() }))}
          />
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data?.items ?? []}
          loading={isFetching}
          pagination={{ current: page, pageSize: 15, total: data?.total ?? 0, onChange: setPage, hideOnSinglePage: true }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
      <KycDrawer m={review} onClose={() => setReview(null)} />
    </div>
  );
}
