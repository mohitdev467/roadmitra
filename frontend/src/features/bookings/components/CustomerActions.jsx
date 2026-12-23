import { Alert, App, Button, Card, Form, Input, Modal, Rate, Space, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { TbCheck, TbCreditCard, TbKey, TbPhoneCall, TbRadar2, TbRefresh, TbRoad, TbX } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/hooks';
import { STATUS_META, SUPPORT_PHONE } from '@/config/constants';
import { usePricingPolicyQuery, usePublicPricingQuery } from '@/features/landing/api/publicApi';
import { openCheckout } from '@/services/payments/checkout';
import { apiError, dateTime, money } from '@/utils/format';
import {
  useCancelBookingMutation,
  useCreatePaymentOrderMutation,
  useRateBookingMutation,
  useRespondQuoteMutation,
  useVerifyPaymentMutation,
} from '../api/bookingApi';

const QUOTE_GRACE_MINUTES = 20;

function HighwayFallback({ showRetry = false }) {
  return (
    <div className="rm-highway-fallback">
      <div className="rm-highway-fallback__head">
        <TbRoad size={18} />
        <strong>Highway & remote area fallback</strong>
      </div>
      <div className="rm-muted rm-text-xs">
        Park safely on the shoulder, switch ON hazard lights, and stand behind the guardrail.
      </div>
      <Space direction="vertical" size={8} className="rm-w-100">
        {showRetry && (
          <Link to="/customer">
            <Button type="primary" icon={<TbRefresh />} block>
              Try again (50 km Highway Search)
            </Button>
          </Link>
        )}
        <Button icon={<TbPhoneCall />} href="tel:1033" block>
          NHAI Highway Helpline · 1033 (Free Towing / Crane)
        </Button>
        <Space.Compact block>
          <Button icon={<TbPhoneCall />} href={`tel:${SUPPORT_PHONE}`} style={{ flex: 1 }}>
            RoadMitra Support
          </Button>
          <Button danger icon={<TbPhoneCall />} href="tel:112" style={{ flex: 1 }}>
            Emergency · 112
          </Button>
        </Space.Compact>
      </Space>
    </div>
  );
}

const useNow = (ms = 15000) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
};

