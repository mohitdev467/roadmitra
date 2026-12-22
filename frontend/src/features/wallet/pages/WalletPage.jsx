import { Alert, App, Button, Card, Col, Empty, Form, InputNumber, Modal, Row, Segmented, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { TbArrowDownLeft, TbArrowUpRight, TbBuildingStore, TbPlus, TbWallet } from 'react-icons/tb';
import { useAuth } from '@/app/hooks';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import StatCard from '@/components/common/StatCard';
import { useVerifyPaymentMutation } from '@/features/bookings/api/bookingApi';
import { openCheckout } from '@/services/payments/checkout';
import { apiError, dateTime, money } from '@/utils/format';
import { useWalletQuery, useWalletTopupMutation } from '../api/walletApi';

/**
 * Partner settlement wallet. Online jobs credit the partner's earning;
 * cash jobs debit the platform share. Below the dues limit new jobs pause
 * until the partner tops up (anti cash-bypass rule).
 */
export default function WalletPage() {
  const { user } = useAuth();
  const [ownerId, setOwnerId] = useState();
  const [page, setPage] = useState(1);
  const { data, isFetching } = useWalletQuery({ ownerId, page, limit: 10 });
  const [topup, { isLoading }] = useWalletTopupMutation();
  const [verify, { isLoading: verifying }] = useVerifyPaymentMutation();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const { modal, message } = App.useApp();

  if (data?.managedBy)
    return (
      <div className="rm-page">
        <PageHeader icon={<TbWallet />} title="Wallet" />
        <Card className="rm-card">
          <Empty
            image={<TbBuildingStore size={56} className="rm-muted" />}
            description={
              <>
                <Typography.Title level={5}>Managed by {data.managedBy}</Typography.Title>
                <Typography.Text type="secondary">Your garage settles commission and payouts. Contact your garage owner for earnings.</Typography.Text>
              </>
            }
          />
        </Card>
      </div>
    );

  const wallets = data?.wallets ?? [];
  const selected = wallets.find((w) => w.ownerId === (ownerId ?? data?.selectedOwnerId)) ?? wallets[0];
  const limit = data?.duesLimit ?? 500;

  const pay = async ({ amount }) => {
    try {
      const order = await topup({ amount, ownerId: selected?.ownerId }).unwrap();
      setOpen(false);
      const res = await openCheckout({ order, modal, title: 'Wallet top-up', prefill: { name: user?.name, email: user?.email, contact: user?.phone } });
      await verify({ orderId: order.orderId, ...res }).unwrap();
      message.success('Wallet topped up');
    } catch (e) {
      if (e?.message !== 'cancelled') message.error(apiError(e, e?.message));
    }
  };

  const columns = [
    {
      title: 'Transaction',
      key: 'reason',
      render: (_, t) => (
        <div className="rm-cell-main">
          <span className={`rm-cell-icon ${t.type === 'CREDIT' ? 'rm-tone-teal' : 'rm-tone-rose'}`}>{t.type === 'CREDIT' ? <TbArrowDownLeft /> : <TbArrowUpRight />}</span>
          <div>
            <div className="rm-strong">{t.reason}</div>
            <div className="rm-muted rm-text-xs">{dateTime(t.createdAt)}</div>
          </div>
        </div>
      ),
    },
    {
      title: 'Amount',
      key: 'amount',
      align: 'right',
      render: (_, t) => <span className={t.type === 'CREDIT' ? 'rm-text-success rm-strong' : 'rm-text-danger rm-strong'}>{`${t.type === 'CREDIT' ? '+' : '−'} ${money(Math.abs(t.amount))}`}</span>,
    },
    { title: 'Balance', dataIndex: 'balanceAfter', key: 'bal', align: 'right', responsive: ['sm'], render: (v) => money(v) },
  ];

  return (
    <div className="rm-page">
      <PageHeader
        icon={<TbWallet />}
        title="Wallet"
        subtitle="Online jobs add your earning. Cash jobs deduct the platform share."
        info={`New jobs pause when dues cross ${money(limit)}.`}
        extra={
          selected && (
            <Button type="primary" icon={<TbPlus />} onClick={() => setOpen(true)}>
              {selected.dues > 0 ? 'Pay dues' : 'Add money'}
            </Button>
          )
        }
      />

      {wallets.length > 1 && (
        <Segmented
          className="rm-mb-20"
          value={selected?.ownerId}
          onChange={(v) => {
            setOwnerId(v);
            setPage(1);
          }}
          options={wallets.map((w) => ({ value: w.ownerId, label: w.name }))}
        />
      )}

      {selected?.blocked && (
        <Alert
          className="rm-mb-20"
          type="error"
          showIcon
          message="New jobs are paused"
          description={`Dues of ${money(selected.dues)} are above the ${money(limit)} limit. Pay at least ${money(Math.ceil(selected.dues - limit + 1))} to resume.`}
          action={
            <Button danger onClick={() => setOpen(true)}>
              Pay now
            </Button>
          }
        />
      )}

      {wallets.length === 0 && !isFetching ? (
        <Card className="rm-card">
          <Empty description={user.role === 'GARAGE_OWNER' ? 'Add a garage to get a wallet' : 'No wallet yet'} />
        </Card>
      ) : (
        <>
          <Row gutter={[16, 16]} className="rm-mb-20 rm-equal-row">
            <Col xs={24} sm={8}>
              <StatCard title="Balance" value={<span className={selected?.balance < 0 ? 'rm-text-danger' : ''}>{money(selected?.balance)}</span>} icon={<TbWallet />} tone={selected?.blocked ? 'rose' : 'teal'} />
            </Col>
            <Col xs={12} sm={8}>
              <StatCard title="Dues to platform" value={money(selected?.dues)} icon={<TbArrowUpRight />} tone="amber" />
            </Col>
            <Col xs={12} sm={8}>
              <StatCard title="Dues limit" value={money(limit)} icon={<TbBuildingStore />} tone="navy" footer={selected?.blocked ? <Tag color="red">Blocked</Tag> : <Tag color="green">Active</Tag>} />
            </Col>
          </Row>
          <SectionCard title="Transactions" bodyClassName="rm-card__body--flush">
            <Table
              rowKey="id"
              columns={columns}
              dataSource={data?.transactions?.items ?? []}
              loading={isFetching}
              pagination={{ current: page, pageSize: 10, total: data?.transactions?.total ?? 0, onChange: setPage, hideOnSinglePage: true }}
              locale={{ emptyText: 'No transactions yet' }}
            />
          </SectionCard>
        </>
      )}

      <Modal
        open={open}
        title={selected?.dues > 0 ? 'Pay platform dues' : 'Add money to wallet'}
        okText="Continue to payment"
        onCancel={() => setOpen(false)}
        okButtonProps={{ htmlType: 'submit', form: 'rm-topup-form', loading: isLoading || verifying }}
        destroyOnHidden
      >
        <Form id="rm-topup-form" form={form} layout="vertical" onFinish={pay} initialValues={{ amount: Math.max(100, Math.ceil(selected?.dues ?? 0)) }}>
          <Form.Item
            name="amount"
            label="Amount"
            extra="Minimum ₹100, maximum ₹50,000"
            rules={[
              { required: true, message: 'Enter an amount' },
              { type: 'number', min: 100, max: 50000, message: 'Between ₹100 and ₹50,000' },
            ]}
          >
            <InputNumber prefix="₹" precision={0} min={100} max={50000} className="rm-w-100" size="large" />
          </Form.Item>
          <div className="rm-chip-row">
            {[Math.ceil(selected?.dues ?? 0), 500, 1000, 2000].filter((v, i, a) => v >= 100 && a.indexOf(v) === i).map((v) => (
              <Button key={v} size="small" onClick={() => form.setFieldValue('amount', v)}>
                {money(v)}
              </Button>
            ))}
          </div>
        </Form>
      </Modal>
    </div>
  );
}