function CancelButton({ b, fee, label = 'Cancel request', danger = true }) {
  const [cancel, { isLoading }] = useCancelBookingMutation();
  const [open, setOpen] = useState(false);
  const { message } = App.useApp();

  return (
    <>
      <Button danger={danger} icon={<TbX />} onClick={() => setOpen(true)} block>
        {label}
      </Button>
      <Modal
        open={open}
        title="Cancel this booking?"
        okText={fee ? `Cancel & pay ${money(fee)} later` : 'Cancel booking'}
        okButtonProps={{ danger: true, loading: isLoading, htmlType: 'submit', form: 'rm-cancel-form' }}
        onCancel={() => setOpen(false)}
        destroyOnHidden
      >
        {fee > 0 ? (
          <Alert
            type="warning"
            showIcon
            className="rm-mb-16"
            message={`A cancellation fee of ${money(fee)} applies`}
            description="The mechanic is already on the way. The fee goes to them and is added to your next booking."
          />
        ) : (
          <Alert type="success" showIcon className="rm-mb-16" message="Free cancellation" />
        )}
        <Form
          id="rm-cancel-form"
          layout="vertical"
          onFinish={async ({ reason }) => {
            try {
              await cancel({ id: b.id, reason: reason.trim() }).unwrap();
              message.success('Booking cancelled');
              setOpen(false);
            } catch (e) {
              message.error(apiError(e));
            }
          }}
        >
          <Form.Item name="reason" label="Reason" rules={[{ required: true, whitespace: true, message: 'Tell us why' }, { min: 3, max: 300 }]}>
            <Input.TextArea rows={3} maxLength={300} showCount placeholder="E.g. Vehicle started on its own" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

function PayButton({ b }) {
  const [createOrder, { isLoading }] = useCreatePaymentOrderMutation();
  const [verify, { isLoading: verifying }] = useVerifyPaymentMutation();
  const { modal, message } = App.useApp();
  const { user } = useAuth();

  const pay = async () => {
    try {
      const order = await createOrder(b.id).unwrap();
      if (order.covered) {
        message.success('Fully covered by your membership. Thank you!');
        return;
      }
      const res = await openCheckout({ order, modal, title: `Booking #${b.code}`, prefill: { name: user?.name, email: user?.email, contact: user?.phone } });
      await verify({ orderId: order.orderId, ...res }).unwrap();
      message.success('Payment successful');
    } catch (e) {
      if (e?.message !== 'cancelled') message.error(apiError(e, e?.message));
    }
  };

  return (
    <Button type="primary" size="large" block icon={<TbCreditCard />} loading={isLoading || verifying} onClick={pay}>
      Pay {money(b.totalAmount)} securely
    </Button>
  );
}

function RateCard({ b }) {
  const [rate, { isLoading }] = useRateBookingMutation();
  const { message } = App.useApp();
  if (b.rating)
    return (
      <div className="rm-center">
        <Rate disabled value={b.rating} />
        {b.review && <Typography.Paragraph type="secondary">“{b.review}”</Typography.Paragraph>}
      </div>
    );
  return (
    <Form
      layout="vertical"
      onFinish={async (v) => {
        try {
          await rate({ id: b.id, rating: v.rating, review: v.review?.trim() || undefined }).unwrap();
          message.success('Thanks for your feedback!');
        } catch (e) {
          message.error(apiError(e));
        }
      }}
    >
      <Form.Item name="rating" label="Rate your mechanic" rules={[{ required: true, message: 'Pick a rating' }]}>
        <Rate className="rm-rate-lg" />
      </Form.Item>
      <Form.Item name="review" rules={[{ max: 500 }]}>
        <Input.TextArea rows={2} maxLength={500} placeholder="Share your experience (optional)" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={isLoading} block>
        Submit rating
      </Button>
    </Form>
  );
}

/** The single "what do I do now" card for the customer at each step. */
export default function CustomerActions({ b }) {
  const [respond, { isLoading: responding }] = useRespondQuoteMutation();
  const { data: policy } = usePricingPolicyQuery();
  const { data: pricing = [] } = usePublicPricingQuery();
  const { modal, message } = App.useApp();
  const now = useNow();

  const freeMinutes = policy?.freeCancelMinutes ?? 2;
  const feeFor = pricing.find((p) => p.vehicleType === b.vehicleType)?.cancellationFee ?? 0;
  const lateCancel =
    b.status === 'ACCEPTED' &&
    (b.type === 'DOORSTEP'
      ? dayjs(b.scheduledAt).diff(now, 'minute') < 120
      : b.acceptedAt && now - new Date(b.acceptedAt).getTime() > freeMinutes * 60_000);
  const arrivedAt = [...(b.timeline ?? [])].reverse().find((t) => t.status === 'ARRIVED')?.at;
  const quoteOverdue = b.status === 'ARRIVED' && arrivedAt && now - new Date(arrivedAt).getTime() > QUOTE_GRACE_MINUTES * 60_000;

  const decide = (approve) =>
    modal.confirm({
      title: approve ? 'Approve estimate and start work?' : 'Decline the estimate?',
      content: approve
        ? `Total payable after work: ${money(b.totalAmount)}.`
        : 'Only the visit & inspection charge will apply. The mechanic will leave without doing the repair.',
      okText: approve ? 'Approve' : 'Decline',
      okButtonProps: { danger: !approve },
      onOk: async () => {
        try {
          await respond({ id: b.id, approve }).unwrap();
          message.success(approve ? 'Approved. Work is starting.' : 'Estimate declined');
        } catch (e) {
          message.error(apiError(e));
        }
      },
    });

  const meta = STATUS_META[b.status];
  const head = (
    <div className="rm-action__head">
      <Typography.Title level={4}>{meta?.label}</Typography.Title>
      <Typography.Text type="secondary">{meta?.hint}</Typography.Text>
    </div>
  );

  let body = null;
  switch (b.status) {
    case 'SEARCHING':
      body = (
        <>
          {b.type === 'DOORSTEP' ? (
            <Alert type="info" showIcon message={`Scheduled for ${dateTime(b.scheduledAt)}`} description="A verified partner will confirm before the slot. Cancel free until 2 hours before." />
          ) : (
            <div className="rm-radar">
              <div className="rm-radar__circle">
                <span />
                <span />
                <TbRadar2 />
              </div>
              <div>
                <strong>
                  {b.searchRadiusKm > 20 ? `Highway mode · searching within ${b.searchRadiusKm} km` : `Searching within ${b.searchRadiusKm} km`}
                </strong>
                <div className="rm-muted rm-text-sm">
                  Round {Math.max(1, b.dispatchRound)} · radius widens automatically up to 50 km until someone accepts
                </div>
              </div>
            </div>
          )}
          {b.type === 'EMERGENCY' && b.searchRadiusKm > 20 && <HighwayFallback />}
          <CancelButton b={b} fee={0} />
        </>
      );
      break;
    case 'ACCEPTED':
      body = (
        <>
          <div className="rm-otp">
            <span className="rm-otp__label">
              <TbKey /> Share this OTP when the mechanic arrives
            </span>
            <span className="rm-otp__code">{b.otp}</span>
          </div>
          {b.type === 'DOORSTEP' && b.scheduledAt && <Alert type="info" showIcon message={`Slot: ${dateTime(b.scheduledAt)}`} />}
          <CancelButton b={b} fee={lateCancel ? feeFor : 0} label={lateCancel ? `Cancel (fee ${money(feeFor)})` : 'Cancel free'} />
          {!lateCancel && b.type === 'EMERGENCY' && (
            <Typography.Text type="secondary" className="rm-text-xs">
              Free cancellation within {freeMinutes} minutes of acceptance. After that {money(feeFor)} goes to the mechanic for travel.
            </Typography.Text>
          )}
        </>
      );
      break;
    case 'ARRIVED':
      body = quoteOverdue ? (
        <>
          <Alert type="warning" showIcon message="No estimate yet?" description={`It’s been over ${QUOTE_GRACE_MINUTES} minutes. You can cancel for free.`} />
          <CancelButton b={b} fee={0} label="Cancel free" />
        </>
      ) : (
        <Alert type="info" showIcon message="Inspection in progress" description="You’ll get a notification as soon as the estimate is ready." />
      );
      break;
    case 'QUOTED': {
      const flagged = (b.quoteItems ?? []).filter((i) => i.aboveStandard).length;
      body = (
        <>
          {flagged > 0 && (
            <Alert
              type="warning"
              showIcon
              message={`${flagged} item${flagged > 1 ? 's are' : ' is'} above our standard rate`}
              description="Ask the mechanic about it in chat, or decline and pay only the visit charge."
            />
          )}
          <div className="rm-total-banner">
            <span>Total if approved</span>
            <strong>{money(b.totalAmount)}</strong>
          </div>
          <Space.Compact block className="rm-gap-buttons">
            <Button danger size="large" icon={<TbX />} onClick={() => decide(false)} loading={responding}>
              Decline
            </Button>
            <Button type="primary" size="large" icon={<TbCheck />} onClick={() => decide(true)} loading={responding}>
              Approve
            </Button>
          </Space.Compact>
        </>
      );
      break;
    }
    case 'IN_PROGRESS':
      body = <Alert type="info" showIcon message="Repair in progress" description="Pay only inside the app once the mechanic marks the work done." />;
      break;
    case 'COMPLETED':
      body = (
        <>
          <PayButton b={b} />
          <Typography.Text type="secondary" className="rm-text-xs rm-center">
            Prefer cash? Pay the mechanic and they will confirm it in their app. Never pay to a personal UPI.
          </Typography.Text>
        </>
      );
      break;
    case 'PAID':
      body = <RateCard b={b} />;
      break;
    case 'CANCELLED':
      body = (
        <>
          <Alert
            type={b.cancellationFee > 0 ? 'warning' : 'info'}
            showIcon
            message={b.cancelReason || 'Cancelled'}
            description={b.cancellationFee > 0 ? `A cancellation fee of ${money(b.cancellationFee)} was added to your next booking.` : 'No charges applied.'}
          />
          {!b.mechanicId && b.cancellationFee === 0 && <HighwayFallback showRetry />}
        </>
      );
      break;
    default:
  }

  return (
    <Card className="rm-card rm-action" data-tour="actions">
      {head}
      <div className="rm-action__body">{body}</div>
    </Card>
  );
}
